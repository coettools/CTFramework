import assert from "node:assert/strict";
import test from "node:test";
import { SuggestingTextArea, SuggestingTextAreaComponent } from "../../src/components/SuggestingTextArea.js";

const options = [
  { Value: 1, Label: "Despair", Description: "Skill" },
  { Value: 2, Label: "Desert", Description: "Place" },
];

const Attribute = (view, name) => view.props.values.find((part) => part?.name === name)?.value;
const Handler = (view, event) => view.props.values.find((part) => part?.eventType === event).handler;
const List = (view) => view.props.values.find((part) => part?.props?.strings.join("").includes('role="listbox"'));
const Rows = (view) => List(view).props.values.find(Array.isArray);

const CreateField = (props = {}) => {
  const queries = [];
  const calls = [];
  const control = new SuggestingTextAreaComponent({
    Label: "Guide",
    Find: (query) => {
      queries.push(query);

      return options;
    },
    OnInsert: (option) => calls.push(option),
    OnChange: (text) => calls.push(text),
    ...props,
  });

  const area = Object.assign(new EventTarget(), {
    value: Attribute(control.Render(), "value"),
    setSelectionRange(start, end) {
      this.selectionStart = start;
      this.selectionEnd = end;
    },
    setRangeText(text, start, end, mode) {
      assert.equal(mode, "end");
      this.value = this.value.slice(0, start) + text + this.value.slice(end);
      this.setSelectionRange(start + text.length, start + text.length);
    },
  });

  area.ownerDocument = { activeElement: area };
  control.vnode = { dom: { querySelector: () => area } };
  control.ForceUpdate = () => {};

  control.ComponentOnMount();

  const Type = (value, caret = value.length) => {
    area.value = value;
    area.setSelectionRange(caret, caret);
    control.HandleInput({ currentTarget: area });
  };

  const Press = (key, extra = {}) => !area.dispatchEvent(Object.assign(new Event("keydown", { cancelable: true }), { key, ...extra }));

  return { area, control, calls, queries, Type, Press };
};

test("keyed native field identifies its hint, list and active option only while showing suggestions", () => {
  const child = SuggestingTextArea({ Key: "part" });
  assert.equal(child.tag, SuggestingTextAreaComponent);
  assert.equal(child.key, "part");
  for (const props of [{ Label: " " }, { Find: null }, { Trigger: "" }]) assert.throws(() => CreateField(props), TypeError);

  const { control, Type, Press } = CreateField({ Id: "part-text", Hint: "Type @ and a name.", Rows: 6, Required: true });
  const initial = control.Render();
  assert.match(initial.props.strings.join(""), /<textarea\s+aria-autocomplete="list"/);
  assert.equal(Attribute(initial, "htmlFor"), "part-text");
  assert.equal(Attribute(initial, "required"), true);
  assert.equal(Attribute(initial, "rows"), 6);
  const hint = initial.props.values.find((part) => part?.props?.values.includes("Type @ and a name."));
  assert.equal(Attribute(initial, "aria-describedby"), Attribute(hint, "id"));
  assert.equal(Attribute(initial, "aria-controls"), null);

  Type("@de");
  const view = control.Render();
  const rows = Rows(view);
  assert.equal(Attribute(view, "aria-controls"), Attribute(List(view), "id"));
  assert.equal(Attribute(view, "aria-activedescendant"), Attribute(rows[0], "id"));
  assert.equal(Attribute(rows[0], "aria-selected"), "true");
  assert.ok(rows[0].props.values.includes("Despair"));
  assert.ok(rows[0].props.values.some((part) => part?.props?.values.includes("Skill")));
  assert.ok(view.props.values.includes("2 suggestions"));
  assert.ok(Press("ArrowUp"));
  assert.equal(Attribute(control.Render(), "aria-activedescendant"), Attribute(rows[1], "id"));
  assert.ok(Press("ArrowDown"));
  assert.equal(Attribute(control.Render(), "aria-activedescendant"), Attribute(rows[0], "id"));
  assert.ok(Press("Escape"));
  assert.equal(Attribute(control.Render(), "aria-activedescendant"), null);
  assert.equal(Press("Enter"), false);
});

