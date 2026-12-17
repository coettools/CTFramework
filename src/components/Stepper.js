import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";
import { CT } from "../CTFramework.js";
import { Guid } from "../utils/Guid.js";
import { AddStepperValue, ParseStepperDraft, ReadStepperNumbers, SnapStepperValue } from "../utils/StepperNumbers.js";

const html = CT.Html;

export class StepperComponent extends Component {
  constructor(props = {}) {
    super(props);
    this._id = `ct-stepper-${Guid()}`;
    this._input = null;
    this._draft = null;
    this._draftOptions = null;
    this._hold = null;
    this._holdTimer = null;
    this._pointerClick = false;
    this._composing = false;
    this._onCompositionStart = () => {
      this._composing = true;
    };

    this._onCompositionEnd = (event) => {
      this._composing = false;
      this.HandleInput(event);
    };
  }

  ComponentOnMount() {
    this.SyncDom();
  }

  ComponentOnUpdate() {
    if (this.props.Disabled) this.StopHold();
    queueMicrotask(() => this.SyncDom());
  }

  ComponentOnUnmount() {
    this.StopHold();
    this.DetachInput();
    this._draft = null;
    this._draftOptions = null;
  }

  GetOptions() {
    const options = ReadStepperNumbers(this.props);
    if (this._draftOptions && (this.props.Disabled || Object.keys(options).some((key) => options[key] !== this._draftOptions[key]))) {
      this._draft = null;
      this._draftOptions = null;
    }

    return options;
  }

  SyncDom() {
    if (this.__disposed) return;
    const input = this.vnode?.dom?.querySelector(".ct-stepper-input");
    if (!input?.isConnected) return;
    if (this._input !== input) {
      this.DetachInput();
      this._input = input;
      input.addEventListener("compositionstart", this._onCompositionStart);
      input.addEventListener("compositionend", this._onCompositionEnd);
    }

    const options = this.GetOptions();
    const text = this._draft ?? String(options.Value);
    if (input.value !== text) input.value = text;
    if (this.props.Disabled || (this._hold && !this.CanStep(this._hold.direction))) this.StopHold();
  }

  DetachInput() {
    this._input?.removeEventListener("compositionstart", this._onCompositionStart);
    this._input?.removeEventListener("compositionend", this._onCompositionEnd);
    this._input = null;
    this._composing = false;
  }

  HandleInput(event) {
    if (this.props.Disabled) return;
    this._draftOptions = this.GetOptions();
    this._draft = event.currentTarget.value;
  }

  Propose(value) {
    if (this.props.Disabled || this.__disposed) return;
    const options = this.GetOptions();
    const next = SnapStepperValue(value, options);
    this._draft = null;
    this._draftOptions = null;
    if (next !== options.Value) this.props.OnChange?.(next);
    this.SyncDom();
    this.ForceUpdate();
  }

  Commit(event) {
    if (this._composing || event?.isComposing || this.props.Disabled) return;
    const options = this.GetOptions();
    // Reading the tracked draft avoids committing stale DOM text after an external Value change.
    const value = this._draft === null ? options.Value : ParseStepperDraft(this._draft);
    this.Propose(value ?? options.Value);
    if (event?.currentTarget) event.currentTarget.value = String(this.GetOptions().Value);
  }

  CanStep(direction) {
    if (this.props.Disabled || this.__disposed) return false;
    const options = this.GetOptions();

    return direction < 0 ? options.Value > options.Min : options.Value < options.Max;
  }

  StepBy(direction, large = false) {
    if (!this.CanStep(direction)) return;
    const options = this.GetOptions();
    this.Propose(AddStepperValue(options.Value, direction * (large ? options.LargeStep : options.Step), options));
  }

