import assert from "node:assert/strict";
import test from "node:test";
import { CT } from "../../src/CTFramework.js";
import { BrowseLayout, BrowseLayoutComponent } from "../../src/components/BrowseLayout.js";
import { BrowseListComponent } from "../../src/components/BrowseList.js";
import { IndexItems, ListRows, SearchItems, WindowRows } from "../../src/utils/BrowseItems.js";

const items = [
  {
    Id: "boots",
    Label: "Boots",
    Href: "/items/boots",
    Count: 3,
    Items: [
      { Id: "evasion", Label: "Evasion", Selectable: false, Items: [{ Id: "drakeskin", Label: "Drakeskin Boots", Detail: "80", Keywords: ["leather"] }] },
      { Id: "iron", Label: "Iron Greaves" },
    ],
  },
  { Id: "helmets", Label: "Helmets", Count: 258 },
  { Id: "belts", Label: "Belts", Disabled: true },
];

const Control = (props = {}) => {
  const control = new BrowseLayoutComponent({ Label: "Item bases", Items: items, Content: () => null, ...props });
  control.Render();

  return control;
};

const Rows = (control) => {
  control.Render();

  return control._rows.map((row) => row.entry.id);
};

const Entry = (control, id) => control.GetIndex().byId.get(id);
const Attr = (view, name) => view.props.values.find((value) => value?.name === name)?.value;
const Views = (view) => view.props.values.flat().filter((value) => value?.tag);
const Click = (changes = {}) => ({
  button: 0,
  defaultPrevented: false,
  prevented: false,
  preventDefault() {
    this.prevented = true;
  },
  ...changes,
});

test("BrowseLayout validates its options, and names a duplicate Id", () => {
  const Content = () => null;
  assert.equal(BrowseLayout({ Key: 0, Label: "Guides", Content }).key, 0);
  for (const options of [
    { Content },
    { Label: "Guides" },
    { Label: "Guides", Content, Value: "" },
    { Label: "Guides", Content, Query: null },
    { Label: "Guides", Content, OnChange: true },
    { Label: "Guides", Content, Matches: [] },
    { Label: "Guides", Content, Expanded: "boots" },
    { Label: "Guides", Content, Narrow: "wide" },
    { Label: "Guides", Content, EmptyLabel: " " },
  ]) {
    assert.throws(() => BrowseLayout(options), TypeError);
  }

  for (const Items of [{}, [{ Id: "a" }], [{ Id: "a", Label: "A", Items: {} }], [{ Id: "a", Label: "A", Keywords: "b" }], [{ Id: "a", Label: "A", Count: "3" }], [{ Id: "a", Label: "A", Href: 1 }]]) {
    assert.throws(() => IndexItems(Items), TypeError);
  }

  assert.throws(() => IndexItems([...items, { Id: "more", Label: "More", Items: [{ Id: "drakeskin", Label: "Again" }] }]), /unique: "drakeskin"/);
  assert.doesNotThrow(() =>
    IndexItems([
      { Id: 0, Label: "Zero" },
      { Id: "0", Label: "Text zero" },
    ]),
  );
});

test("the first item that can be opened is the default value, and null means nothing is chosen", () => {
  assert.equal(Control().GetValue(), "boots");
  assert.equal(Control({ Items: [{ Id: "heading", Label: "Heading", Selectable: false, Items: [{ Id: "a", Label: "A" }] }] }).GetValue(), "a");
  assert.equal(Control({ Items: [items[2], items[1]] }).GetValue(), "helmets");
  assert.equal(Control({ Items: [] }).GetValue(), null);
  assert.equal(Control({ Value: null }).GetValue(), null);
  assert.equal(Control({ DefaultValue: null }).GetValue(), null);
  assert.equal(Control({ Value: "not-loaded" }).GetValue(), "not-loaded");

  const seen = [];
  Control({ Value: null, Query: "x", Content: (state) => void seen.push(state) });
  assert.deepEqual(seen, [{ Value: null, Query: "x" }]);
});

test("uncontrolled selection and search change by themselves and report it", () => {
  const calls = [];
  const control = Control({ OnChange: (id, item) => calls.push([id, item.Label]), OnQueryChange: (query) => calls.push([query]) });
  control.ChangeQuery("iron");
  control.Select(Entry(control, "iron"));
  control.Select(Entry(control, "iron"));
  assert.equal(control.GetValue(), "iron");
  assert.equal(control.GetQuery(), "iron");
  assert.deepEqual(calls, [["iron"], ["iron", "Iron Greaves"]]);
});

