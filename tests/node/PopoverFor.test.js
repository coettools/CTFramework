import assert from "node:assert/strict";
import test from "node:test";
import { CT } from "../../src/CTFramework.js";
import { PopoverFor } from "../../src/components/PopoverFor.js";

const Term = (name, target) => {
  const attributes = new Map();

  return Object.assign(target, {
    name,
    isConnected: true,
    matches: (selector) => selector === "[data-term]" || (selector === "a[href]" && target instanceof HTMLElement),
    closest: (selector) => (target.matches(selector) ? target : null),
    contains: (node) => node === target || node?.parent === target,
    getAttribute: (key) => attributes.get(key) ?? null,
    setAttribute: (key, value) => attributes.set(key, value),
    removeAttribute: (key) => attributes.delete(key),
    focus: () => (document.activeElement = target),
  });
};

const Link = (name) => Term(name, new HTMLElement());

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

  for (const [key, value] of Object.entries({ document: doc, window: new EventTarget(), HTMLElement: class {}, ResizeObserver: Observer, MutationObserver: Observer })) {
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

  for (const Delay of [-1, NaN, Infinity, null, "300"]) {
    assert.throws(() => new child.tag({ ...child.props, Delay }).Render(), /PopoverFor Delay/);
  }

  for (const Touch of ["always", null, false]) {
    assert.throws(() => new child.tag({ ...child.props, Touch }).Render(), /PopoverFor Touch/);
  }
});

test("late links share delayed hover, including descendants and crossing into the card", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { control, panel, calls, changes, Send } = Mount(t);
  const first = Link("Fire");
  const second = Link("Water");
  const text = { parent: second, closest: second.closest };
  first.setAttribute("aria-describedby", "hint");
  Send("pointerover", first);
  Send("pointerout", first);
  Send("pointerover", text);
  t.mock.timers.tick(149);
  assert.deepEqual(calls, []);
  t.mock.timers.tick(1);
  assert.deepEqual(calls, ["Water"]);
  assert.match(JSON.stringify(control.Render()), /Water/);
  assert.equal(second.getAttribute("aria-describedby"), control._id);

  Send("pointerout", text, { relatedTarget: second });
  Send("pointerover", second, { relatedTarget: text });
  Send("pointerout", second, { relatedTarget: panel });
  Send("pointerover", panel, { relatedTarget: second });
  Send("scroll", panel);
  t.mock.timers.tick(190);
  assert.deepEqual(changes, [true]);
  assert.deepEqual(calls, ["Water"]);
  Send("pointerout", panel);
  t.mock.timers.tick(190);
  assert.deepEqual(changes, [true, false]);
  assert.equal(second.getAttribute("aria-describedby"), null);

  Send("pointerover", first);
  control.ComponentOnUnmount();
  Send("focusin", first);
  t.mock.timers.tick(190);
  assert.deepEqual(calls, ["Water"]);
  assert.equal(first.getAttribute("aria-describedby"), "hint");
});

test("only the first hover waits, and a queued native toggle preserves an immediate switch", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { control, panel, calls, Send } = Mount(t, { Delay: 300 });
  const first = Link("Fire");
  const next = Link("Water");
  Send("pointerover", next);
  t.mock.timers.tick(299);
  Send("pointerout", next);
  Send("pointerover", first);
  t.mock.timers.tick(299);
  assert.deepEqual(calls, []);
  t.mock.timers.tick(1);
  assert.deepEqual(calls, ["Fire"]);

  Send("pointerout", first);
  Send("pointerover", next);
  assert.deepEqual(calls, ["Fire", "Water"]);
  panel.dispatchEvent(new Event("toggle"));
  t.mock.timers.tick(300);
  assert.deepEqual(calls, ["Fire", "Water"]);
  assert.equal(first.getAttribute("aria-describedby"), null);
  assert.equal(next.getAttribute("aria-describedby"), control._id);

  Send("scroll", document);
  Send("pointerover", next);
  t.mock.timers.tick(299);
  assert.equal(panel.open, false);
  Send("focusin", next);
  assert.deepEqual(calls, ["Fire", "Water", "Water"]);
  Send("keydown", next, { key: "Escape" });
  t.mock.timers.tick(300);
  assert.equal(panel.open, false);
  control.ComponentOnUnmount();
  assert.equal(next.getAttribute("aria-describedby"), null);
});

test("zero delay opens on pointer entry", (t) => {
  const { control, calls, Send } = Mount(t, { Delay: 0 });
  Send("pointerover", Link("Fire"), { pointerType: "pen" });
  assert.deepEqual(calls, ["Fire"]);
  control.ComponentOnUnmount();
});

test("only HTML triggers supply a native popover source when switching between a link and an SVG group", (t) => {
  const { control, panel, calls, Send } = Mount(t, { Delay: 0 });
  const show = t.mock.method(panel, "showPopover");
  const link = Link("Water");
  const group = Term("Fire", { localName: "g" });
  const use = { parent: group, closest: group.closest };
  group.setAttribute("aria-describedby", "hint");

  Send("pointerover", link);
  assert.equal(show.mock.calls[0].arguments[0].source, link);
  Send("pointerout", link, { relatedTarget: use });
  Send("pointerover", use, { relatedTarget: link });
  assert.deepEqual(show.mock.calls[1].arguments, []);
  assert.deepEqual(calls, ["Water", "Fire"]);
  assert.equal(link.getAttribute("aria-describedby"), null);
  assert.equal(group.getAttribute("aria-describedby"), `hint ${control._id}`);

  Send("keydown", group, { key: "Escape" });
  assert.equal(group.getAttribute("aria-describedby"), "hint");
  control.ComponentOnUnmount();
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

test("touch follow leaves navigation and focus native, cancels hover and preserves keyboard previews", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { control, panel, calls, Send } = Mount(t, { Touch: "follow" });
  const link = Link("Fire");
  const touch = { pointerType: "touch" };
  link.setAttribute("aria-describedby", "hint");
  Send("pointerover", link);
  Send("pointerover", link, touch);
  assert.equal(Send("pointerdown", link, touch), false);
  Send("focusin", link);
  t.mock.timers.tick(200);
  assert.equal(Send("click", link, { pointerType: undefined }), false);
  assert.equal(document.activeElement, link);
  assert.equal(Send("click", link, touch), false);
  assert.deepEqual(calls, []);
  assert.equal(link.getAttribute("aria-describedby"), "hint");

  Send("focusout", link);
  Send("pointerdown", link, touch);
  Send("pointercancel", link, touch);
  Send("focusin", link);
  assert.deepEqual(calls, ["Fire"]);
  Send("pointerdown", link, touch);
  assert.equal(Send("click", link, touch), false);
  assert.equal(panel.open, false);
  assert.equal(link.getAttribute("aria-describedby"), "hint");
  assert.deepEqual(calls, ["Fire"]);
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
