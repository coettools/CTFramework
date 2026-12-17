import { CT } from "../CTFramework.js";

const html = CT.Html;
const IsText = (value) => typeof value === "string" && value.trim().length > 0;

export const ChoiceName = (name, { Label, LabelId, Disabled, OnChange }) => {
  if (!IsText(LabelId ?? Label)) throw new TypeError(`${name} requires a non-empty Label or LabelId.`);
  if (Disabled !== undefined && typeof Disabled !== "boolean") throw new TypeError(`${name} Disabled must be a boolean.`);
  if (OnChange !== undefined && typeof OnChange !== "function") throw new TypeError(`${name} OnChange must be a function.`);

  return LabelId ? CT.Attr("aria-labelledby", LabelId) : CT.Attr("aria-label", Label);
};

export const ValidateChoices = (name, options) => {
  if (!Array.isArray(options)) throw new TypeError(`${name} Options must be an array.`);

  const values = new Set();
  for (const option of options) {
    if (!option || !Object.hasOwn(option, "Value") || Number.isNaN(option.Value)) throw new TypeError(`${name} options require a Value that can be compared with ===.`);
    if (values.has(option.Value)) throw new TypeError(`${name} option values must be unique.`);
    values.add(option.Value);

    const { Label, Title, Count, Disabled } = option;
    if (!IsText(Label) && !Number.isFinite(Label) && !Label?.tag && !(Array.isArray(Label) && Label.length)) throw new TypeError(`${name} options require a text or template Label.`);
    if (Title != null && typeof Title !== "string") throw new TypeError(`${name} option Title must be a string.`);
    if (Count !== undefined && !Number.isFinite(Count) && !IsText(Count)) throw new TypeError(`${name} option Count must be a number or text.`);
    if (Disabled !== undefined && typeof Disabled !== "boolean") throw new TypeError(`${name} option Disabled must be a boolean.`);
  }
};

// A styling hook only. Selection and focus never depend on a serialized value.
export const ChoiceValue = (value) => CT.Attr("data-value", ["string", "number", "boolean", "bigint"].includes(typeof value) ? String(value) : null);

export const ChoiceContent = ({ Label, Count }) => [html`<span class="ct-choice-label">${Label}</span>`, Count === undefined ? null : html`<span class="ct-choice-count">${Count}</span>`];
