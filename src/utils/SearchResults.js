import { ValidateHref } from "./Links.js";

const IsText = (value) => typeof value === "string" && value.trim().length > 0;
export const IsSearchId = (value) => Number.isFinite(value) || IsText(value);

export const ValidateSearchRecord = (record, ids, name) => {
  if (!IsSearchId(record?.Id) || !IsText(record.Label)) throw new TypeError(`${name} requires an Id and Label.`);
  if (ids.has(record.Id)) throw new TypeError(`${name} Id must be unique: ${JSON.stringify(record.Id)} is used more than once.`);
  ids.add(record.Id);
};

export const ValidateSearchItem = (item, ids) => {
  ValidateSearchRecord(item, ids, "Search item");
  ValidateHref(item.Href, "Search item");
  for (const field of ["Description", "Image"]) {
    if (item[field] != null && typeof item[field] !== "string") throw new TypeError(`Search item ${field} must be a string.`);
  }
};

export const ReadSearchResults = (groups) => {
  if (!Array.isArray(groups)) throw new TypeError("Search must return an array of groups.");
  const groupIds = new Set();
  const ids = new Set();
  const items = [];
  let total = 0;

  for (const group of groups) {
    ValidateSearchRecord(group, groupIds, "Search group");
    if (!Array.isArray(group.Items)) throw new TypeError("Search group Items must be an array.");
    const count = group.Total === undefined ? group.Items.length : group.Total;
    if (!Number.isSafeInteger(count) || count < group.Items.length) throw new TypeError("Search group Total must cover all returned items.");
    total += count;

    for (const item of group.Items) {
      ValidateSearchItem(item, ids);
      if (item.Match !== undefined) {
        if (!Array.isArray(item.Match)) throw new TypeError("Search item Match must be an array of ranges.");
        let previous = 0;
        for (const range of item.Match) {
          if (!Array.isArray(range) || range.length !== 2 || !range.every(Number.isInteger) || range[0] < previous || range[1] <= range[0] || range[1] > item.Label.length) {
            throw new TypeError("Search item Match ranges must be ordered, non-overlapping [start, end) pairs in Label.");
          }

          previous = range[1];
        }
      }

      items.push(item);
    }
  }

  return { groups: groups.filter((group) => group.Items.length), items, total };
};