test("Find receives only the last literal trigger's nonblank single-line query through the caret, up to 40 characters", () => {
  const { Type, queries } = CreateField({ Trigger: "*." });
  for (const text of ["@de", "*.", "*. ", "*.de\nname", "*." + "a".repeat(41)]) Type(text);
  Type("*.old *.New York after", "*.old *.New York".length);
  Type("*." + "🌲".repeat(40));
  assert.deepEqual(queries, ["New York", "🌲".repeat(40)]);
});

test("whole-field suggestions open at MinQuery with no active option and replace the entire draft after Down and Enter", () => {
  const { area, control, calls, queries, Type, Press } = CreateField({ Trigger: null, MinQuery: 2, Insert: (option) => `[${option.Label}]` });
  Type("  d ");
  assert.equal(List(control.Render()), undefined);

  Type("  de ", 3);
  const view = control.Render();
  const rows = Rows(view);
  assert.deepEqual(queries, ["de"]);
  assert.equal(Attribute(view, "aria-controls"), Attribute(List(view), "id"));
  assert.equal(Attribute(view, "aria-activedescendant"), null);
  assert.ok(rows.every((row) => Attribute(row, "aria-selected") === "false"));
  assert.ok(view.props.values.includes("2 suggestions"));

  assert.ok(Press("ArrowDown"));
  assert.equal(Attribute(control.Render(), "aria-activedescendant"), Attribute(rows[0], "id"));
  assert.ok(Press("Enter"));
  assert.deepEqual(calls, ["  d ", "  de ", options[0], "[Despair]"]);
  assert.equal(area.value, "[Despair]");
  assert.equal(area.selectionStart, area.value.length);
  assert.equal(area.selectionEnd, area.value.length);
  assert.equal(List(control.Render()), undefined);
});

test("whole-field edits leave the author's words alone and Escape dismisses until the text changes", () => {
  const { area, control, calls, queries, Type, Press } = CreateField({ Trigger: null });
  Type(" ");
  Type("d");
  assert.deepEqual(queries, ["d"]);
  assert.ok(Press("ArrowDown"));

  const draft = "any ring with cold resistance";
  Type(draft);
  assert.equal(Press("Enter"), false);
  assert.equal(Press("Tab"), false);
  assert.ok(Press("Escape"));
  Type(draft, 4);
  area.dispatchEvent(new Event("selectionchange"));
  control.props = { ...control.props, Value: draft };
  assert.equal(List(control.Render()), undefined);
  assert.equal(Press("ArrowDown"), false);
  assert.deepEqual(queries, ["d", draft]);
  assert.deepEqual(calls, [" ", "d", draft]);
  assert.equal(area.value, draft);

  const revised = draft + "\nand extra life";
  Type(revised);
  assert.equal(queries.at(-1), revised);
  assert.equal(Press("Tab"), false);
  assert.ok(Press("ArrowUp"));
  assert.ok(Press("Tab"));
  assert.equal(area.value, options[1].Label);
});

test("MinQuery counts characters for either trigger mode and changes invalidate open suggestions", () => {
  for (const MinQuery of [0, 1.5, "2"]) assert.throws(() => CreateField({ MinQuery }), RangeError);

  for (const Trigger of [null, "@"]) {
    const { control, queries, Type, Press } = CreateField({ Trigger, MinQuery: 2 });
    Type((Trigger ?? "") + "🌲");
    Type((Trigger ?? "") + "🌲a");
    assert.deepEqual(queries, ["🌲a"]);

    control.props = { ...control.props, MinQuery: 3 };
    assert.equal(List(control.Render()), undefined);
    assert.equal(Press("Enter"), false);
  }
});