  HandleKeyDown(event) {
    if (this.props.Disabled || this._composing || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const options = this.GetOptions();
    switch (event.key) {
      case "Enter":
        event.preventDefault();
        this.Commit(event);
        break;
      case "ArrowUp":
      case "ArrowDown":
      case "PageUp":
      case "PageDown":
        event.preventDefault();
        this.StepBy(event.key.endsWith("Up") ? 1 : -1, event.key.startsWith("Page"));
        break;
      case "Home":
      case "End":
        event.preventDefault();
        this.Propose(event.key === "Home" ? options.Min : options.Max);
        break;
    }
  }

  HandlePointerDown(event, direction) {
    if (event.button !== 0 || event.isPrimary === false || !this.CanStep(direction)) return;
    this.StopHold();
    event.preventDefault();
    this._pointerClick = true;
    this._input?.focus({ preventScroll: true });

    const button = event.currentTarget;
    const document = button.ownerDocument;
    const window = document.defaultView;
    const stop = () => this.StopHold();
    const release = (released) => {
      if (released.pointerId === event.pointerId) this.StopHold();
    };

    const visibility = () => {
      if (document.hidden) this.StopHold();
    };

    const move = (moved) => {
      if (moved.pointerId !== event.pointerId) return;
      const bounds = button.getBoundingClientRect();
      if (moved.clientX < bounds.left || moved.clientX > bounds.right || moved.clientY < bounds.top || moved.clientY > bounds.bottom) this.StopHold();
    };

    this._hold = { direction, button, document, window, stop, release, visibility, move };
    document.addEventListener("pointerup", release, true);
    document.addEventListener("pointercancel", release, true);
    document.addEventListener("pointermove", move, true);
    document.addEventListener("visibilitychange", visibility);
    window?.addEventListener("blur", stop);
    button.addEventListener("pointerleave", stop);
    button.addEventListener("lostpointercapture", stop);

    try {
      this.StepBy(direction);
      if (this._hold && this.CanStep(direction)) this._holdTimer = setTimeout(() => this.RepeatHold(), 400);
      else this.StopHold();
    } catch (error) {
      this.StopHold();
      throw error;
    }
  }

  RepeatHold() {
    this._holdTimer = null;
    const hold = this._hold;
    if (!hold || !hold.button.isConnected || !this.CanStep(hold.direction)) {
      this.StopHold();

      return;
    }

    try {
      this.StepBy(hold.direction);
      if (this._hold === hold && this.CanStep(hold.direction)) this._holdTimer = setTimeout(() => this.RepeatHold(), 80);
      else this.StopHold();
    } catch (error) {
      this.StopHold();
      throw error;
    }
  }

  StopHold() {
    clearTimeout(this._holdTimer);
    this._holdTimer = null;
    const hold = this._hold;
    this._hold = null;
    if (!hold) return;
    hold.document.removeEventListener("pointerup", hold.release, true);
    hold.document.removeEventListener("pointercancel", hold.release, true);
    hold.document.removeEventListener("pointermove", hold.move, true);
    hold.document.removeEventListener("visibilitychange", hold.visibility);
    hold.window?.removeEventListener("blur", hold.stop);
    hold.button.removeEventListener("pointerleave", hold.stop);
    hold.button.removeEventListener("lostpointercapture", hold.stop);
  }

  HandleClick(event, direction) {
    if (this._pointerClick && event.detail !== 0) {
      this._pointerClick = false;

      return;
    }

    this._pointerClick = false;
    this._input?.focus({ preventScroll: true });
    this.StepBy(direction);
  }

  Render() {
    const { Label, Id = this._id, Description = "", Disabled = false, Format = String, OnChange } = this.props;
    if (typeof Label !== "string" || !Label.trim()) throw new TypeError("Stepper Label must be a non-empty string.");
    if (typeof Format !== "function") throw new TypeError("Stepper Format must be a function.");
    if (OnChange !== undefined && typeof OnChange !== "function") throw new TypeError("Stepper OnChange must be a function.");
    const { Min, Max, Step, Value } = this.GetOptions();
    const descriptionId = Description ? `${Id}-description` : null;

    return html`
      <div class="ct-stepper" ${CT.Attr("data-disabled", Disabled ? "true" : null)} ${CT.Attr("data-hide-label", this.props.HideLabel ? "true" : null)}>
        <label class="ct-stepper-label" ${CT.Attr("for", Id)}>${Label}</label>
        <div class="ct-stepper-control">
          <button
            type="button"
            class="ct-stepper-button"
            tabindex="-1"
            ${CT.Attr("aria-label", `Decrease ${Label}`)}
            ${CT.Attr("disabled", Disabled || Value <= Min)}
            ${CT.On("pointerdown", (event) => this.HandlePointerDown(event, -1))}
            ${CT.On("click", (event) => this.HandleClick(event, -1))}
          >
            −
          </button>
          <input
            type="text"
            class="ct-stepper-input"
            role="spinbutton"
            ${CT.Attr("inputmode", Number.isInteger(Step) && Number.isInteger(Min) && Number.isInteger(Max) ? "numeric" : "decimal")}
            ${CT.Attr("id", Id)}
            ${CT.Attr("value", this._draft ?? String(Value))}
            ${CT.Attr("aria-valuenow", Value)}
            ${CT.Attr("aria-valuemin", Min)}
            ${CT.Attr("aria-valuemax", Max)}
            ${CT.Attr("aria-valuetext", Format(Value))}
            ${CT.Attr("aria-describedby", descriptionId)}
            ${CT.Attr("disabled", Disabled)}
            ${CT.On("input", (event) => this.HandleInput(event))}
            ${CT.On("change", (event) => this.Commit(event))}
            ${CT.On("blur", (event) => {
              this.StopHold();
              this.Commit(event);
            })}
            ${CT.On("keydown", (event) => this.HandleKeyDown(event))}
          />
          <button
            type="button"
            class="ct-stepper-button"
            tabindex="-1"
            ${CT.Attr("aria-label", `Increase ${Label}`)}
            ${CT.Attr("disabled", Disabled || Value >= Max)}
            ${CT.On("pointerdown", (event) => this.HandlePointerDown(event, 1))}
            ${CT.On("click", (event) => this.HandleClick(event, 1))}
          >
            +
          </button>
        </div>
        ${Description ? html`<p class="ct-stepper-description ct-muted" ${CT.Attr("id", descriptionId)}>${Description}</p>` : null}
      </div>
    `;
  }
}

export const Stepper = (options = {}) => CreateComponent(StepperComponent, options);
