import assert from "node:assert/strict";
import test from "node:test";
import { ToggleGroup } from "../../src/components/ToggleGroup.js";

const Attr = (view, name) => view.props.values.find((entry) => entry?.name === name)?.value;
const Buttons = (view) => view.props.values.find(Array.isArray);
const Click = (view) => view.props.values.find((entry) => entry?.eventType === "click").handler();
const choices = [
  { Value: 1, Label: "Melee", Count: 0, Disabled: true },
  { Value: "1", Label: "Ranged", Count: 12 },
  { Value: false, Label: "Other" },
];
const Render = (props) => ToggleGroup({ Label: "Type", Options: choices, ...props });

test("ToggleGroup emits fresh lists in option order and preserves controlled state and zero counts", () => {
  const changes = [];
  const values = Object.freeze([false, 1]);
  const view = Render({ Values: values, LabelId: "type", OnChange: (next) => changes.push(next) });
  assert.match(view.props.strings.join(""), /role="group"/);
  assert.equal(Attr(view, "aria-labelledby"), "type");
  assert.equal(Attr(view, "aria-label"), undefined);
  const buttons = Buttons(view);
  for (const button of buttons) {
    assert.match(button.props.strings.join(""), /<button\s+type="button"/);
    assert.equal(Attr(button, "tabindex"), undefined);
    assert.equal(Attr(button, "disabled"), false);
    Click(button);
  }

  assert.deepEqual(changes, [[false], [1, "1", false], [1]]);
  assert.deepEqual(
    buttons.map((button) => Attr(button, "aria-pressed")),
    ["true", "false", "true"],
  );
  assert.equal(buttons[0].props.values.find(Array.isArray)[1].props.values[0], 0);
  assert.equal(buttons[2].props.values.find(Array.isArray)[1], null);
});

test("ToggleGroup announces Max and permits removal even when an option becomes unavailable", () => {
  const changes = [];
  const view = Render({ Max: 2, Values: [1, false], OnChange: (next) => changes.push(next) });
  assert.match(view.props.strings.join(""), /role="status"/);
  assert.match(view.props.values.at(-1), /up to 2 options.*Deselect/);
  const buttons = Buttons(view);
  assert.deepEqual(
    buttons.map((button) => Attr(button, "disabled")),
    [false, true, false],
  );
  Click(buttons[1]);
  Click(buttons[0]);
  assert.deepEqual(changes, [[false]]);

  const updated = Render({ Max: 2, Values: changes[0] });
  assert.equal(updated.props.values.at(-1), null);
  assert.deepEqual(
    Buttons(updated).map((button) => Attr(button, "disabled")),
    [true, false, false],
  );
  assert.match(Render({ Max: 1, Values: [false] }).props.values.at(-1), /only one option/);
});

test("ToggleGroup disables every button with the group and validates its inputs", () => {
  for (const button of Buttons(Render({ Values: [1], Disabled: true, OnChange: assert.fail }))) {
    assert.equal(Attr(button, "disabled"), true);
    Click(button);
  }

  assert.throws(() => ToggleGroup(), /Label/);
  assert.throws(() => Render({ Max: 0 }), /Max/);
  assert.throws(() => Render({ Values: "1" }), /Values/);
});
