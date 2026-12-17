import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";
import { CT } from "../CTFramework.js";
import { IsOptionContent } from "../utils/ComboboxContent.js";
import { Guid } from "../utils/Guid.js";

const html = CT.Html;
const LineText = (text) => text.replace(/\r\n?/g, "\n");
const Words = (text) => text.trim().replace(/\s+/g, " ");

const ReadQuery = (area, trigger, minQuery) => {
  if (trigger === null) {
    const query = area.value.trim();

    return [...query].length >= minQuery ? { query, start: 0, end: area.value.length } : null;
  }

  const end = area.selectionStart;
  if (end !== area.selectionEnd) return null;

  // Offsets in the textarea are UTF-16 units. A query can contain 40 supplementary characters.
  const prefix = area.value.slice(Math.max(0, end - trigger.length - 80), end);
  const start = prefix.lastIndexOf(trigger);
  if (start < 0) return null;

  const query = prefix.slice(start + trigger.length);
  if (/[\r\n]/.test(query) || [...query].length > 40 || [...query.trim()].length < minQuery) return null;

  return { query, start: end - prefix.length + start, end };
};

const ReplaceQuery = (area, { start, end }, text) => {
  // The browser's editing command can keep the replacement in the native undo history.
  const before = area.value;
  area.setSelectionRange(start, end);

  try {
    area.ownerDocument.execCommand?.("insertText", false, text);
  } catch {
    // Some documents disallow editing commands even for a focused native field.
  }

  if (area.value === before) area.setRangeText(text, start, end, "end");
  const caret = start + text.length;
  if (area.selectionStart !== caret || area.selectionEnd !== caret) area.setSelectionRange(caret, caret);
};

export class SuggestingTextAreaComponent extends Component {
  constructor(props = {}) {
    super(props);
    this._id = `ct-suggesting-text-area-${Guid()}`;
    this._given = "";
    this._draft = "";
    this._editProps = null;
    this._offer = null;
    this._composing = false;
    this._inserting = false;
  }

  ComponentOnMount() {
    this._area = this.vnode.dom.querySelector("textarea");
    this._listeners = new AbortController();
    const { signal } = this._listeners;

    // Handle Tab before a containing dialog moves focus.
    this._area.addEventListener("keydown", (event) => this.HandleKeyDown(event), { signal });
    this._area.addEventListener(
      "compositionstart",
      () => {
        this._composing = true;
        this.Close();
      },
      { signal },
    );
    this._area.addEventListener(
      "compositionend",
      (event) => {
        this._composing = false;
        this.HandleInput(event);
      },
      { signal },
    );
    this._area.addEventListener(
      "selectionchange",
      () => {
        if (this._offer && !this.IsCurrent()) this.Suggest();
      },
      { signal },
    );
  }

  ComponentOnUpdate() {
    if (!this._reveal) return;
    this._reveal = false;
    const list = this.vnode.dom.querySelector(".ct-suggesting-text-area-list");
    if (!list) return;
    const selected = list.querySelector('[aria-selected="true"]');
    if (!selected) {
      list.scrollTop = 0;

      return;
    }

    const row = selected.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    if (row.top < bounds.top) list.scrollTop += row.top - bounds.top;
    else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom;
  }

  ComponentOnUnmount() {
    this._listeners?.abort();
    this._area = null;
  }

  TakeValue(value) {
    // Keep the native draft across parent echoes, including trimmed trailing lines.
    // Once acknowledged, a different parent value is an external edit.
    if (value !== this._given) {
      if (value !== this._draft && (!this._editProps || Words(value) !== Words(this._draft))) {
        this._draft = value;
        this._offer = null;
      }

      this._given = value;
    }

    // A local redraw (e.g. closing the list) can run before the parent renders.
    if (this.props !== this._editProps) this._editProps = null;
  }

  Close() {
    if (!this._offer) return;
    this._offer = null;
    this.ForceUpdate();
  }

  IsCurrent() {
    if (this._area.value !== this._draft) return false;

    return this._offer.trigger === null || (this._area.selectionStart === this._offer.end && this._area.selectionEnd === this._offer.end);
  }

  Suggest() {
    const area = this._area;
    const { Trigger: trigger = "@", MinQuery: minQuery = 1 } = this.props;
    const range = !this._composing && !this.props.Disabled && area.ownerDocument.activeElement === area && ReadQuery(area, trigger, minQuery);
    if (!range) return this.Close();

    const options = this.props.Find(range.query);
    if (!Array.isArray(options)) throw new TypeError("SuggestingTextArea Find must return an array.");
    this._offer = { ...range, trigger, minQuery, options, active: trigger === null ? -1 : 0 };
    this._reveal = true;
    this.ForceUpdate();
  }

  HandleInput(event) {
    if (this._inserting || this.props.Disabled || this._composing || event.isComposing) return;
    const text = event.currentTarget.value;
    if (text === this._draft) return;
    this._draft = text;
    this._editProps = this.props;
    this.props.OnChange?.(text);
    this.Suggest();
  }

