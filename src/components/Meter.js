import { CT } from "../CTFramework.js";

const html = CT.Html;

export const Meter = ({ Key, Label, Value, Min = 0, Max = 1, Low = null, High = null, Optimum = null, Tone } = {}) => {
  if (typeof Label !== "string" || !Label.trim()) throw new TypeError("Meter Label must be a non-empty string.");
  if (![Min, Max, Value].every(Number.isFinite) || !Number.isFinite(Max - Min) || Max <= Min) {
    throw new RangeError("Meter requires a finite Value and a finite range with Max greater than Min.");
  }

  for (const [name, value] of [
    ["Low", Low],
    ["High", High],
    ["Optimum", Optimum],
  ]) {
    if (value !== null && (!Number.isFinite(value) || value < Min || value > Max)) throw new RangeError(`Meter ${name} must be within Min and Max.`);
  }

  const low = Low ?? Min;
  const high = High ?? Max;
  if (low > high) throw new RangeError("Meter Low must not exceed High.");
  if (Tone !== undefined && (typeof Tone !== "string" || !Tone.trim() || /[;{}]/.test(Tone) || (globalThis.CSS?.supports && !CSS.supports("color", Tone)))) {
    throw new TypeError("Meter Tone must be a CSS color.");
  }

  const current = Math.min(Max, Math.max(Min, Value));
  const optimum = Optimum ?? Min + (Max - Min) / 2;
  const inOptimumRange = optimum < low ? current <= low : optimum > high ? current >= high : current >= low && current <= high;
  const warning = current !== Value || !inOptimumRange;
  const fill = ((current - Min) / (Max - Min)) * 100;
  const style = `--_ct-meter-fill: ${fill}%;${Tone === undefined ? "" : ` --_ct-meter-tone: ${Tone};`}`;

  return {
    ...html`<span
      class="ct-meter"
      role="meter"
      ${CT.Attr("aria-label", Label)}
      ${CT.Attr("aria-valuemin", Min)}
      ${CT.Attr("aria-valuemax", Max)}
      ${CT.Attr("aria-valuenow", current)}
      ${CT.Attr("aria-valuetext", current === Value ? null : `${Value}, ${Value > Max ? `above maximum ${Max}` : `below minimum ${Min}`}`)}
      ${CT.Attr("data-warning", warning)}
      ${CT.Attr("style", style)}
      ><span class="ct-meter-fill" aria-hidden="true"></span
    ></span>`,
    key: Key,
  };
};
