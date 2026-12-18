import assert from "node:assert/strict";
import test from "node:test";
import { DataTableComponent } from "../../src/components/DataTable.js";
import { DataTableLayout } from "../../src/components/DataTableLayout.js";
import { SortRows } from "../../src/utils/DataTableRows.js";
import { DataTableWindow, FitColumns } from "../../src/utils/DataTableWindow.js";

const data = [
  { Id: 0, Name: "Tier 10", Level: 2 },
  { Id: "0", Name: "Tier 2", Level: 10 },
  { Id: 3, Name: "Boots", Level: 4 },
];

const columns = [
  { Key: "Name", RowHeader: true },
  { Key: "Level", Align: "end", FirstDirection: "descending", Priority: 2 },
];

const Table = (props = {}) => new DataTableComponent({ Columns: columns, Data: data, Sortable: true, ...props });
const Children = (view) => (view.props.values ?? view.children).flat(Infinity).filter((child) => child?.tag);
const Attribute = (view, name) => view.props.values.find((marker) => marker?.name === name)?.value;
const Event = (view, name) => view.props.values.find((marker) => marker?.eventType === name)?.handler;
const Records = (view) => Children(view).filter((child) => child.tag === "tr");
const Keys = (control) => Records(control.Render()).map((row) => row.key);
const Search = (table, value) => table.HandleSearch({ target: { value } });

test("static pages keep all scrolling records and all folding columns without observers", (context) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document");
  context.after(() => {
    if (previous) Object.defineProperty(globalThis, "document", previous);
    else delete globalThis.document;
  });
  globalThis.document = { documentElement: {} };
  const records = Array.from({ length: 231 }, (_, Id) => ({ Id, Name: String(Id), Level: Id }));
  for (const options of [{ Narrow: "fold" }, { Rows: "scroll" }, { Narrow: "fold", Rows: "scroll" }]) {
    const table = Table({ ...options, Label: "Downloads", Data: records, PageSize: 15 });
    const view = table.Render();
    assert.equal(Records(view).length, options.Rows ? records.length : 15);
    assert.equal(Records(view)[0].children.length, 2);
    table.vnode = { dom: { isConnected: true } };
    table.ComponentOnMount();
    table.ComponentOnUnmount();
  }
});

test("disposing an incomplete table mount preserves the original error", () => {
  const layout = new DataTableLayout();
  const failure = new Error("Missing table");
  const box = {
    querySelector: () => {
      throw failure;
    },
  };
  assert.throws(
    () => {
      try {
        layout.Mount({ isConnected: true, querySelector: () => box });
      } finally {
        layout.Dispose();
      }
    },
    (error) => error === failure,
  );
});

test("DataTable preserves the unconfigured page template, binding slots and stable cell keys", () => {
  const table = new DataTableComponent({ Data: data, Columns: [{ Key: "Name" }, { Key: "Level" }], PageSize: 2 });
  const view = table.Render();
  const [placeholder, value, input, count, headers, records, previous, previousClick, page, pages, next, nextClick] = view.props.values;

  assert.equal(
    view.props.strings.join("$"),
    `
      <section class="ct-data-table">
        <div class="ct-data-table-toolbar">
          <label class="ct-data-table-search">
            <span>Search</span>
            <input type="search" $ $ $ />
          </label>
          <span class="ct-status">$ records</span>
        </div>
        <div class="ct-data-table-scroll">
          <table>
            <thead>
              <tr>
                $
              </tr>
            </thead>
            <tbody>
              $
            </tbody>
          </table>
        </div>
        <footer class="ct-data-table-pagination">
          <button type="button" class="ct-button-secondary" $ $>Previous</button>
          <span>Page $ of $</span>
          <button type="button" class="ct-button-secondary" $ $>Next</button>
        </footer>
      </section>
    `,
  );
  assert.deepEqual([placeholder.value, value.value, input.eventType, count, previous.value, previousClick.eventType, page, pages, next.value, nextClick.eventType], ["Search records", "", "input", 3, true, "click", 1, 2, false, "click"]);
  assert.deepEqual(
    headers.map((cell) => [cell.key, cell.props.strings.join("$")]),
    [
      ["Name", '<th scope="col">$</th>'],
      ["Level", '<th scope="col">$</th>'],
    ],
  );
  assert.deepEqual(
    records.map((row) => row.key),
    [0, "0"],
  );
  assert.equal(records[0].props.strings.join("$").trim(), "<tr>\n                      $\n                    </tr>");
  assert.deepEqual(
    Children(records[0]).map((cell) => [cell.key, cell.props.strings.join("$"), cell.props.values[0]]),
    [
      ["Name", "<td>$</td>", "Tier 10"],
      ["Level", "<td>$</td>", 2],
    ],
  );

  Search(table, "absent");
  const empty = table.Render().props.values[5];
  assert.equal(Attribute(empty, "colSpan"), 2);
  assert.equal(empty.props.values[1], "No matching records.");
});

