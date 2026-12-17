import { CT } from "../CTFramework.js";
import { ChoiceContent, ChoiceName, ChoiceValue, ValidateChoices } from "./Choices.js";

const html = CT.Html;

export const ToggleGroup = (options = {}) => {
  const name = ChoiceName("ToggleGroup", options);
  const { Key, Values = [], Options = [], Disabled = false, Max, OnChange } = options;
  ValidateChoices("ToggleGroup", Options);
  if (!Array.isArray(Values)) throw new TypeError("ToggleGroup Values must be an array.");
  if (Max !== undefined && (!Number.isSafeInteger(Max) || Max < 1)) throw new RangeError("ToggleGroup Max must be a positive integer.");

  const selected = new Set(Values);
  const values = Options.map((option) => option.Value);
  const full = Max !== undefined && values.filter((value) => selected.has(value)).length >= Max;
  const limit = Max === 1 ? "You can select only one option." : `You can select up to ${Max} options.`;

  const buttons = Options.map((option) => {
    const pressed = selected.has(option.Value);
    const disabled = Disabled || (!pressed && (full || Boolean(option.Disabled)));
    const Toggle = () => {
      if (disabled) return;
      OnChange?.(values.filter((value) => (value === option.Value ? !pressed : selected.has(value))));
    };

    return {
      ...html`<button type="button" class="ct-choice-option" ${ChoiceValue(option.Value)} ${CT.Attr("title", option.Title)} ${CT.Attr("aria-pressed", String(pressed))} ${CT.Attr("disabled", disabled)} ${CT.On("click", Toggle)}>
        ${ChoiceContent(option)}
      </button>`,
      key: option.Value,
    };
  });

  return {
    ...html`<div class="ct-toggle-group" role="group" ${name}>
      <div class="ct-choice-options">${buttons}</div>
      <div class="ct-toggle-status" role="status">${full && !Disabled ? `${limit} Deselect an option to choose another.` : null}</div>
    </div>`,
    key: Key,
  };
};
