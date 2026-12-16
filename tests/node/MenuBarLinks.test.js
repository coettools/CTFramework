import assert from "node:assert/strict";
import test from "node:test";
import { MenuBar, MenuBarComponent } from "../../src/components/MenuBar.js";
import { MenuBarDestination } from "../../src/utils/MenuBarModel.js";
import { IndexItems } from "../../src/utils/BrowseItems.js";

const Item = (options) => ({ Id: "guide", Label: "Guide", ...options });
const Menu = (...items) => ({ Menus: [{ Id: "help", Label: "Help", Items: items }] });

test("BrowseLayout and MenuBar apply the same address rules", () => {
  for (const Href of ["/docs", "../docs", "Help?ref=home", "#topic", "https://example.org", "HTTP://example.org", "mailto:help@example.org"]) {
    const item = Item({ Href });
    MenuBar(Menu(item));
    IndexItems([item]);
  }

  for (const Href of ["", "  ", null, 42, "javascript:alert(1)", "\n JaVa\tScrIpt:1", "data:text/html,test", "file:///test", "vbscript:1"]) {
    const item = Item({ Href });
    assert.throws(() => MenuBar(Menu(item)), /Href/);
    assert.throws(() => IndexItems([item]), /Href/);
  }
});

test("MenuBar rejects links on groups or checkboxes and Current on commands", () => {
  for (const options of [{ Items: [] }, { Checked: false }, { Type: "separator" }, { Type: "label" }, { Current: 1 }]) {
    assert.throws(() => MenuBar(Menu(Item({ Href: "/", ...options }))), /Href|Current/);
  }

  assert.throws(() => MenuBar({ Menus: [Item({ Href: "/", Items: [] })] }), /Href/);
  assert.throws(() => MenuBar(Menu(Item({ Current: false }))), /Current/);
});

test("MenuBar keeps commands as buttons and disabled destinations reachable without href", () => {
  const menu = new MenuBarComponent(Menu(Item({ Href: "/", Current: true }), Item({ Id: "offline", Href: "/offline", Disabled: true }), Item({ Id: "print" })));
  menu.Render();
  const nodes = menu._menus[0].children;
  const [link, disabled, command] = nodes.map((node) => menu.RenderItem(node).props);
  assert.match(link.strings[0], /<a\s/);
  assert.equal(link.values.find((value) => value?.name === "aria-current").value, "page");
  assert.equal(MenuBarDestination(nodes, nodes[0], "next"), nodes[1]);
  for (const props of [disabled, command]) {
    assert.match(props.strings[0], /<button/);
    assert.ok(!props.values.some((value) => value?.name === "href"));
  }
});

test("MenuBar intercepts only plain activation with OnSelect and suppresses repeat Enter", () => {
  const calls = [];
  const node = Item({ Href: "/", OnSelect: () => calls.push("selected") });
  const menu = new MenuBarComponent({});
  menu.NodeFrom = () => node;
  menu.Focus = () => {};

  menu.Close = () => calls.push("closed");
  const event = { preventDefault: () => calls.push("prevented") };
  for (const modifier of ["ctrlKey", "metaKey", "altKey", "shiftKey"]) {
    menu.Click({ ...event, [modifier]: true });
    assert.deepEqual(calls.splice(0), ["closed"]);
  }

  menu.Click(event);
  assert.deepEqual(calls.splice(0), ["prevented", "closed", "selected"]);
  menu.Navigate({ ...event, key: "Enter", ctrlKey: true, repeat: true });
  assert.deepEqual(calls.splice(0), ["prevented"]);
  delete node.OnSelect;
  menu.Click(event);
  assert.deepEqual(calls, ["closed"]);
});