test("numbers, natural text and dates sort both ways without moving ties or missing values ahead", () => {
  for (const [low, high] of [
    [2, 10],
    ["Tier 2", "Tier 10"],
    [new Date(0), new Date(1000)],
  ]) {
    const rows = [null, high, low, undefined, low, ""].map((Value, Id) => ({ Id, Value }));
    const ids = (direction) => SortRows(rows, { Key: "Value" }, direction).map((row) => row.Id);

    assert.deepEqual(ids("ascending"), [2, 4, 1, 0, 3, 5]);
    assert.deepEqual(ids("descending"), [1, 2, 4, 0, 3, 5]);
    assert.deepEqual(
      rows.map((row) => row.Id),
      [0, 1, 2, 3, 4, 5],
    );
  }

  for (const value of [NaN, new Date(NaN), {}, "10", false]) {
    assert.throws(() => SortRows([{ Cost: 10 }, { Cost: value }], { Key: "Cost" }, "descending"), /Cost.*SortValue/);
  }
});

test("column sorting overrides use Value and SortValue once per row and expose title controls and status", () => {
  const values = [];
  const level = {
    ...columns[1],
    Sortable: true,
    Value: (row) => ({ points: row.Level }),
    Render: (_, value) => String(value.points),
    SortValue: (row, value) => {
      values.push(row.Id);

      return value.points;
    },
  };
  const table = Table({ Sortable: false, Columns: [{ ...columns[0], HideTitle: true }, level] });
  const headers = Children(table.Render()).filter((item) => item.key === "Name" || item.key === "Level");
  assert.match(JSON.stringify(headers[0]), /ct-data-table-hidden/);
  assert.doesNotMatch(JSON.stringify(headers[0]), /ct-data-table-sort/);
  Event(Children(headers[1])[0], "click")();

  const view = table.Render();
  assert.deepEqual(values, [0, "0", 3]);
  assert.deepEqual(
    Records(view).map((row) => row.key),
    ["0", 3, 0],
  );
  assert.match(JSON.stringify(view), /Sorted by/);
  assert.equal(
    Attribute(
      Children(view).find((item) => item.key === "Level"),
      "aria-sort",
    ),
    "descending",
  );
  assert.equal(Records(view)[0].children[0].props.scope, "row");
  assert.equal(Records(view)[0].children[1].props["data-align"], "end");

  table.SortBy(level);
  assert.deepEqual(Keys(table), [0, 3, "0"]);
  table.SortBy(level);
  assert.deepEqual(Keys(table), ["0", 3, 0]);
});

test("defaults initialize once and selection survives sorting, paging and hidden search", () => {
  const seen = [];
  const table = Table({
    PageSize: 1,
    DefaultPage: 2,
    DefaultQuery: "tier",
    DefaultSelected: [3],
    DefaultSort: { Key: "Level", Direction: "ascending" },
    ShowSearch: false,
    MaxSelected: 2,
    OnSelectedChange: (keys) => seen.push(keys),
    OnSortChange: (sort) => seen.push(sort),
    OnPageChange: (page) => seen.push(page),
    OnQueryChange: (query) => seen.push(query),
  });

  const view = table.Render();
  assert.doesNotMatch(JSON.stringify(view), /ct-data-table-toolbar/);
  const box = Records(view)[0].children[0];
  assert.equal(Attribute(box, "aria-label"), "Select Tier 2");
  Event(box, "change")();

  table.SortBy(columns[1]);
  assert.equal(table.Page, 1);
  assert.deepEqual(Keys(table), ["0"]);
  table.SetPage(2);
  const limited = table.Render();
  assert.equal(Attribute(Records(limited)[0].children[0], "disabled"), true);
  assert.match(JSON.stringify(limited), /Deselect a row/);
  table.ToggleSelection(0);
  Search(table, "boots");
  const checked = Records(table.Render())[0].children[0];
  assert.equal(Attribute(checked, "disabled"), false);
  assert.equal(Attribute(checked, "checked"), true);
  Event(checked, "change")();

  assert.deepEqual(table.Selected, ["0"]);
  assert.deepEqual(seen, [[3, "0"], 1, { Key: "Level", Direction: "descending" }, 2, 1, "boots", ["0"]]);
});

