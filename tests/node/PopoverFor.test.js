import assert from "node:assert/strict";
import test from "node:test";
import { CT } from "../../src/CTFramework.js";
import { PopoverFor } from "../../src/components/PopoverFor.js";

const Wait = () => new Promise((resolve) => setTimeout(resolve, 190));
const Link = (name) => {
  const attributes = new Map();
  const link = {
    name,
    isConnected: true,
    matches: (selector) => selector === "[data-term]" || selector === "a[href]",
    closest: (selector) => (link.matches(selector) ? link : null),
    contains: (node) => node === link || node?.parent === link,
    getAttribute: (key) => attributes.get(key) ?? null,
    setAttribute: (key, value) => attributes.set(key, value),
    removeAttribute: (key) => attributes.delete(key),
    focus: () => (document.activeElement = link),
  };

  return link;
};

const Mount = (t, options = {}) => {
  const doc = new EventTarget();
  const panel = new EventTarget();
  const calls = [];
  const changes = [];
  const child = PopoverFor({
    Selector: "[data-term]",
    Content: (link) => {
      calls.push(link.name);

      return link.name ? CT.Html`<strong>${link.name}</strong>` : null;
    },
    OnOpenChange: (open) => changes.push(open),
    ...options,
  });
  const control = new child.tag(child.props);
  const Observer = class {
    constructor(callback) {
      this.notify = callback;
    }

    observe() {}
    disconnect() {}
  };

  for (const [key, value] of Object.entries({ document: doc, window: new EventTarget(), ResizeObserver: Observer, MutationObserver: Observer })) {
    const original = globalThis[key];
    globalThis[key] = value;
    t.after(() => (original === undefined ? delete globalThis[key] : (globalThis[key] = original)));
  }

  Object.assign(panel, {
    ownerDocument: doc,
    isConnected: true,
    contains: (node) => node === panel || node?.parent === panel,
    matches: () => panel.open,
    showPopover: () => (panel.open = true),
    hidePopover: () => (panel.open = false),
    focus: () => (doc.activeElement = panel),
  });
  control.vnode = { dom: panel };
  control.SetState = (state) => Object.assign(control.state, state);
  control.Position = () => {};

  control.Render();
  control.ComponentOnMount();

  const Send = (type, target, values = {}) => {
    const event = new Event(type, { cancelable: true });
    Object.defineProperty(event, "target", { value: target });
    Object.assign(event, { pointerType: "mouse", relatedTarget: null, ...values });
    event.composedPath = () => [target, target.parent, doc];
    if (type === "focusin") doc.activeElement = target;
    if (type === "focusout") doc.activeElement = event.relatedTarget;
    doc.dispatchEvent(event);

    return event.defaultPrevented;
  };

  return { control, panel, calls, changes, Send };
};

test("PopoverFor validates its selector, lazy content and shared Popover options", () => {
  const child = PopoverFor({ Key: "terms", Selector: "[data-term]", Content: () => assert.fail("closed content evaluated") });
  assert.equal(child.key, "terms");
  const rendered = new child.tag(child.props).Render();
  assert.ok(rendered.props.values.some((value) => value?.name === "role" && value.value === "tooltip"));
  for (const props of [{ Selector: " " }, { Selector: 2 }, { Content: null }, { Placement: "near" }, { Open: "always" }, { Width: "bad" }]) {
    assert.throws(() => new child.tag({ ...child.props, ...props }).Render(), TypeError);
  }
});

