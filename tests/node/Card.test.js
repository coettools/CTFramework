import assert from "node:assert/strict";
import test from "node:test";
import { CT } from "../../src/CTFramework.js";
import { Card } from "../../src/components/Card.js";

test("Card places optional media before its header and outside padded content", () => {
  const image = CT.Html`<img src="cover.jpg" alt="A mountain" />`;
  const card = Card({ Media: image, Title: "Ridge", Content: "Route", Footer: "Read" });
  const [media, header, content] = card.props.values;
  assert.match(media.props.strings.join(""), /ct-card-media/);
  assert.equal(media.props.values[0], image);
  assert.equal(header.props.values[0].tag, "h2");
  assert.equal(content, "Route");
  assert.equal(Card({ Title: "Plain" }).props.values[0], null);
});

test("Card titles use the requested heading level, with h2 as the default", () => {
  for (let level = 1; level <= 6; level++) {
    const card = Card({ Title: "Section title", HeadingLevel: level });
    const header = card.props.values.find((value) => value?.tag === "ct-template");
    assert.equal(header.props.values[0].tag, `h${level}`);
    assert.equal(header.props.values[0].children[0].props.nodeValue, "Section title");
  }

  const card = Card({ Title: "Default" });
  assert.equal(card.props.values[1].props.values[0].tag, "h2");
  for (const level of [0, 7, 2.5, "3", null]) assert.throws(() => Card({ HeadingLevel: level }), /HeadingLevel/);
});

test("Card header actions work with a title or on their own", () => {
  const actions = CT.Html`<button type="button">Edit</button>`;
  const header = Card({ Title: "Title", Actions: actions }).props.values[1];
  assert.equal(header.props.values[1].props.values[0], actions);
  assert.equal(Card({ Actions: actions }).props.values[1].props.values[0], null);
  assert.equal(Card().props.values[1], null);
});
