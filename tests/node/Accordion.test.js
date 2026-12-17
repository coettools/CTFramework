import assert from "node:assert/strict";
import test from "node:test";
import { AccordionComponent } from "../../src/components/Accordion.js";

const Items = [
  { Id: 0, Title: "Notes", Aside: "2 notes", Content: "First" },
  { Id: 1, Title: "Files", Content: "Second" },
];

test("Accordion requests new open IDs and waits for the owner to accept them", () => {
  const changes = [];
  const accordion = new AccordionComponent({ Items, OpenIds: [0], OnOpenChange: (ids) => changes.push(ids) });
  accordion.ToggleItem(1);
  assert.deepEqual(accordion.GetOpenIds(), [0]);
  accordion.ToggleItem(0);
  accordion.props = { ...accordion.props, Multiple: true };
  accordion.ToggleItem(1);
  accordion.props = { ...accordion.props, OpenIds: changes[2] };
  accordion.ToggleItem(0);
  assert.deepEqual(changes, [[1], [], [0, 1], [1]]);
});

test("Accordion puts the aside in the trigger with an optional heading", () => {
  const accordion = new AccordionComponent({ Items });
  const trigger = (level) => accordion.RenderTrigger(Items[0], "notes", false, level);
  assert.equal(trigger(2).tag, "h2");
  assert.equal(trigger(6).tag, "h6");
  assert.equal(trigger(null).tag, "ct-template");
  assert.equal(trigger(null).props.values.at(-1).props.values[0], "2 notes");
  for (const HeadingLevel of [1, 7, 3.5]) {
    assert.throws(() => new AccordionComponent({ Items, HeadingLevel }).Render(), /HeadingLevel/);
  }

  assert.throws(() => new AccordionComponent({ Items, Look: "unknown" }).Render(), /Look/);
});
