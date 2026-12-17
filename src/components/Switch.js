import { CT } from "../CTFramework.js";
import { ChoiceName } from "./Choices.js";

const html = CT.Html;

export const Switch = (options = {}) => {
  const name = ChoiceName("Switch", options);
  const { Key, Id, Checked = false, Disabled = false, OnChange } = options;
  if (typeof Checked !== "boolean") throw new TypeError("Switch Checked must be a boolean.");

  return {
    ...html`<button
      type="button"
      role="switch"
      class="ct-switch"
      ${CT.Attr("id", Id)}
      ${name}
      ${CT.Attr("aria-checked", String(Checked))}
      ${CT.Attr("disabled", Disabled)}
      ${CT.On("click", () => {
        if (!Disabled) OnChange?.(!Checked);
      })}
    >
      <span class="ct-switch-track" aria-hidden="true"></span>
    </button>`,
    key: Key,
  };
};
