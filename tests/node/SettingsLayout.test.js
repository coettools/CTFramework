import assert from "node:assert/strict";
import test from "node:test";
import { CT } from "../../src/CTFramework.js";
import { Component } from "../../src/components/Component.js";
import { DialogComponent } from "../../src/components/Dialog.js";
import { SettingsLayout, SettingsLayoutComponent } from "../../src/components/SettingsLayout.js";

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

const Control = (props = {}) => new SettingsLayoutComponent({ Sections: sections, ...props });
const Attr = (view, name) => view.props.values.find((value) => value?.name === name)?.value;
const Lists = (view) => view.props.values.filter(Array.isArray);
const Panels = (control) => Lists(control.Render())[1];
const Rows = (panel) => Lists(panel)[0];
const Event = (view, type) => view.props.values.find((value) => value?.__ctTemplateMarker === "event" && value.eventType === type)?.handler;
const VisibleRows = (control) =>
  Panels(control)
    .filter((panel) => !Attr(panel, "hidden"))
    .map((panel) => [
      panel.key,
      Rows(panel)
        .filter((row) => !Attr(row, "hidden"))
        .map((row) => row.key),
    ]);

test("SettingsLayout factory keeps Key and validates the IDs needed for stable sections and rows", () => {
  const node = SettingsLayout({ Key: 0, Sections: sections });
  assert.equal(node.tag, SettingsLayoutComponent);
  assert.equal(node.key, 0);
  assert.doesNotThrow(() => SettingsLayout({ Sections: [] }));
  assert.doesNotThrow(() =>
    SettingsLayout({
      Sections: [
        { ...sections[0], Id: 0 },
        { ...sections[1], Id: "0" },
      ],
    }),
  );
  for (const options of [
    { Sections: {} },
    { Sections: [sections[0], sections[0]] },
    { Sections: [{ ...sections[0], Items: [sections[0].Items[0], sections[0].Items[0]] }] },
    { Sections: [{ Id: "empty", Title: "Empty", Items: null }] },
    { Sections: [{ ...sections[0], Items: [{ Id: "missing", Label: "Missing control" }] }] },
    { Sections: [{ ...sections[0], Items: [{ ...sections[0].Items[0], Keywords: [1] }] }] },
    { Query: null },
    { DefaultQuery: 1 },
    { Value: false },
    { DefaultValue: NaN },
    { SearchLabel: " " },
    { OnChange: true },
    { OnQueryChange: true },
  ])
    assert.throws(() => SettingsLayout(options), TypeError);
});

test("search matches labels, descriptions and keywords across sections without changing selection", () => {
  const control = Control({ DefaultValue: "input" });
  for (const [query, expected] of [
    [
      "  SIZE  ",
      [
        ["appearance", ["size"]],
        ["input", ["size"]],
      ],
    ],
    ["reading", [["appearance", ["size"]]]],
    ["ZOOM", [["appearance", ["size"]]]],
    ["cursor", [["input", ["size"]]]],
    ["absent", []],
    ["  ", [["input", ["size"]]]],
  ]) {
    control.ChangeQuery(query);
    assert.deepEqual(VisibleRows(control), expected);
    assert.equal(control.GetValue(), "input");
    assert.equal(control.GetQuery(), query);
  }
});

test("uncontrolled defaults apply once and navigation clears query before notifying section change", () => {
  const calls = [];
  const control = Control({ DefaultQuery: "zoom", OnQueryChange: (query) => calls.push(["query", query]), OnChange: (id) => calls.push(["section", id]) });
  control.Select("input");
  assert.equal(control.GetValue(), "input");
  assert.equal(control.GetQuery(), "");
  assert.deepEqual(calls, [
    ["query", ""],
    ["section", "input"],
  ]);
  control.Select("input");
  control.Select("missing");
  assert.equal(calls.length, 2);

  control.ChangeQuery("pointer");
  control.Select("input");
  assert.deepEqual(calls.slice(2), [
    ["query", "pointer"],
    ["query", ""],
  ]);
  control.props = { ...control.props, DefaultValue: "appearance", DefaultQuery: "ignored" };
  assert.equal(control.GetValue(), "input");
  assert.equal(control.GetQuery(), "");
});

