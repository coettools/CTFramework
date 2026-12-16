import assert from "node:assert/strict";
import test from "node:test";
import { DialogComponent } from "../../src/components/Dialog.js";
import { SearchDialog, SearchDialogComponent } from "../../src/components/SearchDialog.js";
import { SearchPanel, SearchPanelComponent } from "../../src/components/SearchPanel.js";

const Item = (Id) => ({ Id, Label: Id, Href: `/${Id}` });
const Group = (Id, ...ids) => ({ Id, Label: Id, Items: ids.map(Item) });
const Search = (query) => [Group("Skills", query, "fire"), Group("Stats", "speed")];
const options = { Label: "Search everything", Search };
const Attr = (view, name) => view.props.values.find((value) => value?.name === name)?.value;
const Event = (view, type) => view.props.values.find((value) => value?.eventType === type).handler;
const Views = (view) => view.props.values.flat().filter((value) => value?.tag);
const Control = (props = {}) => {
  const panel = new SearchPanelComponent({ ...options, DefaultQuery: "ice", ...props });
  panel.Render();

  return panel;
};

const Press = (panel, key, changes = {}) => {
  const event = {
    key,
    currentTarget: { value: panel.GetQuery() },
    preventDefault() {
      this.defaultPrevented = true;
    },
    ...changes,
  };
  panel.HandleKeyDown(event);

  return Boolean(event.defaultPrevented);
};

test("search controls validate their inputs, and custom results require unique ids and usable links", () => {
  assert.equal(SearchPanel({ ...options, Key: 0 }).key, 0);
  assert.equal(SearchDialog({ ...options, Key: "find" }).key, "find");
  for (const props of [{ Label: "" }, { Search: false }, { Query: null }, { Nothing: true }, { OnSelect: 1 }]) assert.throws(() => SearchPanel({ ...options, ...props }), TypeError);
  assert.throws(() => Control({ Search: () => [Group("one", "ice"), Group("two", "ice")] }), /unique.*"ice"/);
  const group = Group("one", "ice");
  group.Items[0].Href = "javascript:alert(1)";
  assert.throws(() => Control({ Search: () => [group] }), /Href/);
  group.Items[0] = { ...Item("ice"), Match: [[1, 6]] };
  assert.throws(() => Control({ Search: () => [group] }), /Match/);
});

test("Start is outside the list, a controlled query drives results and Nothing receives the empty search", () => {
  const changes = [];
  const panel = Control({ Query: "", Start: "Browse", HideLabel: true, Search: () => [], OnQueryChange: (query) => changes.push(query), Nothing: (query) => `No ${query}` });
  const initial = panel.Render();
  assert.equal(Attr(initial, "aria-expanded"), "false");
  assert.equal(Views(initial)[0].props.Content, "Browse");
  Event(initial, "input")({ currentTarget: { value: "cold" } });
  assert.deepEqual(changes, ["cold"]);
  assert.equal(panel.GetQuery(), "");
  panel.props = { ...panel.props, Query: "cold" };
  assert.ok(Views(panel.Render())[0].props.values.includes("No cold"));
});

test("Arrow keys stop at both ends across groups, preserving the active id only while present", () => {
  const selections = [];
  const panel = Control({ OnSelect: (item) => selections.push(item.Id) });
  for (const key of ["Home", "End", "Tab"]) assert.equal(Press(panel, key), false);
  assert.equal(Press(panel, "Enter", { isComposing: true }), false);
  Press(panel, "ArrowUp");
  Press(panel, "Enter");
  for (let index = 0; index < 3; index++) Press(panel, "ArrowDown");
  Press(panel, "Enter");
  panel.ChangeQuery("cold");
  panel.Render();
  Press(panel, "Enter");
  Press(panel, "ArrowUp");
  Press(panel, "Enter");
  panel.props = { ...panel.props, Search: (query) => [Group("new", query)] };
  panel.Render();
  Press(panel, "Enter");
  assert.deepEqual(selections, ["ice", "speed", "speed", "fire", "cold"]);
});

test("Enter in the input event turn uses the new text, and loading searches start when ready", async () => {
  const selected = [];
  const panel = Control({ OnSelect: (item, event) => selected.push([item.Id, event.key]) });
  Event(panel.Render(), "input")({ currentTarget: { value: "new" } });
  assert.equal(Press(panel, "Enter"), true);
  assert.deepEqual(selected, [["new", "Enter"]]);

  panel.props = { ...panel.props, Loading: true };
  panel.ChangeQuery("ready");
  panel.Render();
  Press(panel, "Enter");
  assert.equal(selected.length, 1);
  panel.props = { ...panel.props, Loading: false };
  panel.Render();
  await Promise.resolve();
  assert.deepEqual(selected[1], ["ready", "Enter"]);
});

