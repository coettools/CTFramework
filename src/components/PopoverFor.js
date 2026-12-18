import { CT } from "../CTFramework.js";
import { CreateComponent } from "./ComponentFactory.js";
import { PopoverComponent } from "./Popover.js";
import { PopoverTriggerAttributes } from "../utils/PopoverTrigger.js";

const html = CT.Html;

export class PopoverForComponent extends PopoverComponent {
  ComponentOnMount() {
    this._panel = this.vnode.dom;
    this._events = new AbortController();
    const options = { capture: true, signal: this._events.signal };

    document.addEventListener("pointerover", (event) => this.Over(event), options);
    document.addEventListener("pointerout", (event) => this.Out(event), options);
    document.addEventListener("pointerdown", (event) => this.Down(event), options);
    document.addEventListener("pointercancel", () => this.CancelPointer(), options);
    document.addEventListener("click", (event) => this.Click(event), options);
    document.addEventListener("focusin", (event) => this.Focus(event), options);
    document.addEventListener("focusout", (event) => this.Blur(event), options);
    document.addEventListener("keydown", (event) => this.KeyDown(event), options);
    document.addEventListener("scroll", (event) => this.Scroll(event), options);
    this._panel.addEventListener("toggle", () => this.SyncNative(), { signal: this._events.signal });
  }

  ComponentOnUpdate(previous) {
    if (previous.Selector !== this.props.Selector) this.Close(false);
    super.ComponentOnUpdate(previous);
  }

  Match(target) {
    if (this._panel.contains(target)) return null;

    return target.closest?.(this.props.Selector);
  }

  Select(target, reset = false) {
    if (this._host === target && !reset) return;
    this.Close(false);
    this._host = target;
    this._attributes = new PopoverTriggerAttributes(target);
  }

  get HasTrigger() {
    return this._host?.isConnected && this._host.matches(this.props.Selector);
  }

  Over(event) {
    if (!this.IsHover || event.pointerType === "touch") return;
    if (this._panel.contains(event.target)) {
      if (!this._panel.contains(event.relatedTarget)) this.PointerEnter(event);

      return;
    }

    const target = this.Match(event.target);
    if (!target || target.contains(event.relatedTarget)) return;

    const delay = this.state.Open ? 0 : this.props.Delay;
    this.Select(target);
    this.PointerEnter(event, delay);
  }

  Out(event) {
    if (!this.IsHover || !this._host || event.pointerType === "touch") return;
    const from = this._panel.contains(event.target) ? this._panel : this._host;
    if (!from.contains(event.target) || from.contains(event.relatedTarget)) return;
    this.PointerLeave(event);
    if (!this.state.Open) this.Close(false);
  }

  ResetPointer() {
    this._pointerFocus = false;
    this._firstTouch = false;
  }

  CancelPointer() {
    if (this.state.Open) this.ResetPointer();
    else this.Close(false);
  }

  Down(event) {
    const target = this.Match(event.target);
    if (!target) {
      if (!this.state.Open) this.Close(false);

      return;
    }

    const touch = event.pointerType === "touch";
    const follow = touch && this.props.Touch === "follow";
    this.Select(target, follow);
    this._pointerFocus = true;
    this._firstTouch = follow || (this.IsHover && touch && !this.state.Open);
  }

  Click(event) {
    const target = this.Match(event.target);
    if (!target) {
      if (!this.state.Open) this.Close(false);

      return;
    }

    this.Select(target);
    // A tap can dispatch a MouseEvent click without a pointerType.
    if (this.props.Touch === "follow" && (this._firstTouch || event.pointerType === "touch")) return this.Close(false);
    if (this.IsHover && event.pointerType === "touch" && !this.state.Open) this._firstTouch = true;
    this.Activate(event);
  }

  Focus(event) {
    if (!this.IsHover || this._returningFocus) return;
    const target = this.Match(event.target);
    if (target) this.Select(target);
    else if (!this._host || !this._panel.contains(event.target)) return;
    this.FocusIn(event);
  }

  Blur(event) {
    if (this._host && (this._host.contains(event.target) || this._panel.contains(event.target))) this.FocusOut(event);
  }

  KeyDown(event) {
    this.ResetPointer();
    if (event.key === "Escape" && !this.state.Open) this.Close(false);
  }

  Scroll(event) {
    if (this._host && !this._panel.contains(event.target)) this.Close(false);
  }

  Show() {
    if (!this._host || this.state.Open) return;
    if (!this.HasTrigger) return this.Close(false);

    this._content = this.props.Content(this._host);
    if (this._content == null || !this.HasTrigger) return this.Close(false);
    super.Show();
  }

  SyncTrigger() {
    if (!this.state.Open) return;
    if (!this.HasTrigger) return this.Close(false);
    if (this.IsHover) this._attributes.Set("aria-describedby", this._id, true);
    else {
      this._attributes.Set("aria-controls", this._id, true);
      this._attributes.Set("aria-expanded", "true");
      this._attributes.Set("aria-haspopup", "dialog");
    }
  }

  StartTracking() {
    super.StartTracking();
    // A page can replace the active link without sending blur or pointerout.
    this._observer = new MutationObserver(() => this.SyncTrigger());
    this._observer.observe(document, { childList: true, subtree: true });
    this._observer.observe(this._host, { attributes: true });
  }

  Close(returnFocus) {
    this._observer?.disconnect();
    super.Close(returnFocus);
    this._attributes?.Release();
    this._attributes = null;
    this._content = null;
    this._host = null;
    this._hovered = false;
    this.ResetPointer();
  }

  Render() {
    const { Selector, Content, Delay, Touch = "preview", Label = "Details" } = this.props;
    if (typeof Selector !== "string" || !Selector.trim()) throw new TypeError("PopoverFor Selector must be a non-empty CSS selector.");
    if (typeof Content !== "function") throw new TypeError("PopoverFor Content must be a function.");
    if (Delay !== undefined && (!Number.isFinite(Delay) || Delay < 0)) throw new TypeError("PopoverFor Delay must be a finite, non-negative number of milliseconds.");
    if (!["preview", "follow"].includes(Touch)) throw new TypeError('PopoverFor Touch must be "preview" or "follow".');

    globalThis.document?.documentElement?.matches(Selector);
    this.ValidateOptions();

    return html`<span
      class="ct-popover-panel"
      popover="manual"
      ${CT.Attr("id", this._id)}
      ${CT.Attr("role", this.IsHover ? "tooltip" : "dialog")}
      ${CT.Attr("aria-label", this.IsHover ? null : Label)}
      ${CT.Attr("tabindex", this.IsHover ? null : "-1")}
    >
      ${this.RenderContent(this._content)}
    </span>`;
  }
}

export const PopoverFor = (options = {}) => CreateComponent(PopoverForComponent, options);