test("controlled query, page, sort and selection only propose changes until the parent sends new props", () => {
  const seen = {};
  const table = Table({
    Page: 2,
    PageSize: 1,
    Query: "tier",
    Sort: null,
    Selected: [0],
    RowLabel: (row) => `Level ${row.Level}`,
    OnPageChange: (page) => (seen.Page = page),
    OnQueryChange: (query) => (seen.Query = query),
    OnSortChange: (sort) => (seen.Sort = sort),
    OnSelectedChange: (keys) => (seen.Selected = keys),
  });
  const box = Records(table.Render())[0].children[0];
  assert.equal(Attribute(box, "aria-label"), "Select Level 10");
  const target = { checked: true };
  Event(box, "change")({ target });
  assert.equal(target.checked, false);
  table.SetPage(1);
  table.SortBy(columns[0]);
  Search(table, "boots");

  assert.deepEqual(seen, { Selected: [0, "0"], Page: 1, Query: "boots", Sort: { Key: "Name", Direction: "ascending" } });
  assert.deepEqual(Keys(table), ["0"]);
  assert.deepEqual(table.Selected, [0]);
  table.props = { ...table.props, ...seen };
  assert.deepEqual(Keys(table), [3]);
  assert.deepEqual(table.Selected, [0, "0"]);
});

test("configuration errors are explicit and duplicate keys are checked outside the visible records", () => {
  for (const [props, pattern] of [
    [{ Rows: "scroll" }, /Label/],
    [{ Rows: "all" }, /Rows/],
    [{ Pager: "never" }, /Pager/],
    [{ OnRowActivate: true }, /OnRowActivate/],
    [{ CurrentRow: NaN }, /CurrentRow/],
    [{ Unsort: "yes" }, /Unsort/],
    [{ Columns: [{ Key: "Name", MinWidth: "2rem; color:red" }] }, /MinWidth/],
    [{ Columns: [{ Key: "Name", MinWidth: 0 }] }, /MinWidth/],
    [{ Narrow: "hide" }, /Narrow/],
    [{ Columns: [columns[0], { Key: "Other", RowHeader: true }] }, /RowHeader/],
    [{ Columns: [{ Key: "Cost", Width: "1px; color:red" }] }, /Width/],
    [{ MaxSelected: 0 }, /MaxSelected/],
    [{ Sort: { Key: "Missing", Direction: "ascending" } }, /Sort/],
    [{ Columns: [columns[0], columns[0]] }, /column Key.*Duplicate/],
    [{ Query: "missing", Data: [...data, data[0]] }, /RowKey.*Duplicate/],
  ]) {
    assert.throws(() => Table(props).Render(), pattern);
  }
});

test("row activation accepts clicks and focused Enter without taking over nested controls", () => {
  const seen = [];
  const table = Table({ OnRowActivate: (row) => seen.push(row), Selected: [] });
  const { tabIndex, onClick, onKeyDown } = Records(table.Render())[1].props;
  const currentTarget = { closest: () => currentTarget };
  const cell = { closest: () => currentTarget };
  const key = { currentTarget, target: currentTarget, key: "Enter", preventDefault: () => seen.push("prevented") };
  assert.equal(tabIndex, 0);
  onClick({ currentTarget, target: cell });
  onKeyDown(key);
  onKeyDown({ ...key, key: " " });
  onKeyDown({ ...key, repeat: true });
  onClick({ currentTarget, target: cell, defaultPrevented: true });

  for (const tag of ["button", "a", "input", "label"]) {
    const control = { closest: (selector) => (selector.split(", ").includes(tag) ? control : currentTarget) };
    onClick({ currentTarget, target: control });
    onKeyDown({ ...key, target: control });
  }

  assert.deepEqual(seen, [data[1], "prevented", data[1]]);
  assert.deepEqual(table.Selected, []);
  assert.equal(Records(Table({ CurrentRow: 0 }).Render())[0].props.tabIndex, undefined);
});