test("Tab replaces only the query, suppresses the editing command's input echo and reports the original option before the change", () => {
  const { area, control, calls, Type, Press } = CreateField({ Insert: (option) => `[${option.Label}]` });
  Type("Cast @de now", 8);
  area.ownerDocument.execCommand = (name, show, text) => {
    calls.push([name, show, text, area.selectionStart, area.selectionEnd]);
    area.setRangeText(text, area.selectionStart, area.selectionEnd, "end");
    control.HandleInput({ currentTarget: area });

    return true;
  };

  assert.ok(Press("ArrowDown"));
  assert.ok(Press("Tab"));
  assert.deepEqual(calls, ["Cast @de now", ["insertText", false, "[Desert]", 5, 8], options[1], "Cast [Desert] now"]);
  assert.equal(area.selectionStart, 13);
  assert.equal(area.selectionEnd, 13);
  assert.equal(Press("Tab"), false);
  assert.equal(List(control.Render()), undefined);
});

test("pointer selection retains focus, uses the label with range replacement and ignores a stale click", () => {
  const { area, control, calls, Type } = CreateField();
  Type("@de!");
  const row = Rows(control.Render())[0];
  const down = new Event("pointerdown", { cancelable: true });
  Handler(row, "pointerdown")(Object.assign(down, { button: 0 }));
  assert.equal(down.defaultPrevented, true);
  Handler(row, "click")();
  Handler(row, "click")();
  assert.deepEqual(calls, ["@de!", options[0], "Despair"]);
  assert.equal(area.selectionEnd, 7);
  assert.equal(area.ownerDocument.activeElement, area);
});

test("tidied echoes preserve the draft through redraws and insertion until a distinct external value arrives", () => {
  const { control, Type, Press } = CreateField({ Value: "First" });
  const Echo = (Value) => {
    control.props = { ...control.props, Value };

    return Attribute(control.Render(), "value");
  };

  Type("First\n\n");
  assert.equal(Echo("First"), "First\n\n");
  Type("First\n\n\n@de\n", 11);
  assert.equal(Echo("First\n\n@de"), "First\n\n\n@de\n");
  assert.ok(Press("Enter"));
  control.Render();
  assert.equal(Echo("First\n\nDespair"), "First\n\n\nDespair\n");
  assert.equal(Echo("First\n\nDespair"), "First\n\n\nDespair\n");
  assert.equal(Echo("First"), "First");
});

test("composition, modified keys, range selection, blur and disabled updates never commit a suggestion", () => {
  const { area, control, calls, queries, Type, Press } = CreateField();
  Type("@d");
  assert.equal(Press("Enter", { isComposing: true }), false);
  area.dispatchEvent(new Event("compositionstart"));
  Type("@de");
  assert.equal(Press("Enter"), false);
  assert.deepEqual(queries, ["d"]);
  area.dispatchEvent(new Event("compositionend"));
  Type("@de");
  assert.deepEqual(queries, ["d", "de"]);
  assert.equal(Press("Tab", { shiftKey: true }), false);
  assert.equal(Press("Enter", { ctrlKey: true }), false);
  area.setSelectionRange(1, 3);
  area.dispatchEvent(new Event("selectionchange"));
  assert.equal(Press("Enter"), false);
  Type("@des");
  Handler(control.Render(), "focusout")();
  assert.equal(Press("Tab"), false);
  Type("@desp");
  control.props = { ...control.props, Disabled: true };
  assert.equal(Attribute(control.Render(), "aria-controls"), null);
  assert.equal(Press("Enter"), false);
  assert.deepEqual(calls, ["@d", "@de", "@des", "@desp"]);
  control.ComponentOnUnmount();
  area.dispatchEvent(new Event("compositionend"));
});

test("zero results are announced without capturing textarea keys", () => {
  const { control, Type, Press } = CreateField({ Find: () => [] });
  Type("@nothing");
  const view = control.Render();
  assert.ok(view.props.values.includes("0 suggestions"));
  assert.equal(Attribute(view, "aria-controls"), null);
  for (const key of ["ArrowUp", "ArrowDown", "Escape", "Enter", "Tab"]) assert.equal(Press(key), false);
});