test("controlled selection and search wait for the parent", () => {
  const calls = [];
  const control = Control({ Value: "boots", Query: "", OnChange: (id) => calls.push(id), OnQueryChange: (query) => calls.push(query) });
  control.ChangeQuery("iron");
  control.Select(Entry(control, "iron"));
  assert.equal(control.GetValue(), "boots");
  assert.equal(control.GetQuery(), "");
  assert.deepEqual(calls, ["iron", "iron"]);
  control.props = { ...control.props, Value: "iron", Query: "greaves" };
  assert.equal(control.GetValue(), "iron");
  assert.deepEqual(Rows(control), ["boots", "iron"]);
});

test("ClearOnChange clears the search first, also when the open item is chosen again", () => {
  const calls = [];
  const control = Control({ ClearOnChange: true, DefaultQuery: "boots", OnChange: (id) => calls.push(["value", id]), OnQueryChange: (query) => calls.push(["query", query]) });
  control.Select(Entry(control, "iron"));
  assert.equal(control.GetQuery(), "");
  control.ChangeQuery("iron");
  control.Select(Entry(control, "iron"));
  assert.deepEqual(calls, [
    ["query", ""],
    ["value", "iron"],
    ["query", "iron"],
    ["query", ""],
  ]);
});

test("search needs every word, in any order, in the label, keywords or the groups above", () => {
  const index = IndexItems(items);
  const Found = (query) => [...SearchItems(index, query).matched].map((entry) => entry.id);
  assert.equal(SearchItems(index, "  "), null);
  assert.deepEqual(Found("  DRAKE boots "), ["drakeskin"]);
  assert.deepEqual(Found("evasion leather"), ["drakeskin"]);
  assert.deepEqual(Found("boots iron"), ["iron"]);
  assert.deepEqual(Found("boots"), ["boots", "evasion", "drakeskin", "iron"]);
  assert.deepEqual(Found("boots helmets"), []);
  assert.equal(SearchItems(index, "skin").best.id, "drakeskin");
  // A word start is better than the middle of a word; a heading and a disabled item can't be opened.
  assert.equal(
    SearchItems(
      IndexItems([
        { Id: 1, Label: "Wildfire" },
        { Id: 2, Label: "Fireball" },
      ]),
      "fire",
    ).best.id,
    2,
  );
  assert.equal(SearchItems(index, "evasion").best.id, "drakeskin");
  assert.equal(SearchItems(index, "belts").best, null);
});

test("groups open for matches, can be closed during a search, and return to how they were", () => {
  const changes = [];
  const control = Control({ OnExpandedChange: (ids) => changes.push(ids) });
  assert.deepEqual(Rows(control), ["boots", "helmets", "belts"]);
  control.ChangeQuery("drake");
  assert.deepEqual(Rows(control), ["boots", "evasion", "drakeskin"]);
  control.Toggle(Entry(control, "evasion"));
  assert.deepEqual(Rows(control), ["boots", "evasion"]);
  control.ChangeQuery("drakeskin");
  assert.deepEqual(Rows(control), ["boots", "evasion", "drakeskin"]);
  control.ChangeQuery("");
  assert.deepEqual(Rows(control), ["boots", "helmets", "belts"]);
  assert.deepEqual(changes, []);
  control.Toggle(Entry(control, "boots"));
  assert.deepEqual(Rows(control), ["boots", "evasion", "iron", "helmets", "belts"]);
  assert.deepEqual(changes, [["boots"]]);
});

test("controlled groups wait for the parent, and a new value opens the groups around it", () => {
  const changes = [];
  const controlled = Control({ Expanded: [], OnExpandedChange: (ids) => changes.push(ids) });
  controlled.Toggle(Entry(controlled, "boots"));
  assert.deepEqual(Rows(controlled), ["boots", "helmets", "belts"]);
  assert.deepEqual(changes, [["boots"]]);

  const control = Control({ Value: "drakeskin" });
  assert.deepEqual(Rows(control), ["boots", "evasion", "drakeskin", "iron", "helmets", "belts"]);
  control.Toggle(Entry(control, "boots"));
  assert.deepEqual(Rows(control), ["boots", "helmets", "belts"]);

  const late = Control({ Value: "drakeskin", Items: [items[1]] });
  late.props = { ...late.props, Items: items };
  assert.deepEqual(Rows(late), ["boots", "evasion", "drakeskin", "iron", "helmets", "belts"]);
  assert.deepEqual(Rows(Control({ Value: "drakeskin", DefaultExpanded: [] })), ["boots", "helmets", "belts"]);
});

