import { IsId, IsText } from "./BrowseItems.js";

export const ValidateSections = (sections) => {
  if (!Array.isArray(sections)) throw new TypeError("SettingRows Sections must be an array.");
  const ids = new Set();
  for (const section of sections) {
    if (!section || !IsId(section.Id) || !IsText(section.Title)) throw new TypeError("SettingRows sections require an Id and Title.");
    if (ids.has(section.Id)) throw new TypeError(`SettingRows section Id must be unique: ${JSON.stringify(section.Id)} is used more than once.`);
    ids.add(section.Id);
    if (section.Description !== undefined && typeof section.Description !== "string") throw new TypeError("SettingRows section Description must be a string.");
    if (section.Items !== undefined && !Array.isArray(section.Items)) throw new TypeError("SettingRows section Items must be an array.");

    const itemIds = new Set();
    for (const item of section.Items ?? []) {
      if (!item || !IsId(item.Id) || !IsText(item.Label) || !Object.hasOwn(item, "Control")) throw new TypeError("SettingRows items require an Id, Label and Control.");
      if (itemIds.has(item.Id)) throw new TypeError(`SettingRows item Id must be unique within its section: ${JSON.stringify(item.Id)} is used more than once.`);
      itemIds.add(item.Id);
      if (item.Description !== undefined && typeof item.Description !== "string") throw new TypeError("SettingRows item Description must be a string.");
      if (item.Keywords !== undefined && (!Array.isArray(item.Keywords) || item.Keywords.some((keyword) => typeof keyword !== "string"))) throw new TypeError("SettingRows item Keywords must be an array of strings.");
    }
  }
};

export const RowTexts = (item) => [item.Label, item.Description ?? "", ...(item.Keywords ?? [])];

// The sections of SettingRows as BrowseLayout Items, found by the text of their rows.
export const SettingItems = (Sections = []) => {
  ValidateSections(Sections);

  return Sections.map((section) => ({ Id: section.Id, Label: section.Title, Keywords: (section.Items ?? []).flatMap(RowTexts).filter(Boolean) }));
};
