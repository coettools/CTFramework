import assert from "node:assert/strict";
import test from "node:test";
import { Toast, ToastComponent } from "../../src/components/Toast.js";

const Update = (toast, props) => {
  const previous = toast.props;
  toast.props = { ...previous, ...props };
  toast.ComponentOnUpdate(previous, toast.state);
};

const Fire = (view, type, event) => view.props.values.find((value) => value?.eventType === type).handler(event);
const Clock = (context) => {
  context.mock.timers.enable({ apis: ["setTimeout", "Date"] });

  return (time) => context.mock.timers.tick(time);
};

test("Toast keeps the polite status mounted and actions before Close do not dismiss it", () => {
  const calls = [];
  const node = Toast({
    Key: "notice",
    Visible: false,
    Message: "Chapter removed",
    Actions: [{ Label: "Undo", OnClick: () => calls.push("undo") }],
    OnClose: () => calls.push("close"),
  });
  assert.equal(node.key, "notice");
  const toast = new node.tag(node.props);
  const idle = toast.Render();
  assert.match(idle.props.strings.join(""), /role="status" aria-live="polite"/);
  assert.doesNotMatch(JSON.stringify(idle), /Chapter removed|<button/);

  Update(toast, { Visible: true });
  const shown = toast.Render();
  assert.equal(shown.props.strings, idle.props.strings);
  assert.match(JSON.stringify(shown), /Chapter removed.*Undo.*Close notification/);
  Fire(shown.props.values.find(Array.isArray)[0], "click");
  assert.deepEqual(calls, ["undo"]);
  assert.equal(toast.state.IsVisible, true);
  Fire(shown.props.values.at(-1), "click");
  assert.deepEqual(calls, ["undo", "close"]);
  assert.doesNotMatch(JSON.stringify(toast.Render()), /Chapter removed|<button/);
});

test("Toast restarts on a different message, ignores unrelated renders and cancels on hide or unmount", (context) => {
  const tick = Clock(context);
  const closed = [];
  const toast = new ToastComponent({ Message: "First", OnClose: () => closed.push(toast.props.Message) });
  toast.ComponentOnMount();
  tick(9000);
  Update(toast, { Duration: 8000 });
  tick(7000);
  Update(toast, { Message: "Second" });
  tick(4000);
  Update(toast, { Title: "Changes" });
  tick(3999);
  assert.deepEqual(closed, []);
  tick(1);
  assert.deepEqual(closed, ["Second"]);

  Update(toast, { Visible: false });
  const previousState = toast.state;
  Update(toast, { Visible: true });
  toast.ComponentOnUpdate(toast.props, previousState);
  assert.equal(toast.state.IsVisible, true);
  tick(100);
  Update(toast, { Visible: false });
  tick(8000);
  Update(toast, { Visible: true });
  toast.ComponentOnUnmount();
  tick(8000);
  assert.deepEqual(closed, ["Second"]);
});

test("Toast counts down only while neither hovered nor focused, including focus moving between buttons", (context) => {
  const tick = Clock(context);
  let closed = 0;
  const toast = new ToastComponent({ Duration: 1000, Message: "Saved", OnClose: () => closed++ });
  const view = toast.Render();
  toast.ComponentOnMount();
  tick(300);
  Fire(view, "pointerenter");
  tick(2000);
  Fire(view, "focusin");
  Fire(view, "pointerleave");
  tick(2000);
  Fire(view, "focusout", { currentTarget: { contains: () => true } });
  tick(2000);
  Fire(view, "focusout", { currentTarget: { contains: () => false } });
  tick(699);
  assert.equal(closed, 0);
  tick(1);
  assert.equal(closed, 1);
  toast.ComponentOnUnmount();
});
