import assert from "node:assert/strict";
import test from "node:test";
import { Timeline } from "../../src/components/Timeline.js";

const Attribute = (view, name) => view.props.values.find((value) => value?.__ctTemplateMarker === "attribute" && value.name === name)?.value;
const Handler = (view, type) => view.props.values.find((value) => value?.eventType === type).handler;
const Control = (options = {}) => {
  const calls = [];
  const node = Timeline({
    Key: "replay",
    Label: "Recording",
    End: 5.55,
    Value: 2.6,
    OnPlay: (playing) => calls.push(["play", playing]),
    OnSeek: (time) => calls.push(["seek", time]),
    OnSpeed: (speed) => calls.push(["speed", speed]),
    ...options,
  });
  const control = new node.tag(node.props);
  const update = (props) => {
    control.props = { ...control.props, ...props };

    return control.Render();
  };

  return { calls, node, update, view: control.Render() };
};

const Press = (view, key, extra) => {
  let prevented = false;
  Handler(
    view,
    "keydown",
  )({
    key,
    preventDefault: () => {
      prevented = true;
    },
    ...extra,
  });

  return prevented;
};

test("Timeline is controlled, with one play action that restarts from zero at the end", () => {
  const { calls, node, view, update } = Control();
  assert.equal(node.key, "replay");
  assert.equal(Attribute(view, "title"), "Play");
  assert.equal(Attribute(view, "value"), 2.6);
  Handler(view, "click")();
  assert.equal(Attribute(update({}), "title"), "Play");

  const playing = update({ Playing: true });
  assert.equal(Attribute(playing, "title"), "Pause");
  Handler(playing, "click")();

  const ended = update({ Value: 6 });
  assert.equal(Attribute(ended, "title"), "Play again");
  assert.equal(Attribute(ended, "value"), 5.55);
  Handler(ended, "click")();
  assert.deepEqual(calls, [
    ["play", true],
    ["play", false],
    ["seek", 0],
    ["play", true],
  ]);
  assert.equal(Attribute(update({ Value: 0 }), "title"), "Pause");
});

test("keys pause playback, use the configured increments and reach both ends off the step grid", () => {
  const { calls, view, update } = Control({ Playing: true, Step: 0.2, LargeStep: 1.25 });
  assert.equal(Press(view, "Tab"), false);
  assert.equal(Press(view, "ArrowRight", { ctrlKey: true }), false);
  assert.equal(Press(view, "ArrowRight"), true);
  assert.deepEqual(calls.splice(0), [
    ["play", false],
    ["seek", 2.8],
  ]);

  let value = 2.8;
  for (const [key, expected] of [
    ["ArrowLeft", 2.6],
    ["PageUp", 3.85],
    ["PageDown", 2.6],
    ["Home", 0],
    ["ArrowLeft", 0],
    ["End", 5.55],
    ["ArrowRight", 5.55],
    ["ArrowDown", 5.35],
    ["ArrowUp", 5.55],
  ]) {
    assert.equal(Press(update({ Playing: false, Value: value }), key), true);
    assert.deepEqual(calls.splice(0), [["seek", expected]]);
    value = expected;
  }
});

test("grabbing a playing slider pauses before immediate input and the app controls the accepted position", () => {
  const { calls, view, update } = Control({ Playing: true });
  const slider = { value: "4.85" };
  Handler(view, "pointerdown")({ button: 0, isPrimary: true });
  assert.deepEqual(calls, [["play", false]]);
  Handler(view, "input")({ currentTarget: slider });
  assert.equal(slider.value, "2.6");
  assert.deepEqual(calls.splice(0), [
    ["play", false],
    ["seek", 4.85],
  ]);

  const next = update({ Value: 4.85, Playing: false });
  assert.equal(Attribute(next, "value"), 4.85);
  Handler(next, "input")({ currentTarget: { value: "1.12" } });
  assert.deepEqual(calls, [["seek", 1.12]]);
});

test("marks have formatted tooltips and a stable slider description without playback announcements", () => {
  const { view, update } = Control({
    Format: (seconds) => `${seconds} s`,
    Marks: [
      { Time: -0.1, Label: "Before" },
      { Time: 0, Label: "Start" },
      { Time: 5.55, Label: "Limit", Tone: "danger" },
      { Time: 5.56, Label: "After" },
    ],
  });
  assert.match(view.props.strings.join(""), /type="range"/);
  assert.doesNotMatch(view.props.strings.join(""), /aria-live|role="status"|<output/);
  assert.equal(Attribute(view, "aria-valuetext"), "2.6 s");
  assert.ok(view.props.values.includes("Start, 0 s. Limit, 5.55 s"));
  const marks = view.props.values.find(Array.isArray);
  assert.deepEqual(
    marks.map((mark) => Attribute(mark, "title")),
    ["Start, 0 s", "Limit, 5.55 s"],
  );
  assert.deepEqual(
    marks.map((mark) => Attribute(mark, "style").left),
    ["0%", "100%"],
  );
  assert.equal(Attribute(marks[1], "data-tone"), "danger");
  const id = Attribute(view, "id");
  assert.ok(id);
  assert.equal(Attribute(view, "aria-describedby"), id);
  assert.equal(Attribute(update({ Playing: true, Value: 3 }), "aria-describedby"), id);
  assert.equal(Attribute(update({ Marks: [] }), "aria-describedby"), null);
});

test("the optional speed selector requests numeric speeds without changing the controlled selection", () => {
  const { calls, view, update } = Control();
  const select = (template) => template.props.values.find((value) => value?.props?.strings?.[0].startsWith("<select"));
  assert.equal(select(view), undefined);
  const speed = select(update({ Speeds: [0.5, 1, 2, 4] }));
  const field = { value: "0.5" };
  Handler(speed, "change")({ currentTarget: field });
  assert.deepEqual(calls, [["speed", 0.5]]);
  assert.equal(field.value, "1");
  assert.equal(Attribute(select(update({ Speed: 0.5 })), "value"), 0.5);
});

test("empty timelines are disabled and invalid inputs fail clearly", () => {
  const { view } = Control({ End: 0 });
  assert.equal(Attribute(view, "value"), 0);
  assert.equal(Attribute(view, "disabled"), true);
  assert.equal(Press(view, "End"), false);
  for (const props of [{ Label: " " }, { End: -1 }, { Value: Infinity }, { Step: 0 }, { LargeStep: NaN }, { Speeds: [-1] }, { Format: 1 }, { OnSeek: "seek" }]) assert.throws(() => Control(props), /Timeline/);
});
