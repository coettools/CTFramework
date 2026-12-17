import assert from "node:assert/strict";
import test from "node:test";
import { CT } from "../../src/CTFramework.js";
import { SegmentedControl } from "../../src/components/SegmentedControl.js";

const Attr = (view, name) => view.props.values.find((entry) => entry?.name === name)?.value;
const Buttons = (view) => view.props.values.find(Array.isArray);
const Handler = (button, type) => button.props.values.find((entry) => entry?.eventType === type).handler;
const choices = [
  { Value: false, Label: "Write" },
  { Value: 0, Label: "Preview", Disabled: true },
  { Value: true, Label: "Read" },
  { Value: "true", Label: "Compare" },
];
const Render = (props) => SegmentedControl({ Label: "Mode", Options: choices, Value: true, ...props });

test("SegmentedControl keeps raw values, stable keys and one enabled tab stop", () => {
  const changes = [];
  const view = Render({ LabelId: "mode", OnChange: (value) => changes.push(value) });
  assert.match(view.props.strings.join(""), /role="radiogroup"/);
  assert.equal(Attr(view, "aria-labelledby"), "mode");
  assert.equal(Attr(view, "aria-label"), undefined);
  const buttons = Buttons(view);
  assert.deepEqual(
    buttons.map((button) => button.key),
    [false, 0, true, "true"],
  );
  assert.deepEqual(
    buttons.map((button) => Attr(button, "tabindex")),
    [-1, -1, 0, -1],
  );
  assert.deepEqual(
    buttons.map((button) => Attr(button, "aria-checked")),
    ["false", "false", "true", "false"],
  );
  for (const button of buttons) Handler(button, "click")();
  Handler(buttons[0], "click")();
  assert.deepEqual(changes, [false, "true", false]);
  assert.equal(Attr(buttons[2], "aria-checked"), "true");

  const fallback = Buttons(Render({ Value: 0 }));
  assert.equal(Attr(fallback[1], "aria-checked"), "true");
  assert.deepEqual(
    fallback.map((button) => Attr(button, "tabindex")),
    [0, -1, -1, -1],
  );
  for (const button of Buttons(Render({ Disabled: true, OnChange: assert.fail }))) {
    assert.equal(Attr(button, "tabindex"), -1);
    assert.equal(Attr(button, "disabled"), true);
    Handler(button, "click")();
  }
});

test("SegmentedControl moves focus and requests selection on arrows, Home and End only", () => {
  const changes = [];
  let current = 2;
  const parentElement = { children: choices.map((_, index) => ({ focus: () => (current = index) })) };
  const Key = (key, ctrlKey = false) => {
    let prevented = false;
    const buttons = Buttons(Render({ Value: choices[current].Value, OnChange: (value) => changes.push(value) }));
    Handler(buttons[current], "keydown")({ key, ctrlKey, currentTarget: { parentElement }, preventDefault: () => (prevented = true) });

    return prevented;
  };

  for (const key of [" ", "Enter", "Tab"]) assert.equal(Key(key), false);
  assert.equal(Key("ArrowDown", true), false);
  for (const [key, index] of [
    ["ArrowUp", 0],
    ["ArrowLeft", 3],
    ["ArrowRight", 0],
    ["ArrowDown", 2],
    ["End", 3],
    ["End", 3],
    ["Home", 0],
  ]) {
    assert.equal(Key(key), true);
    assert.equal(current, index);
  }

  assert.deepEqual(changes, [false, "true", false, true, "true", false]);
});

test("SegmentedControl keeps templates, zero counts, styling hooks and separate actions", () => {
  const portrait = CT.Html`<img src="/portrait.png" alt="" />`;
  const action = CT.Html`<button type="button">Add</button>`;
  const options = [{ Value: 1, Label: [portrait, "First"], Count: 0, Title: "First set" }];
  const grid = Render({ Options: options, Layout: "grid", Actions: action });
  assert.equal(Attr(grid, "data-layout"), "grid");
  assert.equal(Attr(Render({ Look: "joined" }), "data-look"), "joined");
  assert.equal(grid.props.values.at(-1), action);
  assert.match(grid.props.strings.at(-2), /<\/div>/);
  const [button] = Buttons(grid);
  assert.match(button.props.strings.join(""), /role="radio"/);
  assert.equal(Attr(button, "title"), "First set");
  assert.equal(Attr(button, "data-value"), "1");
  const [label, count] = button.props.values.find(Array.isArray);
  assert.equal(label.props.values[0], options[0].Label);
  assert.equal(count.props.values[0], 0);
});

test("SegmentedControl rejects missing labels, duplicate values and invalid layout options", () => {
  assert.throws(() => SegmentedControl(), /Label/);
  assert.throws(() => Render({ Options: [choices[0], choices[0]] }), /unique/);
  assert.throws(() => Render({ Options: [{ Value: 1 }] }), /Label/);
  assert.throws(() => Render({ Layout: "vertical" }), /Layout/);
  assert.throws(() => Render({ Look: "tabs" }), /Look/);
});
