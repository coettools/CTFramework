import assert from "node:assert/strict";
import test from "node:test";
import { Shortcuts } from "../../src/services/Shortcuts.js";

test("Shortcuts uses logical keys, scopes modal actions and releases its shared listener", (t) => {
  let modal = null;
  const doc = new EventTarget();
  doc.querySelector = () => modal;
  const removeListener = doc.removeEventListener.bind(doc);
  let removed = 0;
  doc.removeEventListener = (...args) => {
    removed++;
    removeListener(...args);
  };

  const WithPlatform = (platform) => Object.defineProperty(globalThis, "navigator", { configurable: true, value: { platform } });
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  WithPlatform("Win32");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "navigator", original);
    else delete globalThis.navigator;
  });

  const normal = { ownerDocument: doc, closest: () => null };
  const field = { ...normal, closest: (selector) => (selector.includes("input") ? field : null) };
  const Dispatch = (target, values = {}) => {
    const event = new Event("keydown", { cancelable: true });
    Object.assign(event, { key: "N", ctrlKey: true, altKey: true, metaKey: false, shiftKey: false, ...values });
    event.composedPath = () => [target, ...(modal ? [modal] : []), doc];
    event.getModifierState = (name) => name === "AltGraph" && Boolean(values.altGraph);
    doc.dispatchEvent(event);

    return event.defaultPrevented;
  };

  const calls = [];
  const Entry = (label, options) => ({ Keys: "Mod+Alt+N", Label: label, Run: (event) => calls.push([label, event.defaultPrevented]), ...options });
  const removeFirst = Shortcuts.Register([Entry("New")], normal);
  t.after(removeFirst);
  const removeLater = Shortcuts.Register([Entry("Later", { When: () => false })], normal);
  t.after(removeLater);
  assert.deepEqual(Shortcuts.List(), [
    { Keys: "Mod+Alt+N", Label: "New", Text: "Ctrl+Alt+N" },
    { Keys: "Mod+Alt+N", Label: "Later", Text: "Ctrl+Alt+N" },
  ]);
  assert.equal(Dispatch(normal, { key: "n", code: "KeyP" }), true);
  assert.equal(Dispatch(normal, { key: "ñ", code: "KeyN" }), false);
  assert.equal(Dispatch(normal, { altGraph: true }), false);
  assert.equal(Dispatch(normal, { repeat: true }), false);
  assert.equal(Dispatch(normal, { isComposing: true }), false);
  assert.equal(Dispatch(field), false);

  const removeOverride = Shortcuts.Register([Entry("Override", { InFields: true })], normal);
  t.after(removeOverride);
  assert.equal(Dispatch(field), true);
  modal = { matches: () => true };
  const removeDialog = Shortcuts.Register([Entry("Dialog", { InFields: true })], { ownerDocument: doc, closest: () => modal });
  t.after(removeDialog);
  assert.equal(Dispatch(field), true);
  removeDialog();
  assert.equal(Dispatch(normal), false);
  modal = null;
  removeOverride();
  assert.equal(Dispatch(normal), true);
  removeLater();
  assert.equal(removed, 0);
  removeFirst();
  assert.equal(removed, 1);
  assert.deepEqual(Shortcuts.List(), []);
  assert.deepEqual(calls, [
    ["New", true],
    ["Override", true],
    ["Dialog", true],
    ["New", true],
  ]);

  WithPlatform("MacIntel");
  assert.equal(Shortcuts.Format("Mod+I"), "⌘I");
  assert.equal(Shortcuts.Format("Ctrl+Alt+ArrowUp"), "⌃⌥ArrowUp");
  assert.equal(Shortcuts.Format("Mod++"), "⌘+");
  assert.throws(() => Shortcuts.Format("Mod+Mod+N"), /Shortcut Keys/);
});