test("controlled section and query remain authoritative until the parent accepts callbacks", () => {
  const calls = [];
  const control = Control({ Value: "appearance", Query: "size", DefaultValue: "input", DefaultQuery: "ignored", OnChange: (value) => calls.push(["section", value]), OnQueryChange: (query) => calls.push(["query", query]) });
  control.ChangeQuery("font");
  assert.equal(control.GetQuery(), "size");
  control.Select("input");
  assert.equal(control.GetQuery(), "size");
  assert.equal(control.GetValue(), "appearance");
  assert.deepEqual(calls, [
    ["query", "font"],
    ["query", ""],
    ["section", "input"],
  ]);

  control.props = { ...control.props, Value: "input", Query: "" };
  assert.deepEqual(VisibleRows(control), [["input", ["size"]]]);
  control.props = { ...control.props, Sections: [sections[0]] };
  assert.equal(control.GetValue(), "appearance");
  control.props = { ...control.props, Sections: [] };
  assert.equal(control.GetValue(), null);
  assert.deepEqual(Panels(control), []);
});

test("section and query control are independent and parent callback updates are not overwritten", () => {
  const control = Control({ Value: "appearance" });
  control.ChangeQuery("size");
  control.Select("input");
  assert.equal(control.GetValue(), "appearance");
  assert.equal(control.GetQuery(), "");

  const queryOnly = Control({ Query: "size" });
  queryOnly.Select("input");
  assert.equal(queryOnly.GetValue(), "input");
  assert.equal(queryOnly.GetQuery(), "size");

  control.props = {
    ...control.props,
    Query: "size",
    OnQueryChange: (Query) => {
      control.props = { ...control.props, Query };
    },
    OnChange: (Value) => {
      control.props = { ...control.props, Value };
    },
  };
  control.Select("input");
  assert.equal(control.GetValue(), "input");
  assert.equal(control.GetQuery(), "");
});

test("filtering, section round trips and reordering preserve keyed controls and generated label IDs", () => {
  class Child extends Component {}
  const child = CT.View({ Component: Child, Key: "setting-control" });
  const records = [{ ...sections[0], Items: [{ ...sections[0].Items[0], Control: child }, sections[0].Items[1]] }, sections[1]];
  const control = Control({ Sections: records });
  const before = Panels(control);
  const id = Attr(before[0], "aria-labelledby");
  const label = Attr(Rows(before[0])[0], "id");
  const slot = Rows(before[0])[0].props.values.indexOf(child);
  assert.ok(slot >= 0);

  for (const query of ["absent", "size", ""]) {
    control.ChangeQuery(query);
    const after = Panels(control);
    assert.equal(after[0].props.strings, before[0].props.strings);
    assert.deepEqual(
      after.map((panel) => panel.key),
      ["appearance", "input"],
    );
    assert.deepEqual(
      Rows(after[0]).map((row) => row.key),
      ["size", "color"],
    );
    assert.equal(Attr(after[0], "aria-labelledby"), id);
    assert.equal(Attr(Rows(after[0])[0], "id"), label);
    assert.equal(Rows(after[0])[0].props.values[slot], child);
  }

  control.Select("input");
  control.Select("appearance");
  control.props = { ...control.props, Sections: [records[1], { ...records[0], Items: [...records[0].Items].reverse() }] };
  const reordered = Panels(control);
  assert.deepEqual(
    reordered.map((panel) => panel.key),
    ["input", "appearance"],
  );
  assert.equal(Attr(reordered[1], "aria-labelledby"), id);
  assert.equal(Attr(Rows(reordered[1])[1], "id"), label);
  assert.equal(Rows(reordered[1])[1].props.values[slot], child);
  assert.notEqual(Attr(Rows(reordered[0])[0], "id"), label);
});

