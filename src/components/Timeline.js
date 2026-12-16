import { CT } from "../CTFramework.js";
import { Guid } from "../utils/Guid.js";
import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";

const html = CT.Html;
const attr = CT.Attr;
const Positive = (number) => Number.isFinite(number) && number > 0;
const Bound = (value, end) => Math.min(end, Math.max(0, value));

const ReadMarks = (marks, end, format) => {
  if (!Array.isArray(marks)) throw new TypeError("Timeline Marks must be an array.");

  const visible = [];
  for (const mark of marks) {
    if (!Number.isFinite(mark?.Time)) throw new TypeError("Timeline mark Time must be a finite number.");
    if (mark.Time < 0 || mark.Time > end) continue;
    if (typeof mark.Label !== "string" || !mark.Label.trim()) throw new TypeError("Timeline mark Label needs nonempty text.");

    visible.push({ Text: `${mark.Label}, ${format(mark.Time)}`, Tone: mark.Tone, Position: end ? (mark.Time / end) * 100 : 0 });
  }

  return visible;
};

const KeyTime = (key, value, end, step, largeStep) => {
  switch (key) {
    case "Home":
      return 0;
    case "End":
      return end;
    case "ArrowLeft":
    case "ArrowDown":
    case "ArrowRight":
    case "ArrowUp":
    case "PageDown":
    case "PageUp": {
      const amount = key.startsWith("Page") ? largeStep : step;
      const backwards = key === "ArrowLeft" || key.endsWith("Down");

      return Bound(Number((value + (backwards ? -amount : amount)).toPrecision(15)), end);
    }

    default:
      return null;
  }
};

class TimelineComponent extends Component {
  constructor(props) {
    super(props);
    this._marksId = `ct-timeline-marks-${Guid()}`;
  }

  RenderSpeed(speeds, speed, onSpeed) {
    if (!Array.isArray(speeds) || !speeds.every(Positive)) throw new TypeError("Timeline Speeds must be an array of positive finite numbers.");
    if (!speeds.length) return null;

    const current = speed ?? (speeds.includes(1) ? 1 : speeds[0]);
    if (!speeds.includes(current)) throw new RangeError("Timeline Speed must be one of the supplied Speeds.");
    const change = (event) => {
      const next = Number(event.currentTarget.value);
      event.currentTarget.value = String(current);
      if (speeds.includes(next)) onSpeed?.(next);
    };

    return html`<select class="ct-timeline-speed" aria-label="Playback speed" ${attr("value", current)} ${attr("disabled", !onSpeed)} ${CT.On("change", change)}>
      ${speeds.map((entry) => html`<option ${attr("value", entry)}>×${entry}</option>`)}
    </select>`;
  }

  Render() {
    const { Label, Value = 0, End, Playing = false, Speed, Speeds = [], Step = 0.1, LargeStep = 1, Marks = [], Format = String, OnSeek, OnPlay, OnSpeed } = this.props;
    if (typeof Label !== "string" || !Label.trim()) throw new TypeError("Timeline Label needs nonempty text.");
    if (!Number.isFinite(End) || End < 0) throw new RangeError("Timeline End must be a finite number at least zero.");
    if (!Number.isFinite(Value)) throw new TypeError("Timeline Value must be a finite number.");
    if (!Positive(Step) || !Positive(LargeStep)) throw new RangeError("Timeline Step and LargeStep must be positive finite numbers.");
    if (typeof Playing !== "boolean") throw new TypeError("Timeline Playing must be a boolean.");
    if (typeof Format !== "function") throw new TypeError("Timeline Format must be a function.");
    for (const [name, handler] of Object.entries({ OnSeek, OnPlay, OnSpeed })) {
      if (handler !== undefined && typeof handler !== "function") throw new TypeError(`Timeline ${name} must be a function.`);
    }

    const value = Bound(Value, End);
    const current = String(Format(value));
    const duration = String(Format(End));
    const marks = ReadMarks(Marks, End, Format);
    const ended = End > 0 && value === End;
    const action = ended ? "Play again" : Playing ? "Pause" : "Play";
    const play = () => {
      if (ended) OnSeek(0);
      OnPlay(ended || !Playing);
    };

    // Grabbing the thumb must stop the clock even before the first movement.
    // The same press can dispatch input before the parent renders the pause.
    let pauseRequested = false;
    const pause = () => {
      if (!Playing || pauseRequested) return;
      pauseRequested = true;
      OnPlay?.(false);
    };

    const input = (event) => {
      const next = Number(event.currentTarget.value);
      event.currentTarget.value = String(value);
      pause();
      OnSeek?.(Bound(next, End));
    };

    const keyDown = (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || !OnSeek || !End) return;
      const next = KeyTime(event.key, value, End, Step, LargeStep);
      if (next === null) return;

      event.preventDefault();
      pause();
      OnSeek(next);
    };

    return html`
      <div class="ct-timeline" role="group" ${attr("aria-label", Label)}>
        <button type="button" class="ct-timeline-play" ${attr("aria-label", action)} ${attr("title", action)} ${attr("disabled", !End || !OnPlay || (ended && !OnSeek))} ${CT.On("click", play)}>
          <span aria-hidden="true">${ended ? "↻" : Playing ? "❚❚" : "▶"}</span>
        </button>
        <div class="ct-timeline-bar">
          <input
            type="range"
            min="0"
            step="any"
            ${attr("max", End)}
            ${attr("value", value)}
            ${attr("disabled", !End || !OnSeek)}
            ${attr("aria-label", Label)}
            ${attr("aria-valuetext", current)}
            ${attr("aria-describedby", marks.length ? this._marksId : null)}
            ${CT.On("pointerdown", (event) => {
              if (event.button === 0 && event.isPrimary !== false && End && OnSeek) pause();
            })}
            ${CT.On("input", input)}
            ${CT.On("keydown", keyDown)}
          />
          <span class="ct-timeline-marks" aria-hidden="true"> ${marks.map((mark) => html`<span ${attr("title", mark.Text)} ${attr("data-tone", mark.Tone)} ${attr("style", { left: `${mark.Position}%` })}></span>`)} </span>
          <span hidden ${attr("id", this._marksId)}>${marks.map((mark) => mark.Text).join(". ")}</span>
        </div>
        <span class="ct-timeline-time">${current}<span class="ct-muted"> / ${duration}</span></span>
        ${this.RenderSpeed(Speeds, Speed, OnSpeed)}
      </div>
    `;
  }
}

export const Timeline = (options = {}) => CreateComponent(TimelineComponent, options);
