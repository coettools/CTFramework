import assert from "node:assert/strict";
import test from "node:test";
import { DialogComponent } from "../../src/components/Dialog.js";

const Attr = (view, name) => view.props.values.find((value) => value?.name === name)?.value;
const Lists = (view) => view.props.values.filter(Array.isArray);
const Event = (view, type) => view.props.values.find((value) => value?.__ctTemplateMarker === "event" && value.eventType === type)?.handler;

test("Dialog sizes adapt to the viewport and only windowed presets accept a custom width", () => {
  const dialog = new DialogComponent({ Open: true });
  assert.equal(Attr(dialog.Render(), "data-size"), "medium");
  for (const Size of ["small", "medium", "large", "fullscreen"]) {
    dialog.props = { Open: true, Size };
    assert.equal(Attr(dialog.Render(), "data-size"), Size);
  }

  dialog.props = { Size: "fullscreen", Width: "48rem" };
  assert.throws(() => dialog.Render(), /fullscreen/);
  dialog.props = { Size: "wide" };
  assert.throws(() => dialog.Render(), /Size/);
});

test("Dialog Width caps the requested panel width and omission restores the stylesheet default", () => {
  const dialog = new DialogComponent({ Open: true, Width: "52rem" });
  const Panel = () => dialog.Render().props.values.find((value) => value?.tag === "ct-template");
  assert.deepEqual(Attr(Panel(), "style"), { width: "min(100%, 52rem)" });
  dialog.props = { Open: true, Width: "80vw" };
  assert.deepEqual(Attr(Panel(), "style"), { width: "min(100%, 80vw)" });
  dialog.props = { Open: true };
  assert.equal(Attr(Panel(), "style"), null);
});

test("Dialog disabled actions have native disabled state and reject activation, then reenable normally", () => {
  const calls = [];
  const action = { Label: "Apply", Disabled: true, OnClick: () => calls.push("apply") };
  const dialog = new DialogComponent({ Open: true, Actions: [action] });
  const Button = () => {
    const panel = dialog.Render().props.values.find((value) => value?.tag === "ct-template");
    const footer = panel.props.values.find((value) => value?.tag === "ct-template");

    return Lists(footer)[0][0];
  };

  const disabled = Button();
  assert.equal(Attr(disabled, "disabled"), true);
  Event(disabled, "click")();
  assert.deepEqual(calls, []);
  action.Disabled = false;
  const enabled = Button();
  assert.equal(Attr(enabled, "disabled"), false);
  Event(enabled, "click")();
  assert.deepEqual(calls, ["apply"]);
  action.Disabled = true;
  Event(enabled, "click")();
  assert.deepEqual(calls, ["apply"]);
});