test("late links share delayed hover, including descendants and crossing into the card", async (t) => {
  const { control, panel, calls, changes, Send } = Mount(t);
  const first = Link("Fire");
  const second = Link("Water");
  const text = { parent: second, closest: second.closest };
  first.setAttribute("aria-describedby", "hint");
  Send("pointerover", first);
  Send("pointerout", first);
  Send("pointerover", text);
  assert.deepEqual(calls, []);
  await Wait();
  assert.deepEqual(calls, ["Water"]);
  assert.match(JSON.stringify(control.Render()), /Water/);
  assert.equal(second.getAttribute("aria-describedby"), control._id);

  Send("pointerout", text, { relatedTarget: second });
  Send("pointerover", second, { relatedTarget: text });
  Send("pointerout", second, { relatedTarget: panel });
  Send("pointerover", panel, { relatedTarget: second });
  Send("scroll", panel);
  await Wait();
  assert.deepEqual(changes, [true]);
  assert.deepEqual(calls, ["Water"]);
  Send("pointerout", panel);
  await Wait();
  assert.deepEqual(changes, [true, false]);
  assert.equal(second.getAttribute("aria-describedby"), null);

  Send("pointerover", first);
  control.ComponentOnUnmount();
  Send("focusin", first);
  await Wait();
  assert.deepEqual(calls, ["Water"]);
  assert.equal(first.getAttribute("aria-describedby"), "hint");
});

test("a queued native close from the previous link preserves the next hover", async (t) => {
  const { control, panel, calls, Send } = Mount(t);
  const first = Link("Fire");
  const next = Link("Water");
  Send("focusin", first);
  Send("pointerover", next);
  panel.dispatchEvent(new Event("toggle"));
  await Wait();

  assert.deepEqual(calls, ["Fire", "Water"]);
  assert.equal(first.getAttribute("aria-describedby"), null);
  assert.equal(next.getAttribute("aria-describedby"), control._id);
  control.ComponentOnUnmount();
  assert.equal(next.getAttribute("aria-describedby"), null);
});

test("focus moves the description and Escape, blur, scroll and removal release it", (t) => {
  const { control, panel, calls, Send } = Mount(t);
  const first = Link("Fire");
  const second = Link("Water");
  first.setAttribute("aria-describedby", "hint");
  Send("focusin", first);
  assert.equal(first.getAttribute("aria-describedby"), `hint ${control._id}`);
  Send("focusout", first, { relatedTarget: second });
  assert.equal(panel.open, false);
  Send("focusin", second);
  assert.equal(first.getAttribute("aria-describedby"), "hint");
  assert.equal(second.getAttribute("aria-describedby"), control._id);
  assert.equal(Send("keydown", second, { key: "Escape" }), true);
  assert.equal(document.activeElement, second);
  assert.equal(second.getAttribute("aria-describedby"), null);
  assert.equal(panel.open, false);

  Send("focusin", first);
  Send("scroll", document);
  assert.equal(panel.open, false);
  Send("focusin", second);
  second.isConnected = false;
  control._observer.notify();
  assert.equal(panel.open, false);
  assert.deepEqual(calls, ["Fire", "Water", "Fire", "Water"]);
  control.ComponentOnUnmount();
});

test("only a first touch with content consumes navigation, including after outside dismissal", (t) => {
  const { control, panel, calls, Send } = Mount(t);
  const link = Link("Fire");
  const empty = Link(null);
  const Tap = (target) => {
    Send("pointerover", target, { pointerType: "touch" });
    Send("pointerdown", target, { pointerType: "touch" });
    Send("focusin", target);

    return Send("click", target, { pointerType: "touch" });
  };

  assert.equal(Tap(link), true);
  assert.equal(panel.open, true);
  assert.equal(Tap(link), false);
  assert.deepEqual(calls, ["Fire"]);
  Send("click", {});
  assert.equal(panel.open, false);
  assert.equal(Tap(link), true);
  assert.equal(Tap(empty), false);
  assert.equal(panel.open, false);
  assert.equal(empty.getAttribute("aria-describedby"), null);
  assert.deepEqual(calls, ["Fire", "Fire", null]);
  control.ComponentOnUnmount();
});

test("click mode shares Popover dialog activation and focus return", (t) => {
  const { control, panel, calls, Send } = Mount(t, { Open: "click", Label: "Details" });
  const link = Link("Water");
  Send("focusin", link);
  assert.deepEqual(calls, []);
  Send("click", link);
  assert.equal(document.activeElement, panel);
  assert.equal(link.getAttribute("aria-haspopup"), "dialog");
  Send("keydown", panel, { key: "Escape" });
  assert.equal(document.activeElement, link);
  assert.equal(link.getAttribute("aria-haspopup"), null);
  assert.equal(panel.open, false);
  control.ComponentOnUnmount();
});
