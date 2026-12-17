import assert from "node:assert/strict";
import test from "node:test";
import { Switch } from "../../src/components/Switch.js";

const Attr = (view, name) => view.props.values.find((entry) => entry.name === name)?.value;
const Click = (view) => view.props.values.find((entry) => entry.eventType === "click").handler();

test("Switch uses a named native button and prefers the visible label", () => {
  assert.throws(() => Switch({ Label: " " }), /Label/);
  assert.throws(() => Switch({ Label: "Motion", Checked: "false" }), /Checked/);
  const view = Switch({ Key: 0, Id: "motion", Label: "Motion", LabelId: "motion-label" });
  assert.equal(view.key, 0);
  assert.match(view.props.strings.join(""), /<button\s+type="button"\s+role="switch"/);
  assert.equal(Attr(view, "id"), "motion");
  assert.equal(Attr(view, "aria-labelledby"), "motion-label");
  assert.equal(Attr(view, "aria-label"), undefined);
  assert.equal(Attr(view, "aria-checked"), "false");
});

test("Switch requests the inverse of Checked until its caller updates it and ignores disabled clicks", () => {
  const changes = [];
  const options = { Label: "Motion", OnChange: (checked) => changes.push(checked) };
  const off = Switch(options);
  assert.equal(Attr(off, "aria-label"), "Motion");
  Click(off);
  Click(off);
  assert.equal(Attr(off, "aria-checked"), "false");

  const on = Switch({ ...options, Checked: true });
  assert.equal(Attr(on, "aria-checked"), "true");
  Click(on);
  const disabled = Switch({ ...options, Checked: true, Disabled: true });
  assert.equal(Attr(disabled, "disabled"), true);
  Click(disabled);
  assert.deepEqual(changes, [true, true, false]);
});
