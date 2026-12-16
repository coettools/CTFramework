import assert from "node:assert/strict";
import test from "node:test";
import { CreateSearchIndex } from "../../src/utils/SearchIndex.js";

const Entry = (Id, Label, fields = {}) => ({ Id, Label, Href: `/skills/${Id}`, Group: "skills", ...fields });
const Ids = (groups) => groups.flatMap((group) => group.Items.map((item) => item.Id));

test("all five ranks precede lower ranks regardless of Boost, keeping input order on ties", () => {
  const entries = [
    Entry(1, "Ember", { Text: "Fire", Boost: 99 }),
    Entry(2, "Cinder", { Keywords: ["Fire"], Boost: 4 }),
    Entry(3, "Wildfire"),
    Entry(4, "Greater Fireball"),
    Entry(5, "Fire bolt"),
    Entry(6, "Fire"),
    Entry(7, "Fire burst", { Boost: 2 }),
    Entry(8, "Fire wall"),
  ];
  const result = CreateSearchIndex(entries, { MaxPerGroup: 8 }).Find("FIRE");
  assert.deepEqual(Ids(result), [6, 7, 5, 8, 4, 2, 3, 1]);
  assert.deepEqual(result[0].Items[3].Match, [[0, 4]]);
  assert.deepEqual(result[0].Items[4].Match, [[8, 12]]);
  assert.deepEqual(result[0].Items[5].Match, []);
  assert.equal(entries[0].Match, undefined);
});

test("the best match orders groups, then configured order, with full totals and a default cap of five", () => {
  const Groups = [
    { Id: "stats", Label: "Stats" },
    { Id: "skills", Label: "Skills" },
  ];
  const entries = Array.from({ length: 7 }, (_, index) => Entry(index, `Fire ${index}`));
  entries.push(Entry(7, "Fire", { Group: "stats" }));
  const index = CreateSearchIndex(entries, { Groups });
  const [stats, skills] = index.Find("fir");
  assert.equal(stats.Label, "Stats");
  assert.equal(skills.Total, 7);
  assert.deepEqual(Ids([skills]), [0, 1, 2, 3, 4]);
  assert.deepEqual(Ids(index.Find("fire 6")), [6]);
  assert.deepEqual(index.Find("  "), []);

  const best = CreateSearchIndex([Entry(1, "Fire"), Entry(2, "Fire wall", { Group: "stats" })], { Groups });
  assert.deepEqual(Ids(best.Find("fire")), [1, 2]);
});

test("prefixes in any order, accents and original label offsets survive expansion and normalization", () => {
  const index = CreateSearchIndex([Entry(1, "Controlled Destruction"), Entry(2, "Co\u0302té Nord"), Entry(3, "Cold", { Keywords: "ice" })]);
  assert.deepEqual(index.Find("DES con")[0].Items[0].Match, [
    [0, 3],
    [11, 14],
  ]);
  assert.deepEqual(index.Find("cote nor")[0].Items[0].Match, [
    [0, 5],
    [6, 9],
  ]);
  assert.deepEqual(Ids(index.Find("ice cold")), [3]);
});

test("synonyms expand whole words alongside the original, including multiword searches", () => {
  const index = CreateSearchIndex([Entry(1, "Movement Speed"), Entry(2, "MS"), Entry(3, "Boots of Movement Speed")], { Synonyms: { ms: "movement speed" } });
  assert.deepEqual(Ids(index.Find("MS")), [1, 2, 3]);
  assert.deepEqual(Ids(index.Find("boots ms")), [3]);
  assert.deepEqual(index.Find("gems"), []);
  assert.deepEqual(index.Find("ms")[0].Items[0].Match, [
    [0, 8],
    [9, 14],
  ]);
});

test("bounded wrong, missing, extra and swapped letters are tried only without a direct name or keyword match", () => {
  const index = CreateSearchIndex([Entry(1, "Shield"), Entry(2, "Controlled Destruction"), Entry(3, "Orb")]);
  for (const query of ["shxeld", "shild", "shieeld", "sheild"]) assert.deepEqual(Ids(index.Find(query)), [1], query);
  assert.deepEqual(Ids(index.Find("controled destruction")), [2]);
  assert.deepEqual(Ids(index.Find("cntroled destruction")), [2]);
  for (const query of ["shxxld", "crb", "cntrled destruction"]) assert.deepEqual(index.Find(query), [], query);

  const direct = CreateSearchIndex([Entry(1, "Shield"), Entry(2, "Armour", { Keywords: ["shild"] })]);
  assert.deepEqual(Ids(direct.Find("shild")), [2]);
  const text = CreateSearchIndex([Entry(1, "Shield", { Boost: 12 }), Entry(2, "Guide", { Text: "shild" })], { MaxPerGroup: 1 });
  const result = text.Find("shild");
  assert.deepEqual(Ids(result), [2]);
  assert.equal(result[0].Total, 2);
});

test("invalid options, duplicate ids in different groups and invalid destinations fail during indexing", () => {
  assert.throws(() => CreateSearchIndex([Entry("ice", "Ice"), Entry("ice", "Frost", { Group: "stats" })]), /unique.*"ice"/);
  for (const Href of ["", undefined, "javascript:alert(1)"]) assert.throws(() => CreateSearchIndex([Entry(0, "Ice", { Href })]), /Href/);
  for (const options of [{ MaxPerGroup: 0 }, { MaxPerGroup: 1.5 }, { Groups: [{}] }, { Synonyms: { ms: null } }]) {
    assert.throws(() => CreateSearchIndex([], options), TypeError);
  }
});
