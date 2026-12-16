import { RankText, SearchTerms } from "./ComboboxSearch.js";
import { ValidateHref } from "./Links.js";

const textFields = ["Detail", "Image"];

export const IsId = (value) => (typeof value === "string" && value.trim().length > 0) || Number.isFinite(value);
export const IsText = (value) => typeof value === "string" && value.trim().length > 0;

const ValidateItem = (item) => {
  if (!item || !IsId(item.Id) || !IsText(item.Label)) throw new TypeError("BrowseLayout items require an Id and Label.");
  const name = JSON.stringify(item.Id);
  if (item.Href !== undefined) ValidateHref(item.Href, `BrowseLayout item ${name}`);
  if (item.Items !== undefined && !Array.isArray(item.Items)) throw new TypeError(`BrowseLayout item ${name}: Items must be an array.`);
  if (item.Count !== undefined && !Number.isFinite(item.Count)) throw new TypeError(`BrowseLayout item ${name}: Count must be a finite number.`);
  for (const field of textFields) {
    if (item[field] !== undefined && item[field] !== null && typeof item[field] !== "string") throw new TypeError(`BrowseLayout item ${name}: ${field} must be a string.`);
  }

  if (item.Keywords !== undefined && (!Array.isArray(item.Keywords) || item.Keywords.some((keyword) => typeof keyword !== "string"))) {
    throw new TypeError(`BrowseLayout item ${name}: Keywords must be an array of strings.`);
  }
};

// The tree as a flat list in display order. Children is null for an item that isn't a group and for a group without its items.
export const IndexItems = (items = []) => {
  if (!Array.isArray(items)) throw new TypeError("BrowseLayout Items must be an array.");
  const entries = [];
  const byId = new Map();

  const Add = (item, parent) => {
    ValidateItem(item);
    if (byId.has(item.Id)) throw new TypeError(`BrowseLayout item Id must be unique: ${JSON.stringify(item.Id)} is used more than once.`);
    const isGroup = item.Items !== undefined || item.Count !== undefined;
    const entry = { item, id: item.Id, parent, index: entries.length, isGroup, canOpen: !item.Disabled && !(isGroup && item.Selectable === false), children: null, text: null };
    entries.push(entry);
    byId.set(item.Id, entry);
    if (item.Items) entry.children = item.Items.map((child) => Add(child, entry));

    return entry;
  };

  const roots = items.map((item) => Add(item, null));

  return { roots, entries, byId, hasGroups: entries.some((entry) => entry.isGroup) };
};

export const GroupsAbove = (entry) => {
  const groups = [];
  for (let group = entry?.parent; group; group = group.parent) groups.unshift(group);

  return groups;
};

const SearchText = (entry) => {
  entry.text ??= [entry.item.Label, ...(entry.item.Keywords ?? []), ...GroupsAbove(entry).map((group) => group.item.Label)].join(" ").toLowerCase();

  return entry.text;
};

// null without search text. `flat` holds the app's own order when it supplies Matches.
export const SearchItems = (index, query, matches) => {
  const terms = SearchTerms(query);
  if (!terms.length) return null;

  if (matches) {
    const ids = matches(query);
    if (!Array.isArray(ids)) throw new TypeError("BrowseLayout Matches must return an array of item Ids.");
    const flat = [...new Set(ids)].map((id) => index.byId.get(id)).filter(Boolean);

    return { matched: new Set(flat), above: new Set(), best: flat.find((entry) => entry.canOpen) ?? null, flat };
  }

  const matched = new Set();
  const above = new Set();
  let best = null;
  let bestRank = -1;
  for (const entry of index.entries) {
    const rank = RankText(SearchText(entry), terms);
    if (rank < 0) continue;
    matched.add(entry);
    for (let group = entry.parent; group && !above.has(group); group = group.parent) above.add(group);
    if (rank > bestRank && entry.canOpen) {
      best = entry;
      bestRank = rank;
    }
  }

  return { matched, above, best, flat: null };
};

const Shown = (entries, search) => entries.filter((entry) => search.matched.has(entry) || search.above.has(entry));

// The rows on show, in display order. `isOpen(entry, hasMatches)` decides which groups show their items.
// `end` is the index after the row's last descendant, so a row's height includes the rows it holds.
export const ListRows = (index, search, isOpen) => {
  if (search?.flat) return search.flat.map((entry, position) => ({ entry, parent: -1, flat: true, open: false, end: position + 1, position: position + 1, size: search.flat.length }));
  const rows = [];

  const Add = (entries, parent) => {
    for (const [position, entry] of entries.entries()) {
      const hasMatches = Boolean(search?.above.has(entry));
      const row = { entry, parent, flat: false, open: entry.isGroup && isOpen(entry, hasMatches), end: 0, position: position + 1, size: entries.length };
      const place = rows.push(row) - 1;
      // A group found by its own name or keywords alone can still be opened to show everything in it.
      if (row.open && entry.children) Add(hasMatches ? Shown(entry.children, search) : entry.children, place);
      row.end = rows.length;
    }
  };

  Add(search ? Shown(index.roots, search) : index.roots, -1);

  return rows;
};

// The rows from..to as nested levels, plus one row that always stays and the groups around them.
// `gap` and `rest` count the rows left out before a row and at the end of a level.
export const WindowRows = (rows, from, to, kept) => {
  const places = new Set();
  const Keep = (place) => {
    for (let row = place; row >= 0 && !places.has(row); row = rows[row].parent) places.add(row);
  };

  for (let place = Math.max(0, from); place < Math.min(to, rows.length); place++) Keep(place);
  if (kept >= 0 && kept < rows.length) Keep(kept);
  const order = [...places].sort((first, second) => first - second);
  let next = 0;

  const Level = (start, end) => {
    const level = { rows: [], rest: 0 };
    let covered = start;
    while (next < order.length && order[next] < end) {
      const place = order[next++];
      const row = rows[place];
      level.rows.push({ row, gap: place - covered, level: row.end > place + 1 ? Level(place + 1, row.end) : null });
      covered = row.end;
    }

    level.rest = end - covered;

    return level;
  };

  return Level(0, rows.length);
};
