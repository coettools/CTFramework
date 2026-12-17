import assert from "node:assert/strict";
import test from "node:test";
import { CT } from "../../src/CTFramework.js";
import { SideNavigation } from "../../src/Index.js";
import { SideNavigationComponent } from "../../src/components/SideNavigation.js";

test("SideNavigation shows every item and preserves the list through collapse cycles", () => {
  const options = {
    ActiveId: "services",
    Items: [
      { Id: "overview", Label: "Overview" },
      { Id: "services", Label: "Services" },
    ],
  };
  assert.equal(SideNavigation(options).tag, SideNavigationComponent);
  const navigation = new SideNavigationComponent(options);
  navigation.SetState = (update) => {
    navigation.state = { ...navigation.state, ...update(navigation.state) };
  };

  assert.deepEqual(navigation.state, { IsOpen: true });

  for (let cycle = 0; cycle < 3; cycle += 1) {
    const expanded = JSON.stringify(navigation.Render());
    assert.equal(expanded.match(/"Overview"/g)?.length, 1);
    assert.equal(expanded.match(/"Services"/g)?.length, 1);
    assert.equal(expanded.match(/ct-side-navigation-item is-active/g)?.length, 1);
    assert.equal(expanded.match(/"name":"aria-current","value":"page"/g)?.length, 1);
    assert.match(expanded, /"ShowOnFocus":false/);
    assert.doesNotMatch(expanded, /<input/);
    navigation.ToggleNavigation();
    assert.equal(navigation.state.IsOpen, false);
    assert.doesNotMatch(JSON.stringify(navigation.Render()), /ct-side-navigation-item/);
    navigation.ToggleNavigation();
  }
});

test("SideNavigation handles an empty list and updated parent items", () => {
  const navigation = new SideNavigationComponent({});
  assert.match(JSON.stringify(navigation.Render()), /No navigation items\./);
  navigation.props = { ActiveId: "settings", Items: [{ Id: "settings", Label: "Settings" }] };
  const rendered = JSON.stringify(navigation.Render());
  assert.match(rendered, /"Settings"/);
  assert.match(rendered, /ct-side-navigation-item is-active/);
  assert.doesNotMatch(rendered, /No navigation items/);
});

const items = [
  { Id: "1", Label: "Change class", Group: "Steps" },
  { Id: 1, Label: "The build" },
  { Id: "end", Label: "Endgame", Group: "Maps" },
  { Id: "gear", Label: "Equip gear", Group: "Steps" },
];
const Attr = (view, name) => view.props.values.find((value) => value?.name === name)?.value;
const Event = (view, type) => view.props.values.find((value) => value?.eventType === type).handler;

test("SideNavigation stays open and places actions between ungrouped items and first-seen groups", () => {
  const action = CT.Html`<button type="button">Add a chapter</button>`;
  const navigation = new SideNavigationComponent({ Items: items, Actions: action, Collapsible: false, ActiveId: "1", IsWithin: true });
  navigation.ToggleNavigation();
  const root = navigation.Render();
  assert.equal(navigation.state.IsOpen, true);
  assert.doesNotMatch(JSON.stringify(root), /ct-side-navigation-toggle|<select/);

  const [, , ungrouped, actions, groups] = root.props.values.at(-1).props.values;
  assert.equal(ungrouped[0].props.values.at(-1), "The build");
  assert.equal(actions.props.values[0], action);
  assert.doesNotMatch(JSON.stringify(actions), /aria-current/);
  assert.deepEqual(
    groups.map((group) => group.props.values[0]),
    ["Steps", "Maps"],
  );
  const steps = groups[0].props.values[1].map((entry) => entry.props.values[0]);
  assert.deepEqual(
    steps.map((button) => button.props.values.at(-1)),
    ["Change class", "Equip gear"],
  );
  assert.deepEqual(
    steps.map((button) => Attr(button, "aria-current")),
    ["true", null],
  );
});

test("SideNavigation narrow select mirrors the grouped buttons, typed IDs and controlled active item", () => {
  const calls = [];
  const navigation = new SideNavigationComponent({ Title: "Chapters", Items: items, Narrow: "select", ActiveId: 1, OnNavigate: (item) => calls.push(item) });
  const root = navigation.Render();
  assert.match(Attr(root, "className"), /has-narrow-select/);
  const [, select, , , groups] = root.props.values.at(-1).props.values;
  assert.equal(Attr(select, "aria-label"), "Chapters");
  assert.equal(Attr(select, "selectedIndex"), 0);
  const optgroups = select.props.values.at(-1);
  assert.match(optgroups[0].props.strings[0], /<optgroup/);
  assert.deepEqual(
    optgroups.map((group) => Attr(group, "label")),
    ["Steps", "Maps"],
  );
  assert.deepEqual(
    optgroups[0].props.values[1].map((option) => option.props.values.at(-1)),
    ["Change class", "Equip gear"],
  );

  Event(select, "change")({ target: { selectedIndex: 1 } });
  Event(groups[0].props.values[1][0].props.values[0], "click")();
  assert.equal(calls.length, 2);
  assert.ok(calls.every((item) => item === items[0]));
  navigation.props = { ...navigation.props, ActiveId: "1" };
  assert.equal(Attr(navigation.Render().props.values.at(-1).props.values[1], "selectedIndex"), 1);
});