test("CurrentRow patches just the keyed records between replay ticks and follows controlled pages", () => {
  const writes = [];
  const table = Table({ Page: 1, PageSize: 2, CurrentRow: 0, OnRowActivate: () => assert.fail("stale handler") });
  const rows = Records(table.Render());
  assert.deepEqual(
    rows.map((row) => row.props["aria-current"]),
    ["true", undefined],
  );
  for (const row of rows) {
    row.dom = {
      setAttribute: (name, value) => writes.push([row.key, name, value]),
      removeAttribute: (name) => writes.push([row.key, name]),
    };
  }

  table._root = { ownerDocument: { activeElement: null } };
  const move = (CurrentRow) => {
    const next = { ...table.props, CurrentRow, OnRowActivate: (row) => writes.push(row.Id) };
    assert.equal(table.ShouldComponentUpdate(next, table.state), false);
    table.props = next;
  };

  move("0");
  move("0");
  assert.deepEqual(
    rows.map((row) => row.props["aria-current"]),
    [undefined, "true"],
  );
  rows[0].props.onClick({ target: { closest: () => null } });
  move(3);
  assert.deepEqual(writes, [[0, "aria-current"], ["0", "aria-current", "true"], 0, ["0", "aria-current"]]);
  assert.equal(table.Page, 1);
  assert.ok(rows.every((row) => !row.props["aria-current"]));

  const next = { ...table.props, Page: 2 };
  assert.equal(table.ShouldComponentUpdate(next, table.state), true);
  table.props = next;
  const [last] = Records(table.Render());
  assert.equal(last.key, 3);
  assert.equal(last.props["aria-current"], "true");
  table.props = { ...next, CurrentRow: null };
  assert.equal(Records(table.Render())[0].props["aria-current"], undefined);
});

test("Pager defaults to always and auto follows the filtered page count, including empty results", () => {
  const pager = (table) => JSON.stringify(table.Render()).includes("ct-data-table-pagination");
  assert.ok(pager(Table()));
  assert.ok(pager(Table({ Pager: "always" })));
  assert.equal(pager(Table({ Rows: "scroll", Label: "Items", Pager: "always" })), false);
  const table = new DataTableComponent({ Data: data, Columns: [{ Key: "Name" }], PageSize: 2, Pager: "auto" });
  assert.ok(pager(table));
  Search(table, "tier");
  assert.equal(pager(table), false);
  Search(table, "absent");
  assert.equal(pager(table), false);
  Search(table, "");
  assert.ok(pager(table));
});

test("third header activation restores input order only with Unsort, in either initial direction", () => {
  for (const column of columns) {
    for (const Unsort of [false, true]) {
      const seen = [];
      const table = Table({ Unsort, OnSortChange: (sort) => seen.push(sort) });
      const click = () => {
        const header = Children(table.Render()).find((item) => item.key === column.Key);
        Event(Children(header)[0], "click")();
      };

      click();
      const first = Keys(table);
      click();
      assert.deepEqual(Keys(table), [...first].reverse());
      click();
      assert.deepEqual(Keys(table), Unsort ? [0, "0", 3] : first);
      assert.deepEqual(seen[2], Unsort ? null : seen[0]);
      if (Unsort) assert.doesNotMatch(JSON.stringify(table.Render()), /Sorted by/);
    }
  }
});

test("folded sort requests page one then null and waits for the controlled sort to clear", () => {
  const seen = [];
  const table = Table({
    Narrow: "fold",
    Unsort: true,
    Page: 2,
    PageSize: 2,
    Sort: { Key: "Level", Direction: "ascending" },
    OnPageChange: (page) => seen.push(page),
    OnSortChange: (sort) => seen.push(sort),
  });
  table.Render();
  table._layout.folded.add("Level");
  const order = Children(table.Render()).find((item) => item.props.strings?.[0].includes("ct-data-table-order"));
  const button = Children(order).find((child) => child.props.strings[0].startsWith("<button"));
  assert.match(JSON.stringify(button), /Clear sort/);
  Event(button, "click")();
  assert.deepEqual(seen, [1, null]);
  assert.deepEqual(Keys(table), ["0"]);
  table.props = { ...table.props, Page: 1, Sort: null };
  assert.deepEqual(Keys(table), [0, "0"]);
});

