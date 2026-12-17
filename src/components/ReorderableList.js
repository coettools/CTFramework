import { CT } from "../CTFramework.js";
import { Guid } from "../utils/Guid.js";
import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";
import { ReorderDrag } from "./ReorderDrag.js";

const html = CT.Html;
const IsText = (value) => typeof value === "string" && value.trim().length > 0;

const Validate = ({ Label, Items = [], OnMove, Disabled = false }) => {
  if (!IsText(Label)) throw new TypeError("ReorderableList requires a non-empty Label.");
  if (!Array.isArray(Items)) throw new TypeError("ReorderableList Items must be an array.");
  if (typeof Disabled !== "boolean") throw new TypeError("ReorderableList Disabled must be a boolean.");
  if (typeof OnMove !== "function") throw new TypeError("ReorderableList requires an OnMove callback.");
  const ids = new Set();
  for (const item of Items) {
    if (!IsText(item?.Id) && !Number.isFinite(item?.Id)) throw new TypeError("ReorderableList items require a string or finite number Id.");
    if (ids.has(item.Id)) throw new TypeError("ReorderableList item Id must be unique.");
    if (!IsText(item.Label)) throw new TypeError("ReorderableList items require a non-empty Label.");
    ids.add(item.Id);
  }
};

export class ReorderableListComponent extends Component {
  constructor(props) {
    super(props);
    this._id = "ct-reorderable-" + Guid();
    this._move = null;
    this._drag = null;
  }

  get Rows() {
    return this.vnode.dom.firstElementChild.children;
  }

  ComponentOnUpdate(previous) {
    if (!this._move && !this._drag) return;
    const items = this.props.Items ?? [];
    if (this.props.Disabled || previous.Items.length !== items.length || items.some((item, index) => item.Id !== previous.Items[index].Id)) this.Finish(false);
  }

  ComponentOnUnmount() {
    this._drag?.Dispose();
    cancelAnimationFrame(this._dropFrame);
  }

  Announce(message) {
    this.vnode.dom.lastElementChild.textContent = message;
  }

  Start(index, handle) {
    cancelAnimationFrame(this._dropFrame);
    const { Items } = this.props;
    const { Id, Label } = Items[index];
    this._move = { Id, Label, From: index, To: index, Handle: handle };
    handle.focus({ preventScroll: true });
    handle.parentElement.setAttribute("data-moving", "");
    this.Announce(`Picked up ${Label}, ${index + 1} of ${Items.length}.`);
  }

  Place(index) {
    const move = this._move;
    const rows = this.Rows;
    const to = Math.max(0, Math.min(index, rows.length - 1));
    if (move.To === to) return;
    rows[move.To].removeAttribute("data-placement");
    move.To = to;
    if (to !== move.From) rows[to].setAttribute("data-placement", to < move.From ? "before" : "after");
    if (!this._drag) rows[to].scrollIntoView({ block: "nearest", inline: "nearest" });
    this.Announce(`${move.Label}, place ${to + 1} of ${rows.length}.`);
  }

  Track(y) {
    const { From } = this._move;
    let to = 0;
    const rows = this.Rows;
    for (let index = 0; index < rows.length; index++) {
      if (index === From) continue;
      const bounds = rows[index].getBoundingClientRect();
      if (y < bounds.top + bounds.height / 2) break;
      to++;
    }

    this.Place(to);
  }

  Finish(drop) {
    this._drag?.Dispose();
    this._drag = null;
    if (!this._move) return;
    const { Id, Label, From, To, Handle } = this._move;
    this._move = null;
    Handle.parentElement?.removeAttribute("data-moving");
    for (const row of this.Rows) row.removeAttribute("data-placement");
    if (!drop || From === To) {
      this.Announce(drop ? `${Label} stayed in place ${From + 1}.` : `Move cancelled for ${Label}.`);
      if (Handle.isConnected && Handle === Handle.ownerDocument.activeElement) Handle.scrollIntoView({ block: "nearest" });

      return;
    }

    this.props.OnMove(Id, To);
    // Let the owner render its order before reporting the actual position.
    this._dropFrame = requestAnimationFrame(() => {
      if (this.__disposed || !Handle.isConnected) return;
      const at = this.props.Items.findIndex((item) => item.Id === Id);
      if (at < 0) return;
      const document = Handle.ownerDocument;
      if (document.activeElement === document.body || document.activeElement === Handle) {
        Handle.focus({ preventScroll: true });
        Handle.scrollIntoView({ block: "nearest", inline: "nearest" });
      }

      const action = at === From ? "stayed in" : "moved to";
      this.Announce(`${Label} ${action} place ${at + 1} of ${this.props.Items.length}.`);
    });
  }

  PointerDown(event, index) {
    if (event.button !== 0 || !event.isPrimary || this.props.Disabled || this._drag) return;
    if (this._move) this.Finish(false);
    const handle = event.currentTarget;
    this._drag = new ReorderDrag(handle, event, {
      Start: () => this.Start(index, handle),
      Move: (y) => this.Track(y),
      End: (drop) => this.Finish(drop),
    });
  }

  KeyDown(event, index) {
    if (this.props.Disabled || this._drag || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    const key = event.key;
    const toggle = key === " " || key === "Enter";
    if (!toggle && (!this._move || !["ArrowUp", "ArrowDown", "Home", "End", "Escape"].includes(key))) return;
    event.preventDefault();
    event.stopPropagation();
    if (toggle) {
      if (event.repeat) return;
      if (this._move) this.Finish(true);
      else this.Start(index, event.currentTarget);

      return;
    }
    if (key === "Escape") return this.Finish(false);
    if (key === "Home") return this.Place(0);
    if (key === "End") return this.Place(this.props.Items.length - 1);
    this.Place(this._move.To + (key === "ArrowUp" ? -1 : 1));
  }

  RenderHandle(item, index, count) {
    const description = this._id + "-" + index;

    return html`<button
      type="button"
      class="ct-reorderable-handle ct-button-secondary"
      ${CT.Attr("aria-label", "Move " + item.Label)}
      ${CT.Attr("aria-describedby", description)}
      ${CT.Attr("disabled", this.props.Disabled)}
      ${CT.On("pointerdown", (event) => this.PointerDown(event, index))}
      ${CT.On("keydown", (event) => this.KeyDown(event, index))}
      ${CT.On("blur", () => {
        if (!this._drag && this._move) this.Finish(false);
      })}
    >
      <span class="ct-reorderable-description" ${CT.Attr("id", description)}>${index + 1} of ${count}. Hold to drag or press Space to pick up. Use the arrow keys to move, Space to drop or Escape to cancel.</span>
    </button>`;
  }

  Render() {
    const { Label, Items = [] } = this.props;

    return html`<div class="ct-reorderable-list">
      <ol ${CT.Attr("aria-label", Label)}>
        ${Items.map((item, index) => ({
          ...html`<li class="ct-reorderable-row">
            ${Items.length > 1 ? this.RenderHandle(item, index, Items.length) : null}
            <div class="ct-reorderable-content">${item.Content}</div>
          </li>`,
          key: item.Id,
        }))}
      </ol>
      <div class="ct-reorderable-status" role="status" aria-live="polite" aria-atomic="true"></div>
    </div>`;
  }
}

export const ReorderableList = (options = {}) => {
  Validate(options);

  return CreateComponent(ReorderableListComponent, options);
};
