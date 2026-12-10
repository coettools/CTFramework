import assert from "node:assert/strict";
import test from "node:test";
import { Stepper, StepperComponent } from "../../src/components/Stepper.js";
import { AddStepperValue, ParseStepperDraft, ReadStepperNumbers, SnapStepperValue } from "../../src/utils/StepperNumbers.js";

const Attributes = (control, name) =>
  control
    .Render()
    .props.values.filter((value) => value?.__ctTemplateMarker === "attribute" && value.name === name)
    .map((value) => value.value);

const CreateControl = (props = {}, accept = true) => {
  const changes = [];
  const control = new StepperComponent({
    Label: "Level",
    Value: 5,
    ...props,
    OnChange: (value) => {
      changes.push(value);
      if (accept) control.props = { ...control.props, Value: value };
    },
  });
  const input = { ...CreateTarget(), value: String(control.GetOptions().Value), isConnected: true, focus: () => {} };
  control.vnode = { dom: { querySelector: () => input } };
  control.ForceUpdate = () => {};

  control.ComponentOnMount();

  return { control, input, changes };
};

const Type = (control, input, value) => {
  input.value = value;
  control.HandleInput({ currentTarget: input });
};

const Press = (control, input, key, extra = {}) => {
  let prevented = false;
  control.HandleKeyDown({
    key,
    currentTarget: input,
    preventDefault: () => {
      prevented = true;
    },
    ...extra,
  });

  return prevented;
};

const CreateTarget = () => {
  const listeners = new Map();

  return {
    listeners,
    addEventListener: (type, handler, capture = false) => listeners.set(type, { handler, capture }),
    removeEventListener: (type, handler, capture = false) => {
      const entry = listeners.get(type);
      if (entry?.handler === handler && entry.capture === capture) listeners.delete(type);
    },
    Emit(type, event = {}) {
      listeners.get(type)?.handler({ ...event, currentTarget: this });
    },
  };
};

const CreateHold = (t, props = {}) => {
  const fixture = CreateControl(props);
  const window = CreateTarget();
  const document = { ...CreateTarget(), defaultView: window, hidden: false };
  const button = { ...CreateTarget(), ownerDocument: document, isConnected: true, getBoundingClientRect: () => ({ left: 0, top: 0, right: 40, bottom: 40 }) };
  const timers = new Map();
  let sequence = 0;
  t.mock.method(globalThis, "setTimeout", (callback, delay) => {
    const id = ++sequence;
    timers.set(id, { callback, delay });

    return id;
  });
  t.mock.method(globalThis, "clearTimeout", (id) => timers.delete(id));
  t.after(() => fixture.control.ComponentOnUnmount());

  return {
    ...fixture,
    window,
    document,
    button,
    timers,
    Start(direction = 1, extra = {}) {
      fixture.control.HandlePointerDown({ currentTarget: button, pointerId: 7, button: 0, preventDefault: () => {}, ...extra }, direction);
    },
    Tick(delay) {
      assert.equal(timers.size, 1);
      const [id, timer] = timers.entries().next().value;
      assert.equal(timer.delay, delay);
      timers.delete(id);
      timer.callback();
    },
    AssertStopped() {
      assert.equal(timers.size, 0);
      assert.equal(document.listeners.size, 0);
      assert.equal(window.listeners.size, 0);
      assert.equal(button.listeners.size, 0);
    },
  };
};

test("Stepper is a keyed managed control with stable unique IDs and explicit spinbutton relationships", () => {
  const node = Stepper({ Key: "level", Label: "Level", Value: 5 });
  assert.equal(node.tag, StepperComponent);
  assert.equal(node.key, "level");
  const control = new StepperComponent({ ...node.props, Description: "Character level", Format: (value) => `${value}%` });
  const firstId = Attributes(control, "id")[0];
  assert.equal(Attributes(control, "id")[0], firstId);
  assert.notEqual(Attributes(new StepperComponent(node.props), "id")[0], firstId);
  assert.deepEqual(Attributes(control, "for"), [firstId]);
  assert.deepEqual(Attributes(control, "aria-describedby"), [`${firstId}-description`]);
  assert.deepEqual(Attributes(control, "aria-valuenow"), [5]);
  assert.deepEqual(Attributes(control, "aria-valuemin"), [0]);
  assert.deepEqual(Attributes(control, "aria-valuemax"), [100]);
  assert.deepEqual(Attributes(control, "aria-valuetext"), ["5%"]);
  assert.equal(
    control
      .Render()
      .props.strings.join("")
      .match(/tabindex="-1"/g).length,
    2,
  );
  assert.match(control.Render().props.strings.join(""), /role="spinbutton"/);
  control.props = { ...control.props, Id: "custom-level" };
  assert.deepEqual(Attributes(control, "id"), ["custom-level"]);
});