test("a group without its items asks for them once each time it is opened", () => {
  const asked = [];
  const control = Control({ OnExpand: (id) => asked.push(id) });
  const Toggle = () => {
    control.Toggle(Entry(control, "helmets"));
    control.Render();
    control.RequestItems();
    control.RequestItems();
  };

  Toggle();
  assert.deepEqual(asked, ["helmets"]);
  Toggle();
  Toggle();
  assert.deepEqual(asked, ["helmets", "helmets"]);
  control.props = { ...control.props, Items: [items[0], { ...items[1], Items: [{ Id: "cap", Label: "Cap" }] }] };
  assert.deepEqual(Rows(control), ["boots", "helmets", "cap"]);
  control.RequestItems();
  assert.equal(asked.length, 2);
});

test("a group can be a page, and one that isn't Selectable only opens and closes", () => {
  const calls = [];
  const list = new BrowseListComponent({ Rows: Control({ DefaultExpanded: ["boots", "evasion"] })._rows, Query: "", Open: null, OnOpen: (entry) => calls.push(["open", entry.id]), OnToggle: (entry) => calls.push(["toggle", entry.id]) });
  const Target = (index, part) => ({ closest: (selector) => (selector === "[data-entry]" ? { getAttribute: () => String(index) } : selector === part ? {} : null) });
  for (const target of [Target(0, ".ct-browse-label"), Target(0, ".ct-browse-toggle"), Target(1, ".ct-browse-label"), Target(1, ".ct-browse-toggle")]) list.HandleClick({ target });
  assert.deepEqual(calls, [
    ["open", "boots"],
    ["toggle", "boots"],
    ["toggle", "evasion"],
    ["toggle", "evasion"],
  ]);

  const event = Click({ target: Target(5, ".ct-browse-label") });
  list.HandleClick(event);
  assert.equal(calls.length, 4);
  assert.equal(event.prevented, true);
});

test("links call OnChange on a normal click and are left to the browser otherwise", () => {
  const calls = [];
  const control = Control({ Value: null, OnChange: (id, item) => calls.push([id, item.Href]) });
  const boots = Entry(control, "boots");
  for (const changes of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
    const event = Click(changes);
    control.OpenRow(boots, event);
    assert.equal(event.prevented, false);
  }

  assert.deepEqual(calls, []);
  const event = Click();
  control.OpenRow(boots, event);
  assert.equal(event.prevented, true);
  assert.deepEqual(calls, [["boots", "/items/boots"]]);

  const plain = Control();
  const followed = Click();
  plain.OpenRow(Entry(plain, "boots"), followed);
  assert.equal(followed.prevented, false);
});

test("Matches gives a flat list in the app's order, without unknown or repeated Ids", () => {
  const queries = [];
  const control = Control({ DefaultQuery: "Some Text", Matches: (query) => (queries.push(query), ["iron", "gone", "boots", "iron"]) });
  assert.deepEqual(Rows(control), ["iron", "boots"]);
  assert.deepEqual(queries, ["Some Text"]);
  assert.equal(control._rows[0].flat, true);
  assert.equal(control.GetSearch().best.id, "iron");
  assert.equal(control.DescribeMatches(), "2 matches");
  assert.throws(() => Control({ DefaultQuery: "x", Matches: () => null }), /array of item Ids/);
});

test("the status counts what can be found, and says when nothing matches", () => {
  const control = Control();
  const Describe = (query) => {
    control.ChangeQuery(query);

    return control.DescribeMatches();
  };

  assert.equal(Describe("boots"), "3 matches");
  assert.equal(Describe("drake"), "1 match");
  assert.equal(Describe("absent"), "No matches.");
});

test("auto uses a row for up to 8 items without groups", () => {
  const Flat = (length) => Array.from({ length }, (_, index) => ({ Id: index, Label: `Item ${index}` }));
  assert.equal(Control({ Items: Flat(8) }).NarrowForm, "row");
  assert.equal(Control({ Items: Flat(9) }).NarrowForm, "panel");
  assert.equal(Control({ Items: [items[1]] }).NarrowForm, "panel");
  assert.equal(Control({ Items: Flat(9), Narrow: "row" }).NarrowForm, "row");
  assert.equal(Control({ Items: Flat(1), Narrow: "panel" }).NarrowForm, "panel");
});