test("a 2,000-record scroll window keeps just the visible range, spacers and a distant focused record", () => {
  const rows = Array.from({ length: 2000 }, (_, Id) => ({ Id, Name: `Entry ${Id}`, Level: Id }));
  let calls = 0;
  const table = Table({
    Rows: "scroll",
    Label: "Items",
    Columns: [
      columns[0],
      {
        ...columns[1],
        SortValue: (_, value) => {
          calls++;

          return value;
        },
      },
    ],
    DefaultSort: { Key: "Level", Direction: "ascending" },
    Data: rows,
  });

  const view = table.Render();
  assert.equal(Attribute(view, "aria-rowcount"), 2001);
  assert.equal(Records(view)[0].props["aria-rowindex"], 2);
  assert.ok(Records(view).length < 50);
  assert.doesNotMatch(JSON.stringify(view), /ct-data-table-pagination/);
  assert.equal(calls, 2000);

  const focus = { closest: () => ({ dataset: { row: "2" } }) };
  table._root = { ownerDocument: { activeElement: focus }, contains: () => true };
  const layout = table._layout;
  layout.range = layout.metrics.Range(79600, 400, layout.range);
  layout._update();
  const end = table.Render();
  const records = Records(end);
  assert.equal(records[0].key, 2);
  assert.equal(records.at(-1).props["aria-rowindex"], 2001);
  assert.ok(records.length <= 18);
  assert.equal(Children(end).filter((item) => item.props.strings?.[0].includes("ct-data-table-spacer")).length, 3);
  assert.equal(calls, 2000);

  table._root = null;
  table.SortBy(columns[1]);
  assert.equal(Records(table.Render())[0].key, 1999);
  table.props = { ...table.props, Data: rows.slice(0, 200) };
  assert.equal(Records(table.Render()).length, 200);
});

test("fold priority accounts for the disclosure control, fixed widths and room to expand again", () => {
  const definitions = [{ Key: "Name" }, { Key: "Price", Priority: 3 }, { Key: "Cost", Priority: 2, Width: 80 }];
  const fit = (width) => FitColumns(definitions, [200, 100, 80], width, 40, true);

  assert.deepEqual([...fit(320).folded], ["Price"]);
  assert.deepEqual([...fit(300).folded], ["Price", "Cost"]);
  assert.deepEqual(fit(420).widths, [220, 120, 80]);
  assert.deepEqual(fit(380).widths, [200, 100, 80]);
});

test("folding at 390px budgets MinWidth instead of the longest text and allows the column to grow", () => {
  const definitions = [
    { Key: "Level", Width: 90 },
    { Key: "Name", MinWidth: "10rem" },
    { Key: "Extra", Width: 180, Priority: 2 },
  ];
  const table = Table({ Narrow: "fold", Columns: definitions });
  const view = table.Render();
  const ruler = Children(view).find((item) => item.props.strings?.[0].includes("ct-data-table-measure"));
  assert.equal(Attribute(Children(ruler)[1], "style").width, "10rem");
  assert.equal(Records(view)[0].children[1].props["data-wrap"], "");
  const layout = table._layout;
  const measure = (width) => ({ style: {}, getBoundingClientRect: () => ({ width }) });
  const children = [48, 90, 160, 180].map(measure);
  const headers = [90, 480, 180].map(measure);
  const attributes = new Set();
  layout._root = { querySelector: () => ({ children, firstElementChild: children[0] }) };
  layout._table = { style: {} };
  layout._head = { firstElementChild: { children: headers } };
  layout._box = {
    removeAttribute: (name) => attributes.delete(name),
    setAttribute: (name) => attributes.add(name),
    toggleAttribute: (name, value) => (value ? attributes.add(name) : attributes.delete(name)),
  };

  assert.equal(layout.SizeColumns(390), false);
  assert.deepEqual([...layout.folded], ["Extra"]);
  assert.equal(layout.SizeColumns(390), true);
  assert.equal(layout._table.style.width, "390px");
  assert.deepEqual(
    headers.map((header) => header.style.width),
    ["90px", "252px", "48px"],
  );
  assert.equal(attributes.has("data-overflow"), false);
  assert.equal(layout.SizeColumns(430), false);
  assert.equal(layout.SizeColumns(430), true);
  assert.deepEqual(
    headers.map((header) => header.style.width),
    ["90px", "160px", "180px"],
  );

  table.props = { ...table.props, Columns: [definitions[0], { Key: "Name", MinWidth: 130 }, definitions[2]] };
  table.Render();
  assert.equal(layout._natural, null);
});