test("numeric configuration is finite and ordered, with positive increments", () => {
  assert.deepEqual(ReadStepperNumbers(), { Min: 0, Max: 100, Step: 1, LargeStep: 10, Value: 0 });
  for (const props of [{ Min: NaN }, { Max: Infinity }, { Value: "2" }, { Step: 0 }, { Step: -1 }, { LargeStep: 0 }, { Min: 2, Max: 1 }]) {
    assert.throws(() => ReadStepperNumbers(props), /Stepper/);
  }

  for (const props of [{ Label: "" }, { Format: false }, { OnChange: false }]) {
    assert.throws(() => new StepperComponent({ Label: "Level", ...props }).Render(), /Stepper/);
  }
});

test("decimal snapping uses the Min-relative grid without drift or values beyond either boundary", () => {
  const options = { Min: -0.15, Max: 0.36, Step: 0.1 };
  assert.equal(SnapStepperValue(-0.1, options), -0.05);
  assert.equal(SnapStepperValue(0.3, options), 0.35);
  assert.equal(SnapStepperValue(100, options), 0.36);
  assert.equal(SnapStepperValue(-100, options), -0.15);
  assert.equal(AddStepperValue(0.2, 0.1, { Min: 0, Max: 1, Step: 0.1 }), 0.3);
  assert.equal(SnapStepperValue(0.15, { Min: 0, Max: 1, Step: 0.1 }), 0.2);
  assert.equal(AddStepperValue(2e-7, 1e-7, { Min: 0, Max: 1, Step: 1e-7 }), 3e-7);
  assert.equal(SnapStepperValue(0.99, { Min: 0, Max: 1, Step: 0.6 }), 1);

  let value = 0;
  for (let index = 0; index < 10; index++) value = AddStepperValue(value, 0.1, { Min: 0, Max: 1, Step: 0.1 });
  assert.equal(value, 1);
});

test("typing stays a draft through unrelated renders and commits once on Enter then change/blur", () => {
  const { control, input, changes } = CreateControl({ Value: 9 });
  Type(control, input, "95");
  control.props = { ...control.props, Description: "Updated help" };
  control.Render();
  control.SyncDom();
  assert.equal(input.value, "95");
  assert.deepEqual(changes, []);
  assert.equal(Press(control, input, "Enter"), true);
  control.Commit({ currentTarget: input });
  control.Commit({ currentTarget: input });
  assert.deepEqual(changes, [95]);
  assert.equal(input.value, "95");
});

test("invalid and blank drafts restore the controlled value, while numeric commits clamp and snap", () => {
  const { control, input, changes } = CreateControl({ Value: 0.2, Min: 0, Max: 1, Step: 0.1 });
  for (const text of ["", " ", "-", ".", "1e", "Infinity", "NaN", "0x10", "12px"]) {
    Type(control, input, text);
    control.Commit({ currentTarget: input });
    assert.equal(input.value, "0.2");
  }

  assert.deepEqual(changes, []);
  for (const text of [".35", "99", "-1"]) {
    Type(control, input, text);
    control.Commit({ currentTarget: input });
  }

  assert.deepEqual(changes, [0.4, 1, 0]);
  assert.equal(ParseStepperDraft(" +1.2e1 "), 12);
});

test("parent changes replace drafts and rejected proposals never become an optimistic value", () => {
  const { control, input, changes } = CreateControl({}, false);
  Type(control, input, "95");
  control.props = { ...control.props, Value: 8 };
  control.Commit({ currentTarget: input });
  assert.deepEqual(changes, []);
  assert.equal(input.value, "8");
  Type(control, input, "12");
  control.Commit({ currentTarget: input });
  assert.deepEqual(changes, [12]);
  assert.equal(input.value, "8");
  control.StepBy(1);
  assert.deepEqual(changes, [12, 9]);
  assert.equal(input.value, "8");
});

test("keyboard actions cover steps, pages and both endpoints; modifiers and composition retain native handling", () => {
  const { control, input, changes } = CreateControl({ Value: 0.2, Min: 0, Max: 1.05, Step: 0.1, LargeStep: 0.3 });
  for (const key of ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "End", "Home"]) assert.equal(Press(control, input, key), true);
  assert.deepEqual(changes, [0.3, 0.2, 0.5, 0.2, 1.05, 0]);
  for (const modifier of ["altKey", "ctrlKey", "metaKey", "isComposing"]) assert.equal(Press(control, input, "ArrowUp", { [modifier]: true }), false);
  assert.equal(Press(control, input, "Tab"), false);
  assert.equal(Press(control, input, "ArrowLeft"), false);
  Type(control, input, "0.8");
  control._composing = true;
  control.Commit({ currentTarget: input });
  assert.equal(changes.length, 6);
  control._composing = false;
  control.Commit({ currentTarget: input });
  assert.equal(changes.at(-1), 0.8);
});

