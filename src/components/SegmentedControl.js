import { CT } from "../CTFramework.js";
import { ChoiceContent, ChoiceName, ChoiceValue, ValidateChoices } from "./Choices.js";

const html = CT.Html;

const Navigate = (event, enabled, index, choose) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
  const current = enabled.indexOf(index);
  if (current < 0) return;

  let next;
  switch (event.key) {
    case "Home":
      next = enabled[0];
      break;
    case "End":
      next = enabled.at(-1);
      break;
    case "ArrowLeft":
    case "ArrowUp":
      next = enabled.at(current - 1);
      break;
    case "ArrowRight":
    case "ArrowDown":
      next = enabled[(current + 1) % enabled.length];
      break;
    default:
      return;
  }

  event.preventDefault();
  event.currentTarget.parentElement.children[next].focus();
  choose(next);
};

export const SegmentedControl = (options = {}) => {
  const name = ChoiceName("SegmentedControl", options);
  const { Key, Value, Options = [], Disabled = false, Layout = "row", Look = "separate", Actions, OnChange } = options;
  ValidateChoices("SegmentedControl", Options);
  if (!["row", "grid"].includes(Layout)) throw new TypeError("SegmentedControl Layout must be row or grid.");
  if (!["separate", "joined"].includes(Look)) throw new TypeError("SegmentedControl Look must be separate or joined.");

  const enabled = Options.flatMap((option, index) => (Disabled || option.Disabled ? [] : [index]));
  const selected = Options.findIndex((option) => option.Value === Value);
  const tabStop = enabled.includes(selected) ? selected : enabled[0];
  const Choose = (index) => {
    if (index !== selected && enabled.includes(index)) OnChange?.(Options[index].Value);
  };

  const buttons = Options.map((option, index) => ({
    ...html`<button
      type="button"
      role="radio"
      class="ct-choice-option"
      ${ChoiceValue(option.Value)}
      ${CT.Attr("title", option.Title)}
      ${CT.Attr("aria-checked", String(index === selected))}
      ${CT.Attr("tabindex", index === tabStop ? 0 : -1)}
      ${CT.Attr("disabled", Disabled || Boolean(option.Disabled))}
      ${CT.On("click", () => Choose(index))}
      ${CT.On("keydown", (event) => Navigate(event, enabled, index, Choose))}
    >
      ${ChoiceContent(option)}
    </button>`,
    key: option.Value,
  }));

  return {
    ...html`<div class="ct-segmented-control" ${CT.Attr("data-layout", Layout)} ${CT.Attr("data-look", Look)}>
      <div class="ct-choice-options" role="radiogroup" ${name}>${buttons}</div>
      ${Actions}
    </div>`,
    key: Key,
  };
};
