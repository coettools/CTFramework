import { CT } from "../CTFramework.js";
import { Guid } from "../utils/Guid.js";
import { IsPlainClick } from "../utils/Links.js";
import { ReadSearchResults } from "../utils/SearchResults.js";
import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";

const html = CT.Html;
const statusDelay = 500;
const failure = "Search failed. Change the search text to try again.";

export const ValidateSearchOptions = (props) => {
  if (typeof props.Label !== "string" || !props.Label.trim()) throw new TypeError("SearchPanel Label must be a non-empty string.");
  if (typeof props.Search !== "function") throw new TypeError("SearchPanel Search must be a function.");
  for (const name of ["Query", "DefaultQuery", "Placeholder"]) {
    if (props[name] !== undefined && typeof props[name] !== "string") throw new TypeError(`SearchPanel ${name} must be a string.`);
  }

  for (const name of ["OnSelect", "OnQueryChange", "Nothing"]) {
    if (props[name] !== undefined && typeof props[name] !== "function") throw new TypeError(`SearchPanel ${name} must be a function.`);
  }

  for (const name of ["Loading", "HideLabel"]) {
    if (props[name] !== undefined && typeof props[name] !== "boolean") throw new TypeError(`SearchPanel ${name} must be a boolean.`);
  }
};

const MarkLabel = ({ Label, Match }) => {
  if (!Match?.length) return Label;
  const parts = [];
  let offset = 0;
  for (const [start, end] of Match) {
    if (start > offset) parts.push(Label.slice(offset, start));
    parts.push(html`<strong>${Label.slice(start, end)}</strong>`);
    offset = end;
  }

  if (offset < Label.length) parts.push(Label.slice(offset));

  return parts;
};

// Start may itself be a managed view. Leave it mounted while the app supplies the same content.
class SearchStart extends Component {
  ShouldComponentUpdate(next) {
    return next.Content !== this.props.Content;
  }

  Render() {
    return html`<div class="ct-search-start">${this.props.Content}</div>`;
  }
}

export class SearchPanelComponent extends Component {
  constructor(props) {
    super(props);
    this.state = { Query: props.DefaultQuery ?? "" };
    this._id = `ct-search-${Guid()}`;
    this._results = ReadSearchResults([]);
    this._active = -1;
    this._request = 0;
  }

  ComponentOnMount() {
    this.SyncPanel();
  }

  ComponentOnUpdate() {
    this.SyncPanel();
  }

  ComponentOnUnmount() {
    this._request++;
    this._enter = null;
    clearTimeout(this._timer);
  }

  SyncPanel() {
    const root = this.vnode.dom;
    if (this._reveal) {
      this._reveal = false;
      const list = root.querySelector(".ct-search-results");
      if (this._active <= 0) list.scrollTop = 0;
      else {
        const row = list.querySelector('[aria-selected="true"]').getBoundingClientRect();
        const box = list.getBoundingClientRect();
        if (row.top < box.top) list.scrollTop += row.top - box.top;
        else if (row.bottom > box.bottom) list.scrollTop += row.bottom - box.bottom;
      }
    }

    const count = this._results.total;
    const message = this._failed ? failure : this._pending ? "Searching…" : `${count} ${count === 1 ? "result" : "results"}`;
    if (this._statusQuery === this._query && this._message === message) return;
    this._statusQuery = this._query;
    this._message = message;
    clearTimeout(this._timer);
    const status = root.querySelector(".ct-search-status");
    status.textContent = "";
    if (this._query.trim()) {
      this._timer = setTimeout(() => {
        status.textContent = message;
      }, statusDelay);
    }
  }

  GetQuery() {
    return this.props.Query ?? this.state.Query;
  }

  ChangeQuery(text) {
    if (text === this.GetQuery()) return;
    this._enter = null;
    if (this.props.Query === undefined) this.SetState({ Query: text });
    this.props.OnQueryChange?.(text);
  }

  SetResults(groups) {
    const active = this._results.items[this._active]?.Id;
    this._results = ReadSearchResults(groups);
    this._active = this._results.items.findIndex((item) => item.Id === active);
    if (this._active < 0 && this._results.items.length) this._active = 0;
    this._reveal = true;
    this._pending = false;
    if (this._enter) {
      const event = this._enter;
      this._enter = null;
      const request = this._request;
      queueMicrotask(() => {
        if (this._request === request) this.OpenActive(event);
      });
    }
  }

  Prepare(query) {
    const { Search, Loading = false } = this.props;
    if (this._query === query && this._search === Search && this._loading === Loading) return;
    if (this._query !== query) this._enter = null;
    this._query = query;
    this._search = Search;
    this._loading = Loading;
    this._failed = false;
    this._invalid = null;
    const request = ++this._request;
    if (!query.trim()) {
      this.SetResults([]);

      return;
    }

    this._pending = true;
    if (Loading) return;

    const answer = Search(query);
    if (typeof answer?.then !== "function") {
      this.SetResults(answer);

      return;
    }

    Promise.resolve(answer).then(
      (groups) => {
        if (request !== this._request) return;

        try {
          this.SetResults(groups);
        } catch (error) {
          // Surface invalid results through the same component error boundary as a synchronous answer.
          this._invalid = error;
        }

        this.ForceUpdate();
      },
      () => {
        if (request !== this._request) return;
        this._failed = true;
        this._enter = null;
        this.SetResults([]);
        this.ForceUpdate();
      },
    );
  }

  HandleClick(item, event) {
    if (!IsPlainClick(event)) return;
    this._enter = null;
    if (this.props.OnSelect) {
      event.preventDefault();
      this.props.OnSelect(item, event);
    }

    this.props.CloseSearch?.();
  }

