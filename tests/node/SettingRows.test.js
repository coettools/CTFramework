import assert from "node:assert/strict";
import test from "node:test";
import { CT } from "../../src/CTFramework.js";
import { BrowseLayoutComponent } from "../../src/components/BrowseLayout.js";
import { Component } from "../../src/components/Component.js";
import { SettingRows, SettingRowsComponent } from "../../src/components/SettingRows.js";
import { Stepper } from "../../src/components/Stepper.js";
import { SettingItems } from "../../src/utils/SettingItems.js";

const sections = [
  {
    Id: "appearance",
    Title: "Appearance",
    Description: "Display preferences",
    Items: [
      { Id: "size", Label: "Text size", Description: "Adjust reading size", Keywords: ["font", "zoom"], Control: CT.Html`<input aria-label="Text size" />` },
      { Id: "color", Label: "Color", Description: "Choose a palette", Control: CT.Html`<select aria-label="Color"></select>` },
    ],
  },
  {
    Id: "input",
    Title: "Input",
    Items: [{ Id: "size", Label: "Pointer size", Keywords: ["cursor"], Control: CT.Html`<input aria-label="Pointer size" />` }],
  },
];

const Control = (props = {}) => new SettingRowsComponent({ Sections: sections, ...props });

test("a matching label is shared only inside its row, leaving the input label intact", () => {
  const stepper = Stepper({ Label: "Text size", Value: 100 });
  const rows = Control();
  const Shared = (Label) => rows.RenderRow({ Label, Control: stepper }, "size", true).props.values.find((value) => value?.name === "data-shared-label").value;
  assert.equal(Shared("Text size"), "true");
  assert.equal(Shared("Reading preferences"), null);
  assert.equal(stepper.props.Label, "Text size");
});
const Attr = (view, name) => view.props.values.find((value) => value?.name === name)?.value;
const Panels = (control) => control.Render().props.values.find(Array.isArray);
const Rows = (panel) => panel.props.values.find(Array.isArray);
const VisibleRows = (control) =>
  Panels(control)
    .filter((panel) => !Attr(panel, "hidden"))
    .map((panel) => [
      panel.key,
      Rows(panel)
        .filter((row) => !Attr(row, "hidden"))
        .map((row) => row.key),
    ]);

test("SettingRows and SettingItems validate sections and rows, and name a duplicate Id", () => {
  assert.equal(SettingRows({ Key: 0, Sections: sections }).key, 0);
  assert.doesNotThrow(() => SettingRows({ Sections: [] }));
  for (const Sections of [
    {},
    [sections[0], sections[0]],
    [{ ...sections[0], Items: [sections[0].Items[0], sections[0].Items[0]] }],
    [{ Id: "empty", Title: "Empty", Items: null }],
    [{ ...sections[0], Items: [{ Id: "missing", Label: "Missing control" }] }],
    [{ ...sections[0], Items: [{ ...sections[0].Items[0], Keywords: [1] }] }],
  ]) {
    assert.throws(() => SettingRows({ Sections }), TypeError);
    assert.throws(() => SettingItems(Sections), TypeError);
  }

  assert.throws(() => SettingItems([sections[0], sections[0]]), /"appearance"/);
  for (const options of [{ Query: null }, { Value: false }, { EmptyLabel: " " }]) assert.throws(() => SettingRows(options), TypeError);
});

test("the section in Value is shown, or the first one, or the rows that match the search", () => {
  assert.deepEqual(VisibleRows(Control()), [["appearance", ["size", "color"]]]);
  assert.deepEqual(VisibleRows(Control({ Value: "input" })), [["input", ["size"]]]);
  assert.deepEqual(VisibleRows(Control({ Value: "gone" })), [["appearance", ["size", "color"]]]);
  for (const [Query, expected] of [
    [
      "  SIZE  ",
      [
        ["appearance", ["size"]],
        ["input", ["size"]],
      ],
    ],
    ["reading", [["appearance", ["size"]]]],
    ["size zoom", [["appearance", ["size"]]]],
    ["cursor", [["input", ["size"]]]],
    ["appearance", [["appearance", ["size", "color"]]]],
    ["zoom palette", [["appearance", ["size", "color"]]]],
    ["absent", []],
    ["  ", [["input", ["size"]]]],
  ]) {
    assert.deepEqual(VisibleRows(Control({ Value: "input", Query })), expected, Query);
  }
});

test("BrowseLayout's list and the rows find the same sections", () => {
  assert.deepEqual(
    SettingItems(sections).map(({ Id, Label }) => [Id, Label]),
    [
      ["appearance", "Appearance"],
      ["input", "Input"],
    ],
  );
  for (const Query of ["size", "font", "zoom palette", "input", "pointer cursor", "absent", "reading color", "size absent"]) {
    const browse = new BrowseLayoutComponent({ Label: "Settings", Items: SettingItems(sections), Query, Content: () => null });
    browse.Render();
    const rows = VisibleRows(Control({ Query }));
    assert.deepEqual(
      browse._rows.map((row) => row.entry.id),
      rows.map(([id]) => id),
      Query,
    );
    assert.ok(rows.every(([, ids]) => ids.length > 0));
  }
});

test("searching, changing section and reordering keep keyed controls and generated label IDs", () => {
  class Child extends Component {}
  const child = CT.View({ Component: Child, Key: "setting-control" });
  const records = [{ ...sections[0], Items: [{ ...sections[0].Items[0], Control: child }, sections[0].Items[1]] }, sections[1]];
  const control = Control({ Sections: records });
  const before = Panels(control);
  const id = Attr(before[0], "aria-labelledby");
  const label = Attr(Rows(before[0])[0], "id");
  const slot = Rows(before[0])[0].props.values.indexOf(child);
  assert.ok(slot >= 0);

  for (const props of [{ Query: "absent" }, { Query: "size" }, { Query: "", Value: "input" }, { Value: "appearance" }]) {
    control.props = { Sections: records, ...props };
    const after = Panels(control);
    assert.equal(after[0].props.strings, before[0].props.strings);
    assert.deepEqual(
      after.map((panel) => panel.key),
      ["appearance", "input"],
    );
    assert.equal(Attr(after[0], "aria-labelledby"), id);
    assert.equal(Attr(Rows(after[0])[0], "id"), label);
    assert.equal(Rows(after[0])[0].props.values[slot], child);
  }

  control.props = { Sections: [records[1], { ...records[0], Items: [...records[0].Items].reverse() }] };
  const reordered = Panels(control);
  assert.equal(Attr(reordered[1], "aria-labelledby"), id);
  assert.equal(Attr(Rows(reordered[1])[1], "id"), label);
  assert.notEqual(Attr(Rows(reordered[0])[0], "id"), label);
});