  Pick(offer, index) {
    const area = this._area;
    if (offer !== this._offer || this.props.Disabled || this._composing || !area || area.ownerDocument.activeElement !== area || !this.IsCurrent()) return;
    const option = offer.options[index];
    const text = this.props.Insert ? this.props.Insert(option) : option.Label;
    if (typeof text !== "string") throw new TypeError("SuggestingTextArea Insert must return a string.");

    this.Close();
    this._inserting = true;

    try {
      ReplaceQuery(area, offer, LineText(text));
    } finally {
      this._inserting = false;
    }

    this._draft = area.value;
    this._editProps = this.props;
    this.props.OnInsert?.(option);
    this.props.OnChange?.(this._draft);
  }

  HandleKeyDown(event) {
    const offer = this._offer;
    if (!offer?.options.length || this.props.Disabled || this._composing || event.isComposing || event.keyCode === 229) return;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!this.IsCurrent()) return this.Close();

    const key = event.key;
    if (!["ArrowUp", "ArrowDown", "Enter", "Tab", "Escape"].includes(key)) return;
    const insert = key === "Enter" || key === "Tab";
    if (insert && offer.active < 0) return;

    event.preventDefault();
    event.stopPropagation();

    if (key === "Escape") return this.Close();
    if (insert) return this.Pick(offer, offer.active);

    const count = offer.options.length;
    if (key === "ArrowUp") offer.active = offer.active <= 0 ? count - 1 : offer.active - 1;
    else offer.active = (offer.active + 1) % count;
    this._reveal = true;
    this.ForceUpdate();
  }

  RenderOption(offer, option, index) {
    const custom = this.props.RenderOption?.(option);
    const content = custom?.tag === "ct-template" && IsOptionContent(custom) ? custom : null;

    return html`<div
      class="ct-suggesting-text-area-option"
      role="option"
      ${CT.Attr("id", `${this._id}-option-${index}`)}
      ${CT.Attr("aria-selected", String(index === offer.active))}
      ${CT.Attr("aria-label", content ? option.Label : null)}
      ${CT.On("pointerdown", (event) => {
        if (event.button === 0) event.preventDefault();
      })}
      ${CT.On("click", () => this.Pick(offer, index))}
    >
      ${content ?? option.Label} ${!content && option.Description ? html`<span class="ct-suggesting-text-area-description">${option.Description}</span>` : null}
    </div>`;
  }

  Render() {
    const { Id = this._id, Label, Hint, Rows = 4, Required = false, Disabled = false, Value = "", Trigger = "@", MinQuery = 1, Find } = this.props;
    if (typeof Label !== "string" || !Label.trim()) throw new TypeError("SuggestingTextArea Label must be a non-empty string.");
    if (typeof Find !== "function") throw new TypeError("SuggestingTextArea Find must be a function.");
    if (Trigger !== null && (typeof Trigger !== "string" || !Trigger || /[\r\n]/.test(Trigger))) throw new TypeError("SuggestingTextArea Trigger must be null or a non-empty single line.");
    if (!Number.isSafeInteger(MinQuery) || MinQuery < 1) throw new RangeError("SuggestingTextArea MinQuery must be a positive integer.");

    this.TakeValue(LineText(Value));
    if (Disabled || this._offer?.trigger !== Trigger || this._offer?.minQuery !== MinQuery) this._offer = null;
    const offer = this._offer;
    const count = offer?.options.length;
    const labelId = `${this._id}-label`;
    const hintId = `${this._id}-hint`;
    const listId = `${this._id}-list`;

    return html`<div class="ct-suggesting-text-area">
      <label class="ct-suggesting-text-area-label" ${CT.Attr("id", labelId)} ${CT.Attr("htmlFor", Id)}>${Label}</label>
      ${Hint ? html`<div class="ct-suggesting-text-area-hint" ${CT.Attr("id", hintId)}>${Hint}</div>` : null}
      <textarea
        aria-autocomplete="list"
        aria-haspopup="listbox"
        ${CT.Attr("id", Id)}
        ${CT.Attr("rows", Rows)}
        ${CT.Attr("required", Required)}
        ${CT.Attr("disabled", Disabled)}
        ${CT.Attr("aria-describedby", Hint ? hintId : null)}
        ${CT.Attr("aria-controls", count ? listId : null)}
        ${CT.Attr("aria-activedescendant", count && offer.active >= 0 ? `${this._id}-option-${offer.active}` : null)}
        ${CT.Attr("value", this._draft)}
        ${CT.On("input", (event) => this.HandleInput(event))}
        ${CT.On("blur", () => this.Close())}
      ></textarea>
      ${count ? html`<div class="ct-suggesting-text-area-list" role="listbox" ${CT.Attr("id", listId)} ${CT.Attr("aria-labelledby", labelId)}>${offer.options.map((option, index) => this.RenderOption(offer, option, index))}</div>` : null}
      <span class="ct-suggesting-text-area-status" role="status" aria-atomic="true">${offer ? `${count} ${count === 1 ? "suggestion" : "suggestions"}` : ""}</span>
    </div>`;
  }
}

export const SuggestingTextArea = (options = {}) => CreateComponent(SuggestingTextAreaComponent, options);
