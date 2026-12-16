import { CT } from "../CTFramework.js";
import { CreateComponent } from "./ComponentFactory.js";
import { DialogComponent } from "./Dialog.js";
import { SearchPanel, ValidateSearchOptions } from "./SearchPanel.js";

const html = CT.Html;

export class SearchDialogComponent extends DialogComponent {
  constructor(props) {
    super(props);
    this._query = props.DefaultQuery ?? "";
  }

  ComponentOnUnmount() {
    this._viewportEvents?.abort();
    super.ComponentOnUnmount();
  }

  SyncModal() {
    const opening = this.props.Open && !this.vnode?.dom?.open;
    super.SyncModal();
    if (!this._dialog?.open) {
      this._viewportEvents?.abort();

      return;
    }
    if (!opening) return;

    const input = this._dialog.querySelector(".ct-search-field input");
    input.focus();
    input.select();

    // On a phone the software keyboard can shrink only the visual viewport.
    const viewport = this._dialog.ownerDocument.defaultView.visualViewport;
    if (!viewport) return;
    this._viewportEvents = new AbortController();
    const { signal } = this._viewportEvents;
    const Fit = () => {
      this._dialog.style.setProperty("--_ct-search-height", `${viewport.height}px`);
      this._dialog.style.setProperty("--_ct-search-top", `${viewport.offsetTop}px`);
    };

    viewport.addEventListener("resize", Fit, { signal });
    viewport.addEventListener("scroll", Fit, { signal });
    Fit();
  }

  Render() {
    const { Open, Label, OnQueryChange } = this.props;

    return html`<dialog
      class="ct-dialog-backdrop ct-search-dialog"
      ${CT.Attr("aria-label", Label)}
      ${CT.On("click", (event) => {
        if (event.target === event.currentTarget) this.Close();
      })}
    >
      ${Open
        ? html`<section class="ct-dialog">
            ${SearchPanel({
              ...this.props,
              DefaultQuery: this._query,
              OnQueryChange: (text) => {
                this._query = text;
                OnQueryChange?.(text);
              },
              CloseSearch: () => this.Close(),
            })}
          </section>`
        : null}
    </dialog>`;
  }
}

export const SearchDialog = (options = {}) => {
  ValidateSearchOptions(options);
  if (options.Open !== undefined && typeof options.Open !== "boolean") throw new TypeError("SearchDialog Open must be a boolean.");
  if (options.OnClose !== undefined && typeof options.OnClose !== "function") throw new TypeError("SearchDialog OnClose must be a function.");

  return CreateComponent(SearchDialogComponent, options);
};