test("native search and navigation retain their slots and expose current, live and empty states", () => {
  const control = Control();
  const view = control.Render();
  const markup = view.props.strings.join("");
  assert.match(markup, /class="ct-settings-layout"/);
  assert.match(markup, /class="ct-settings-grid"/);
  assert.match(markup, /<label class="ct-settings-search-label">/);
  assert.match(markup, /type="search"/);
  assert.match(markup, /aria-live="polite"/);
  assert.equal(Attr(Lists(view)[0][0], "aria-current"), "true");
  assert.equal(Attr(view, "hidden"), true);
  assert.equal(typeof Event(view, "input"), "function");
  Event(view, "input")({ target: { value: "missing" } });
  const searching = control.Render();
  assert.equal(searching.props.strings, view.props.strings);
  assert.equal(Attr(searching, "hidden"), false);
  assert.equal(Attr(Lists(searching)[0][0], "aria-current"), null);
  Event(Lists(searching)[0][1], "click")();
  assert.equal(control.GetQuery(), "");
  assert.equal(control.GetValue(), "input");
  assert.match(Lists(view)[0][0].props.strings.join(""), /button type="button"/);
});

test("focus repair retains search and surviving controls, redirects hidden/removed content, and respects moved focus", () => {
  const control = Control();
  const body = {};
  const focused = [];
  const search = { focus: () => focused.push("search") };
  const active = { hidden: false, removed: false, closest: () => active.hidden, focus: () => focused.push("active") };
  const doc = { body, activeElement: active };
  const root = { isConnected: true, ownerDocument: doc, contains: (element) => element === active && !active.removed, querySelector: () => search };
  control.vnode = { dom: root };
  control.Render();
  control.ComponentOnUpdate();
  assert.deepEqual(focused, []);

  control.Render();
  doc.activeElement = body;
  control.ComponentOnUpdate();
  assert.deepEqual(focused, ["active"]);

  for (const reason of ["hidden", "removed"]) {
    active.hidden = false;
    active.removed = false;
    doc.activeElement = active;
    control.Render();
    active[reason] = true;
    doc.activeElement = body;
    control.ComponentOnUpdate();
    assert.equal(focused.at(-1), "search");
  }

  assert.equal(focused.length, 3);

  active.removed = false;
  doc.activeElement = active;
  control.Render();
  active.hidden = true;
  doc.activeElement = {};
  control.ComponentOnUpdate();
  assert.equal(focused.length, 3);
});

test("Dialog Width caps the requested panel width and omission restores the stylesheet default", () => {
  const dialog = new DialogComponent({ Open: true, Width: "52rem" });
  const Panel = () => dialog.Render().props.values.find((value) => value?.tag === "ct-template");
  assert.deepEqual(Attr(Panel(), "style"), { width: "min(100%, 52rem)" });
  dialog.props = { Open: true, Width: "80vw" };
  assert.deepEqual(Attr(Panel(), "style"), { width: "min(100%, 80vw)" });
  dialog.props = { Open: true };
  assert.equal(Attr(Panel(), "style"), null);
});

test("Dialog disabled actions have native disabled state and reject activation, then reenable normally", () => {
  const calls = [];
  const action = { Label: "Apply", Disabled: true, OnClick: () => calls.push("apply") };
  const dialog = new DialogComponent({ Open: true, Actions: [action] });
  const Button = () => {
    const panel = dialog.Render().props.values.find((value) => value?.tag === "ct-template");
    const footer = panel.props.values.find((value) => value?.tag === "ct-template");

    return Lists(footer)[0][0];
  };

  const disabled = Button();
  assert.equal(Attr(disabled, "disabled"), true);
  Event(disabled, "click")();
  assert.deepEqual(calls, []);
  action.Disabled = false;
  const enabled = Button();
  assert.equal(Attr(enabled, "disabled"), false);
  Event(enabled, "click")();
  assert.deepEqual(calls, ["apply"]);
  action.Disabled = true;
  Event(enabled, "click")();
  assert.deepEqual(calls, ["apply"]);
});