test("disabled controls and disabled ends emit no changes; fractional ranges request decimal input", () => {
  const { control, input, changes } = CreateControl({ Value: 0, Min: 0, Max: 1 });
  assert.deepEqual(Attributes(control, "disabled"), [true, false, false]);
  control.StepBy(-1);
  assert.deepEqual(changes, []);
  control.props = { ...control.props, Value: 1 };
  assert.deepEqual(Attributes(control, "disabled"), [false, false, true]);
  control.StepBy(1);
  control.props = { ...control.props, Disabled: true };
  assert.deepEqual(Attributes(control, "disabled"), [true, true, true]);
  assert.deepEqual(Attributes(control, "data-disabled"), ["true"]);
  assert.equal(Press(control, input, "Home"), false);
  control.HandleClick({ detail: 0 }, -1);
  assert.deepEqual(changes, []);
  control.props = { ...control.props, Disabled: false, Min: 1, Max: 1 };
  assert.deepEqual(Attributes(control, "disabled"), [true, false, true]);
  control.props = { ...control.props, Min: 0, Step: 0.1 };
  assert.deepEqual(Attributes(control, "inputmode"), ["decimal"]);
});

test("composition listeners stay scoped to the current input and are removed on replacement and unmount", () => {
  const { control, input, changes } = CreateControl();
  control.SyncDom();
  assert.equal(input.listeners.size, 2);
  input.Emit("compositionstart");
  Type(control, input, "12");
  assert.equal(Press(control, input, "Enter"), false);
  control.Commit({ currentTarget: input });
  assert.deepEqual(changes, []);
  input.Emit("compositionend");
  control.Commit({ currentTarget: input });
  assert.deepEqual(changes, [12]);

  const replacement = { ...CreateTarget(), value: "", isConnected: true };
  control.vnode.dom.querySelector = () => replacement;
  control.SyncDom();
  assert.equal(input.listeners.size, 0);
  assert.equal(replacement.listeners.size, 2);
  assert.equal(replacement.value, "12");
  control.ComponentOnUnmount();
  assert.equal(replacement.listeners.size, 0);
});

test("holding repeats after its delay using accepted values, suppresses the release click and supports another hold", (t) => {
  const fixture = CreateHold(t);
  fixture.Start();
  assert.deepEqual(fixture.changes, [6]);
  fixture.Tick(400);
  fixture.Tick(80);
  assert.deepEqual(fixture.changes, [6, 7, 8]);
  fixture.document.Emit("pointerup", { pointerId: 8 });
  assert.equal(fixture.timers.size, 1);
  fixture.document.Emit("pointerup", { pointerId: 7 });
  fixture.AssertStopped();
  fixture.control.HandleClick({ detail: 1 }, 1);
  assert.deepEqual(fixture.changes, [6, 7, 8]);
  fixture.Start(-1);
  fixture.Tick(400);
  fixture.document.Emit("pointerup", { pointerId: 7 });
  fixture.AssertStopped();
  fixture.control.HandleClick({ detail: 0 }, 1);
  assert.deepEqual(fixture.changes, [6, 7, 8, 7, 6, 7]);
});

test("every pointer-hold exit releases timers and all task listeners", (t) => {
  const fixture = CreateHold(t);
  for (const cancel of [
    () => fixture.document.Emit("pointercancel", { pointerId: 7 }),
    () => fixture.button.Emit("pointerleave"),
    () => fixture.button.Emit("lostpointercapture"),
    () => fixture.document.Emit("pointermove", { pointerId: 7, clientX: 41, clientY: 20 }),
    () => fixture.window.Emit("blur"),
    () => {
      fixture.document.hidden = true;
      fixture.document.Emit("visibilitychange");
    },
    () => {
      fixture.control.props.Disabled = true;
      fixture.control.ComponentOnUpdate();
    },
    () => {
      fixture.button.isConnected = false;
      fixture.Tick(400);
    },
    () => fixture.control.ComponentOnUnmount(),
  ]) {
    fixture.control.props = { ...fixture.control.props, Disabled: false };
    fixture.document.hidden = false;
    fixture.button.isConnected = true;
    fixture.Start();
    cancel();
    fixture.AssertStopped();
  }
});

test("hold stops at a bound and ignores secondary or nonprimary pointer starts", (t) => {
  const fixture = CreateHold(t, { Value: 8, Max: 10 });
  fixture.Start(1, { button: 2 });
  fixture.Start(1, { isPrimary: false });
  assert.deepEqual(fixture.changes, []);
  fixture.AssertStopped();
  fixture.Start();
  fixture.Tick(400);
  assert.deepEqual(fixture.changes, [9, 10]);
  fixture.AssertStopped();
});
