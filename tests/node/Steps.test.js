import assert from "node:assert/strict";
import test from "node:test";
import { CT, Component, Steps } from "../../src/Index.js";

const Rows = (view) => view.props.values.find(Array.isArray);
const Attribute = (view, name) => view.props.values.find((value) => value.name === name)?.value;

test("Steps renders a named ordered list with decorative numbers and a default list look", () => {
  const view = Steps({ Key: 0, Label: "Installation", Items: [{ Id: "open", Content: "Open the installer." }] });
  assert.equal(view.key, 0);
  assert.match(view.props.strings.join(""), /<ol class="ct-steps" role="list"/);
  assert.equal(Attribute(view, "aria-label"), "Installation");
  assert.equal(Attribute(view, "data-look"), "list");

  const [row] = Rows(view);
  assert.match(row.props.strings.join(""), /<li class="ct-steps-item">\s*<span class="ct-steps-number" aria-hidden="true">/);
  assert.deepEqual(row.props.values, [1, "Open the installer."]);

  const empty = Steps({ Items: [] });
  assert.equal(Attribute(empty, "aria-label"), undefined);
  assert.deepEqual(Rows(empty), []);
});

test("Steps preserves item keys and renumbers text, templates and managed views after changes", () => {
  class Help extends Component {
    Render() {
      return CT.Html`<a href="/help">Get help</a>`;
    }
  }

  const open = { Id: 0, Content: CT.Html`<p>Open the file.</p>` };
  const read = { Id: "read", Content: "Read the instructions." };
  const help = { Id: "help", Content: CT.View({ Component: Help }) };
  const list = Steps({ Items: [open, read, help] });
  const cards = Steps({ Look: "cards", Items: [help, open, { Id: "finish", Content: "Finish setup." }] });
  assert.equal(Attribute(cards, "data-look"), "cards");
  assert.deepEqual(
    Rows(list).map((row) => row.key),
    [0, "read", "help"],
  );
  assert.deepEqual(
    Rows(cards).map((row) => row.key),
    ["help", 0, "finish"],
  );
  const [first, second, third] = Rows(cards);
  assert.equal(first.props.values[1], help.Content);
  assert.equal(second.props.values[1], open.Content);
  assert.deepEqual(
    Rows(cards).map((row) => row.props.values[0]),
    [1, 2, 3],
  );
  assert.equal(third.props.values[1], "Finish setup.");
});

test("Steps rejects invalid looks, labels, items, duplicate keys and missing content", () => {
  const item = { Id: "open", Content: "Open the file." };
  assert.throws(() => Steps({ Look: "grid", Items: [item] }), /Look/);
  assert.throws(() => Steps({ Label: " ", Items: [item] }), /Label/);
  assert.throws(() => Steps({ Items: {} }), /Items/);
  assert.throws(() => Steps({ Items: [item, item] }), /unique.*open/);
  for (const Id of [undefined, " ", NaN, Infinity, false]) {
    assert.throws(() => Steps({ Items: [{ ...item, Id }] }), /Id/);
  }

  for (const Content of [undefined, null, false, {}, () => {}]) {
    assert.throws(() => Steps({ Items: [{ ...item, Content }] }), /Content/);
  }
});