  OpenActive(event) {
    const item = this._results.items[this._active];
    if (!item) return;
    const newTab = event.ctrlKey || event.metaKey;
    if (newTab || !this.props.OnSelect) {
      // Enter can precede the DOM update, so use the current answer's address, never a previous row.
      const link = this.vnode.dom.ownerDocument.createElement("a");
      link.href = item.Href;
      if (newTab) {
        link.target = "_blank";
        link.rel = "noopener";
      }

      link.click();
    } else this.props.OnSelect(item, event);
    if (!newTab) this.props.CloseSearch?.();
  }

  HandleKeyDown(event) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
    const key = event.key;
    if (key !== "Enter" && (event.ctrlKey || event.metaKey)) return;
    if (key === "Escape") {
      if (this.GetQuery()) {
        event.preventDefault();
        this.ChangeQuery("");
      } else if (this.props.CloseSearch) {
        event.preventDefault();
        this.props.CloseSearch();
      }

      return;
    }

    if (key !== "ArrowDown" && key !== "ArrowUp" && key !== "Enter") return;
    event.preventDefault();
    this.Prepare(event.currentTarget.value);
    if (key === "Enter") {
      if (this._pending) this._enter = event;
      else this.OpenActive(event);

      return;
    }

    const next = this._active + (key === "ArrowDown" ? 1 : -1);
    if (next < 0 || next >= this._results.items.length) return;
    this._active = next;
    this._reveal = true;
    this.ForceUpdate();
  }

  RenderItem(item, index) {
    const image = item.Image ? html`<img alt="" width="32" height="32" decoding="async" ${CT.Attr("src", item.Image)} />` : null;
    const description = item.Description ? html`<span class="ct-search-description">${item.Description}</span>` : null;

    return html`<a
      class="ct-search-item"
      role="option"
      tabindex="-1"
      ${CT.Attr("id", `${this._id}-item-${index}`)}
      ${CT.Attr("href", item.Href)}
      ${CT.Attr("aria-selected", String(index === this._active))}
      ${CT.On("mousedown", (event) => {
        if (event.button === 0) event.preventDefault();
      })}
      ${CT.On("click", (event) => this.HandleClick(item, event))}
    >
      ${image}<span>${MarkLabel(item)}${description}</span>
    </a>`;
  }

  RenderGroups() {
    let index = 0;

    return this._results.groups.map((group, place) => {
      const heading = `${this._id}-group-${place}`;
      const count = group.Total > group.Items.length ? `${group.Items.length} of ${group.Total}` : "";

      return html`<div class="ct-search-group" role="group" ${CT.Attr("aria-labelledby", heading)}>
        <div class="ct-search-heading" ${CT.Attr("id", heading)}>${group.Label}<span>${count}</span></div>
        ${group.Items.map((item) => this.RenderItem(item, index++))}
      </div>`;
    });
  }

  RenderMessage() {
    const { Start, Nothing } = this.props;
    if (!this._query.trim()) return Start == null ? null : CT.View({ Component: SearchStart, Props: { Content: Start } });
    if (this._failed) return html`<p class="ct-search-message">${failure}</p>`;
    if (this._pending) return html`<p class="ct-search-message">Searching…</p>`;
    if (this._results.items.length) return null;

    return html`<div class="ct-search-message">${Nothing ? Nothing(this._query) : "Nothing found."}</div>`;
  }

  Render() {
    ValidateSearchOptions(this.props);
    this.Prepare(this.GetQuery());
    if (this._invalid) throw this._invalid;
    const { Label, HideLabel, Placeholder, CloseSearch } = this.props;
    const labelId = `${this._id}-label`;
    const listId = `${this._id}-list`;
    const active = this._active < 0 ? null : `${this._id}-item-${this._active}`;

    return html`<div class="ct-search-panel">
      <label ${CT.Attr("className", HideLabel ? "ct-search-hidden" : "ct-search-label")} ${CT.Attr("id", labelId)} ${CT.Attr("htmlFor", this._id)}>${Label}</label>
      <div class="ct-search-field">
        <input
          type="text"
          role="combobox"
          autocomplete="off"
          spellcheck="false"
          enterkeyhint="search"
          aria-autocomplete="list"
          ${CT.Attr("id", this._id)}
          ${CT.Attr("placeholder", Placeholder)}
          ${CT.Attr("aria-controls", listId)}
          ${CT.Attr("aria-expanded", String(active !== null))}
          ${CT.Attr("aria-activedescendant", active)}
          ${CT.Attr("value", this._query)}
          ${CT.On("input", (event) => this.ChangeQuery(event.currentTarget.value))}
          ${CT.On("keydown", (event) => this.HandleKeyDown(event))}
          ${CT.On("blur", () => {
            this._enter = null;
          })}
        />
        ${CloseSearch ? html`<button type="button" class="ct-button-secondary" ${CT.On("click", CloseSearch)}>Close</button>` : null}
      </div>
      <div class="ct-search-results" role="listbox" ${CT.Attr("id", listId)} ${CT.Attr("aria-labelledby", labelId)} ${CT.Attr("aria-busy", String(this._pending))} ${CT.Attr("hidden", active === null)}>${this.RenderGroups()}</div>
      ${this.RenderMessage()}
      <span class="ct-search-status" role="status" aria-atomic="true"></span>
    </div>`;
  }
}

export const SearchPanel = (options = {}) => {
  ValidateSearchOptions(options);

  return CreateComponent(SearchPanelComponent, options);
};
