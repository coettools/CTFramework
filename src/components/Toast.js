import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";
import { CT } from "../CTFramework.js";

const html = CT.Html;

export class ToastComponent extends Component {
  constructor(props) {
    super(props);

    this.state = { IsVisible: true };
    this._timer = null;
    this._remaining = null;
    this._hovered = false;
    this._focused = false;
  }

  ComponentOnMount() {
    this.Restart();
  }

  ComponentOnUpdate(previous, previousState) {
    const { Visible = true, Message, Duration } = this.props;
    const replaced = previous.Message !== Message || previous.Visible === false;

    if (Visible && replaced && !this.state.IsVisible) {
      this.SetState({ IsVisible: true });

      return;
    }

    if (!Visible || !this.state.IsVisible || replaced || previous.Duration !== Duration || !previousState.IsVisible) {
      this.Restart();
    }
  }

  ComponentOnUnmount() {
    this.Stop();
  }

  Close() {
    this.Stop();
    this.props.OnClose?.();
    this.SetState({ IsVisible: false });
  }

  Stop() {
    if (this._timer !== null) clearTimeout(this._timer);
    this._timer = null;
    this._remaining = null;
  }

  Restart() {
    this.Stop();
    const { Duration, Visible = true } = this.props;
    if (!Visible || !this.state.IsVisible) {
      this._hovered = false;
      this._focused = false;

      return;
    }

    if (Number.isFinite(Duration) && Duration > 0) {
      this._remaining = Duration;
      this.SyncTimer();
    }
  }

  SyncTimer() {
    if (this._remaining === null) return;
    if (this._hovered || this._focused) {
      if (this._timer !== null) {
        clearTimeout(this._timer);
        this._timer = null;
        this._remaining = Math.max(0, this._deadline - Date.now());
      }

      return;
    }

    if (this._timer !== null) return;
    this._deadline = Date.now() + this._remaining;
    this._timer = setTimeout(() => {
      this._timer = null;
      this.Close();
    }, this._remaining);
  }

  Hover(hovered) {
    this._hovered = hovered;
    this.SyncTimer();
  }

  Focus(focused) {
    this._focused = focused;
    this.SyncTimer();
  }

  Render() {
    const { Actions = [], Message = "", Title = "", Type = "info", Visible = true } = this.props;
    const shown = Visible && this.state.IsVisible;

    return html`
      <section
        ${CT.Attr("className", shown ? `ct-toast ct-toast-${Type}` : "ct-toast-idle")}
        ${CT.On("pointerenter", () => this.Hover(true))}
        ${CT.On("pointerleave", () => this.Hover(false))}
        ${CT.On("focusin", () => this.Focus(true))}
        ${CT.On("focusout", (event) => this.Focus(event.currentTarget.contains(event.relatedTarget)))}
      >
        <div role="status" aria-live="polite">${shown && Title ? html`<strong>${Title}</strong>` : null} ${shown ? html`<span>${Message}</span>` : null}</div>
        ${shown ? Actions.map((action) => html`<button type="button" class="ct-button-secondary" ${CT.On("click", action.OnClick)}>${action.Label}</button>`) : null}
        ${shown ? html`<button type="button" class="ct-button-secondary" aria-label="Close notification" ${CT.On("click", () => this.Close())}>Close</button>` : null}
      </section>
    `;
  }
}

export const Toast = (options = {}) => CreateComponent(ToastComponent, options);
