import assert from "node:assert/strict";
import test from "node:test";
import { TabLinks } from "../../src/components/TabLinks.js";

const items = [
  { Id: 0, Title: "Now", Href: "/guide/now" },
  { Id: "skills", Title: "Skills", Href: "/guide/skills" },
];
const Options = (props) => ({ Label: "Guide", Items: items, Value: 0, ...props });
const Control = (props) => {
  const node = TabLinks(Options(props));

  return new node.tag(node.props);
};

const Attr = (view, name) => view.props.values.find((value) => value?.name === name)?.value;
const Links = (view) => view.props.values.find(Array.isArray);
const Click = (link, event) => link.props.values.find((value) => value?.eventType === "click").handler(event);

test("TabLinks names a navigation landmark and marks only the current page or ancestor", () => {
  const control = Control();
  const view = control.Render();
  assert.match(view.props.strings[0], /<nav /);
  assert.equal(Attr(view, "aria-label"), "Guide");
  assert.doesNotMatch(JSON.stringify(view), /role=|aria-selected/);
  for (const [index, link] of Links(view).entries()) {
    assert.match(link.props.strings[0], /<a\s/);
    assert.equal(Attr(link, "href"), items[index].Href);
    assert.equal(Attr(link, "aria-current"), index === 0 ? "page" : null);
  }

  control.props = Options({ Value: "skills", IsWithin: true });
  assert.deepEqual(
    Links(control.Render()).map((link) => Attr(link, "aria-current")),
    [null, "true"],
  );
  control.props = Options({ Value: null });
  assert.deepEqual(
    Links(control.Render()).map((link) => Attr(link, "aria-current")),
    [null, null],
  );
});

test("TabLinks validates destinations and preserves browser activation unless a router takes over", () => {
  for (const Href of ["", "java\nscript:alert(1)", "data:text/html,1"]) {
    assert.throws(() => TabLinks(Options({ Items: [{ ...items[0], Href }] })), /Href/);
  }

  assert.throws(() => TabLinks(Options({ Items: [items[0], items[0]] })), /unique/);

  const calls = [];
  const event = { button: 0, preventDefault: () => calls.push("prevented") };
  Click(Links(Control().Render())[0], event);
  const [link] = Links(Control({ OnNavigate: (click, item) => calls.push(click, item) }).Render());
  for (const extra of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { defaultPrevented: true }]) {
    Click(link, { ...event, ...extra });
  }

  assert.deepEqual(calls, []);
  Click(link, event);
  assert.deepEqual(calls, [event, items[0]]);
});

test("TabLinks scrolls its own strip just enough to reveal the current link on either side", () => {
  const control = Control();
  let bounds = { left: 340, right: 430 };
  const row = {
    clientLeft: 1,
    clientWidth: 388,
    scrollWidth: 540,
    scrollLeft: 0,
    getBoundingClientRect: () => ({ left: 0 }),
    querySelector: () => ({ getBoundingClientRect: () => bounds }),
  };
  control.vnode = { dom: row };
  control.RevealCurrent();
  assert.equal(row.scrollLeft, 41);
  bounds = { left: -10, right: 50 };
  control.props = Options({ Value: "skills" });
  control.ComponentOnUpdate(Options());
  assert.equal(row.scrollLeft, 30);
});