test("a wrapped text cell after the first scrolling row increases the uniform height and keeps the visible record anchored", () => {
  const table = Table({ Rows: "scroll", Label: "Items", Columns: [{ Key: "Name", MinWidth: 150 }], Data: Array.from({ length: 201 }, (_, Id) => ({ Id })) });
  table.Render();
  const layout = table._layout;
  const cell = { ownerDocument: { defaultView: { getComputedStyle: () => ({ paddingTop: "8px", paddingBottom: "8px", borderBottomWidth: "1px" }) } } };
  layout._root = { style: { setProperty() {} } };
  layout._first = { querySelector: () => cell, getBoundingClientRect: () => ({ height: 40 }) };
  layout._observed = new Set([layout._first]);
  layout._viewport = true;
  layout._port = { scrollTop: 400 };
  layout._height = 40;
  layout._body = { getBoundingClientRect: () => ({ top: -400 }), querySelectorAll: () => [layout._first, { getBoundingClientRect: () => ({ height: 64 }) }] };
  layout.MeasureRows();
  assert.equal(layout.metrics.height, 64);
  assert.equal(layout._port.scrollTop, 640);
});

test("folded fields render details by key and remain sortable in either direction", () => {
  const table = Table({ Narrow: "fold", Rows: "scroll", Label: "Items" });
  table.Render();
  table._layout.folded.add("Level");
  const view = table.Render();
  const order = Children(view).find((item) => item.props.strings?.[0].includes("ct-data-table-order"));
  Event(order, "change")({ target: { value: "1" } });
  assert.deepEqual(Keys(table), ["0", 3, 0]);

  const toggle = Records(table.Render())[0].children.at(-1);
  assert.equal(Attribute(toggle, "aria-expanded"), "false");
  Event(toggle, "click")();
  const expanded = table.Render();
  assert.match(JSON.stringify(expanded), /ct-data-table-detail/);
  assert.equal(Attribute(Records(expanded)[0].children.at(-1), "aria-expanded"), "true");
  table.SortBy(columns[1]);
  const reversed = Records(table.Render());
  assert.equal(Attribute(reversed.at(-1).children.at(-1), "aria-expanded"), "true");
  Event(reversed.at(-1).children.at(-1), "click")();
  assert.doesNotMatch(JSON.stringify(table.Render()), /ct-data-table-detail/);
});

test("measured details contribute only their own height to scroll offsets and accessible row numbers", () => {
  const metrics = new DataTableWindow(2000, 38.5, [
    { index: 2, height: 92 },
    { index: 1000, height: 146 },
  ]);
  assert.equal(metrics.Offset(3), 3 * 38.5 + 92);
  assert.equal(metrics.IndexAt(metrics.Offset(3) - 1), 2);
  assert.equal(metrics.IndexAt(metrics.Offset(3)), 3);
  assert.equal(metrics.DetailsBefore(1000), 1);
  assert.equal(metrics.Offset(2000), 2000 * 38.5 + 238);
  assert.deepEqual(metrics.Intervals({ start: 0, end: 18 }, 1999), [
    { start: 0, end: 18 },
    { start: 1999, end: 2000 },
  ]);
});

test("row measurement uses data padding after a checkbox and anchors a resized detail above the viewport", () => {
  const styles = new Map();
  const layout = new DataTableLayout();
  layout.Prepare({ rows: data, columns, expanded: new Map([[0, true]]), keyOf: (row) => row.Id, virtual: true });
  layout.folded.add("Level");
  layout.SetMetrics();
  const cell = { ownerDocument: { defaultView: { getComputedStyle: () => ({ paddingTop: "8px", paddingBottom: "8px", borderBottomWidth: "1px" }) } } };
  const detail = { dataset: { detail: "0" }, getBoundingClientRect: () => ({ height: 58 }) };
  layout._root = { style: { setProperty: (name, value) => styles.set(name, value) } };
  layout._first = {
    cells: [{}, cell],
    querySelector: (selector) => (selector.includes(":not(.ct-data-table-action)") ? cell : null),
    getBoundingClientRect: () => ({ height: 44 }),
  };
  layout._observed = new Set([layout._first, detail]);
  layout._body = { getBoundingClientRect: () => ({ top: -90 }) };
  layout._viewport = true;
  layout._port = { scrollTop: 90 };

  layout.MeasureRows();
  assert.equal(styles.get("--_ct-table-content"), "27px");
  assert.equal(layout.metrics.Offset(2), 146);
  assert.equal(layout._port.scrollTop, 148);
});