test("a window keeps the rows in range, the focused row and the groups around them, and accounts for every other row", () => {
  const index = IndexItems([0, 1, 2].map((group) => ({ Id: `g${group}`, Label: `G${group}`, Items: Array.from({ length: 100 }, (_, item) => ({ Id: `${group}-${item}`, Label: `Item ${item}` })) })));
  const rows = ListRows(index, null, () => true);
  assert.equal(rows.length, 303);
  assert.deepEqual([rows[5].position, rows[5].size, rows[5].parent], [5, 100, 0]);

  const Count = (level) => level.rest + level.rows.reduce((total, entry) => total + entry.gap + 1 + (entry.level ? Count(entry.level) : 0), 0);
  const Ids = (level) => level.rows.flatMap((entry) => [entry.row.entry.id, ...(entry.level ? Ids(entry.level) : [])]);
  for (const [from, to, kept] of [
    [0, 10, -1],
    [150, 160, 3],
    [290, 400, 0],
    [98, 106, 302],
    [0, 303, 5],
  ]) {
    const level = WindowRows(rows, from, to, kept);
    const ids = Ids(level);
    assert.equal(Count(level), rows.length, "Every row is drawn or left room for");
    for (let place = from; place < Math.min(to, rows.length); place++) assert.ok(ids.includes(rows[place].entry.id));
    if (kept >= 0) assert.ok(ids.includes(rows[kept].entry.id));
    assert.ok(ids.length <= Math.min(to, rows.length) - from + 4);
  }
});

test("rows carry one Tab stop, the open item, group state and, only when some rows are left out, their position", () => {
  const Draw = (control, props = {}) => {
    const list = new BrowseListComponent({ Id: "x", Label: "Item bases", Rows: control._rows, Query: "", Open: Entry(control, control.GetValue()) ?? null, EmptyLabel: "No matches.", ...props });
    const nav = list.Render();
    const Items = (level) =>
      Views(level)
        .filter((view) => view.key !== undefined && view.key !== null)
        .flatMap((view) => [
          view,
          ...Views(view)
            .filter((child) => child.props.strings[0].startsWith("<ul"))
            .flatMap(Items),
        ]);

    return { nav, rows: Views(nav).flatMap(Items) };
  };

  const { nav, rows } = Draw(Control({ Value: "boots", DefaultExpanded: ["boots"] }));
  assert.equal(Attr(nav, "aria-label"), "Item bases");
  assert.deepEqual(
    rows.map((row) => [row.key, Attr(row, "tabindex"), Attr(row, "aria-current"), Attr(row, "aria-expanded")]),
    [
      ["boots", "0", "page", "true"],
      ["evasion", "-1", null, "false"],
      ["iron", "-1", null, null],
      ["helmets", "-1", null, "false"],
      ["belts", "-1", null, null],
    ],
  );
  assert.equal(Attr(rows[0], "href"), "/items/boots");
  assert.equal(Attr(rows[4], "aria-disabled"), "true");
  assert.equal(Attr(rows[0], "aria-setsize"), null);

  const many = Control({ Items: Array.from({ length: 201 }, (_, index) => ({ Id: index, Label: `Item ${index}` })), DefaultValue: 150 });
  const drawn = Draw(many);
  assert.ok(drawn.rows.length < 100);
  assert.ok(drawn.rows.some((row) => row.key === 150 && Attr(row, "tabindex") === "0" && Attr(row, "aria-current") === "true"));
  assert.deepEqual([Attr(drawn.rows[0], "aria-setsize"), Attr(drawn.rows[0], "aria-posinset")], ["201", String(drawn.rows[0].key + 1)]);
  assert.equal(Draw(many, { Wrap: true }).rows.length, 201);
});

test("Content is asked for again for a new value, query or parent update, and not when a group opens", () => {
  let asked = 0;
  const control = Control({ Content: () => CT.Html`<p>${++asked}</p>` });
  assert.equal(asked, 1);
  control.Toggle(Entry(control, "boots"));
  control.Render();
  assert.equal(asked, 1);
  control.Select(Entry(control, "iron"));
  control.Render();
  assert.equal(asked, 2);
  control.ChangeQuery("iron");
  control.Render();
  assert.equal(asked, 3);
  control.props = { ...control.props };
  control.Render();
  assert.equal(asked, 4);
});
