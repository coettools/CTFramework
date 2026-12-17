import assert from "node:assert/strict";
import test from "node:test";
import { ReorderableList, ReorderableListComponent } from "../../src/components/ReorderableList.js";

const Items = [0, "b", "last"].map((Id) => ({ Id, Label: "Track " + Id, Content: "Song" }));
const Options = { Label: "Playlist", Items, OnMove: () => {} };

test("ReorderableList validates row identity, accessible names and controlled moves", () => {
  assert.equal(ReorderableList({ ...Options, Key: 0 }).key, 0);
  for (const invalid of [{ Label: "" }, { Items: 1 }, { OnMove: null }, { Disabled: "no" }, { Items: [Items[0], Items[0]] }, { Items: [{ Id: NaN, Label: "A" }] }, { Items: [{ Id: 4 }] }]) {
    assert.throws(() => ReorderableList({ ...Options, ...invalid }), TypeError);
  }
});

test("ReorderableList keys content by stable ID and omits the handle for a single row", () => {
  const list = new ReorderableListComponent(Options);
  const rows = list.Render().props.values[1];
  assert.deepEqual(
    rows.map((row) => row.key),
    [0, "b", "last"],
  );
  assert.equal(rows[0].props.values[1], "Song");
  list.props = { ...Options, Items: Items.slice(0, 1) };
  assert.equal(list.Render().props.values[1][0].props.values[0], null);
});

const CreateList = (context) => {
  const moves = [];
  const list = new ReorderableListComponent({ ...Options, OnMove: (id, to) => moves.push([id, to]) });
  const rows = Items.map((_, index) => ({
    setAttribute(name, value) {
      this[name] = value;
    },
    removeAttribute(name) {
      delete this[name];
    },
    getBoundingClientRect: () => ({ top: index * 60, height: 60 }),
    scrollIntoView() {},
  }));
  const handle = { parentElement: rows[0], focus() {}, isConnected: false };
  const status = {};
  list.vnode = { dom: { firstElementChild: { children: rows }, lastElementChild: status } };
  const Press = (key) => list.KeyDown({ key, currentTarget: handle, preventDefault() {}, stopPropagation() {} }, 0);
  const frame = globalThis.requestAnimationFrame;
  const cancel = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};

  context.after(() => {
    if (frame) globalThis.requestAnimationFrame = frame;
    else delete globalThis.requestAnimationFrame;
    if (cancel) globalThis.cancelAnimationFrame = cancel;
    else delete globalThis.cancelAnimationFrame;
  });

  return { list, rows, moves, Press, status };
};

test("keyboard movement previews the final position and requests just one change", (context) => {
  const { list, rows, moves, Press, status } = CreateList(context);
  Press(" ");
  assert.match(status.textContent, /Picked up Track 0/);
  Press("ArrowUp");
  Press("End");
  assert.equal(rows[2]["data-placement"], "after");
  Press("ArrowUp");
  assert.match(status.textContent, /2 of 3/);
  Press("Home");
  Press("ArrowDown");
  assert.deepEqual(moves, []);
  Press("Enter");
  assert.deepEqual(moves, [[0, 1]]);
  assert.equal(list.props.Items, Items);
  assert.ok(rows.every((row) => !Object.hasOwn(row, "data-placement") && !Object.hasOwn(row, "data-moving")));
});

test("midpoint tracking, cancellation and disabled rows leave the order unchanged", (context) => {
  const { list, rows, moves, Press, status } = CreateList(context);
  Press("Enter");
  list.Track(120);
  assert.equal(rows[1]["data-placement"], "after");
  list.Track(180);
  assert.equal(rows[2]["data-placement"], "after");
  Press("Escape");
  assert.match(status.textContent, /cancelled/);
  Press(" ");
  Press(" ");
  list.props = { ...Options, Disabled: true };
  Press("Enter");
  assert.equal(list._move, null);
  assert.deepEqual(moves, []);
});