test("a pending search keeps links visible, drops late answers and never activates an outdated result", async () => {
  const answers = new Map();
  const selected = [];
  const panel = Control({ OnSelect: (item) => selected.push(item.Id) });
  panel.props = { ...panel.props, Search: (query) => new Promise((resolve, reject) => answers.set(query, { resolve, reject })) };
  panel.ChangeQuery("co");
  panel.Render();
  panel.ChangeQuery("cold");
  const pending = panel.Render();
  assert.equal(Attr(pending, "aria-busy"), "true");
  assert.equal(Attr(Views(Views(pending)[0])[0], "href"), "/ice");
  Press(panel, "Enter");
  assert.deepEqual(selected, []);
  answers.get("cold").resolve([Group("new", "cold")]);
  await Promise.resolve();
  answers.get("co").resolve([Group("old", "co")]);
  await Promise.resolve();
  assert.deepEqual(selected, ["cold"]);
  assert.equal(Attr(Views(Views(panel.Render())[0])[0], "href"), "/cold");

  panel.ChangeQuery("failed");
  panel.Render();
  answers.get("failed").reject(new Error("private"));
  await Promise.resolve();
  assert.match(Views(panel.Render())[0].props.values[0], /Search failed/);
  panel.ChangeQuery("later");
  panel.Render();
  Press(panel, "Enter");
  panel.ComponentOnUnmount();
  answers.get("later").resolve([Group("late", "later")]);
  await Promise.resolve();
  assert.deepEqual(selected, ["cold"]);
});

test("links leave modified clicks alone, and normal choices close with or without a router", () => {
  const calls = [];
  const panel = Control({ OnSelect: (item) => calls.push(item.Id), CloseSearch: () => calls.push("close") });
  const group = Views(panel.Render()).find((view) => view.props.strings[0].includes("ct-search-group"));
  const first = Views(group)[0];
  assert.equal(Attr(first, "href"), "/ice");
  assert.equal(Attr(first, "aria-selected"), "true");
  const click = Event(first, "click");
  for (const event of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { defaultPrevented: true }]) click(event);
  assert.deepEqual(calls, []);
  click({ button: 0, preventDefault: () => calls.push("prevent") });
  assert.deepEqual(calls, ["prevent", "ice", "close"]);
  panel.props = { ...panel.props, OnSelect: undefined };
  click({ button: 0, preventDefault: () => calls.push("prevent") });
  assert.equal(calls.pop(), "close");
  assert.equal(calls.length, 3);
});

test("keyboard link activation respects Ctrl and Cmd, even without a routing callback", () => {
  const calls = [];
  const panel = Control({ CloseSearch: () => calls.push("close") });
  const link = {
    click() {
      calls.push([this.href, this.target]);
    },
  };
  panel.vnode = { dom: { ownerDocument: { createElement: () => ({ ...link }) } } };
  Press(panel, "Enter");
  panel.props = { ...panel.props, OnSelect: () => calls.push("select") };
  Press(panel, "Enter", { ctrlKey: true });
  Press(panel, "Enter", { metaKey: true });
  assert.deepEqual(calls, [["/ice", undefined], "close", ["/ice", "_blank"], ["/ice", "_blank"]]);
});

test("SearchDialog uses Dialog, remembers text across openings and clears on Escape before closing", () => {
  const calls = [];
  const dialog = new SearchDialogComponent({ ...options, Open: true, OnClose: () => calls.push("close"), OnQueryChange: (text) => calls.push(text) });
  assert.ok(dialog instanceof DialogComponent);
  const Panel = () => new SearchPanelComponent(Views(Views(dialog.Render())[0])[0].props);
  Panel().ChangeQuery("speed");
  dialog.props.Open = false;
  assert.equal(Views(dialog.Render()).length, 0);
  dialog.props.Open = true;
  const panel = Panel();
  assert.equal(panel.GetQuery(), "speed");
  assert.equal(Press(panel, "Escape"), true);
  assert.equal(Press(panel, "Escape"), true);
  assert.deepEqual(calls, ["speed", "", "close"]);
});
