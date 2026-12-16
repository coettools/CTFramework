import { CT } from "../CTFramework.js";
import { GroupsAbove, IndexItems, IsId, IsText, ListRows, SearchItems } from "../utils/BrowseItems.js";
import { Guid } from "../utils/Guid.js";
import { IsPlainClick } from "../utils/Links.js";
import { FindScrollport } from "../utils/Scrollport.js";
import { BrowseListComponent } from "./BrowseList.js";
import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";
import { SplitLayout } from "./SplitLayout.js";

const html = CT.Html;
const rowLimit = 8; // "auto" shows up to this many items as a row of buttons on narrow screens.
const statusDelay = 500; // Typing has paused; a screen reader can hear the number of matches.
const functions = ["OnChange", "OnQueryChange", "OnExpandedChange", "OnExpand", "Matches", "Ref"];

const ValidateOptions = (props) => {
  if (!IsText(props.Label)) throw new TypeError("BrowseLayout Label must be a non-empty string.");
  if (props.Content === undefined) throw new TypeError("BrowseLayout Content must be a view or a function that returns one.");
  for (const name of ["Value", "DefaultValue"]) {
    if (props[name] !== undefined && props[name] !== null && !IsId(props[name])) throw new TypeError(`BrowseLayout ${name} must be a non-empty string, a finite number or null.`);
  }

  for (const name of ["Query", "DefaultQuery"]) {
    if (props[name] !== undefined && typeof props[name] !== "string") throw new TypeError(`BrowseLayout ${name} must be a string.`);
  }

  for (const name of ["SearchLabel", "EmptyLabel"]) {
    if (props[name] !== undefined && !IsText(props[name])) throw new TypeError(`BrowseLayout ${name} must be a non-empty string.`);
  }

  for (const name of ["Expanded", "DefaultExpanded"]) {
    if (props[name] !== undefined && !Array.isArray(props[name])) throw new TypeError(`BrowseLayout ${name} must be an array of item Ids.`);
  }

  for (const name of functions) {
    if (props[name] !== undefined && typeof props[name] !== "function") throw new TypeError(`BrowseLayout ${name} must be a function.`);
  }

  if (props.Narrow !== undefined && !["auto", "row", "panel"].includes(props.Narrow)) throw new TypeError("BrowseLayout Narrow must be auto, row or panel.");
};

// A view carries its own DOM records, so an unchanged one must not be drawn again when only the list changes.
class BrowseSlot extends Component {
  ShouldComponentUpdate(next) {
    return next.Child !== this.props.Child;
  }

  Render() {
    return html`<div ${CT.Attr("className", this.props.ClassName)}>${this.props.Child}</div>`;
  }
}

export class BrowseLayoutComponent extends Component {
  constructor(props) {
    super(props);

    this.state = { Value: props.DefaultValue, Query: props.DefaultQuery ?? "", Status: "", IsStacked: false, IsPanelOpen: false };
    this._id = `ct-browse-${Guid()}`;
    this._expanded = new Set(props.DefaultExpanded);
    this._followed = props.DefaultExpanded ? this.GetValue() : undefined;
    this._searchToggles = new Map();
    this._requested = new Set();
    this._query = this.GetQuery();
    this._place = "side";
    this._handle = { FocusSearch: () => this.FocusSearch(), FocusContent: () => this.FocusContent() };
    this._setList = (list) => {
      this._list = list;
    };

    this._onPanelClose = () => this.SetState({ IsPanelOpen: false });
  }

  ComponentOnMount() {
    this._root = this.vnode.dom;
    this._shown = this.GetValue();
    this.RequestItems();
    this.props.Ref?.(this._handle);
  }

  ComponentOnUpdate() {
    if (this._place !== this.GetPlace()) {
      // The list moves between the side and the panel in two steps: out of the page, then into its new place. The app's
      // Filters keep their state, and are never in the page twice.
      this._place = this.GetPlace();
      this.ForceUpdate();

      return;
    }

    const panel = this.FindPanel();
    if (panel !== this._panel) {
      this._panel = panel;
      panel?.addEventListener("close", this._onPanelClose);
      if (!panel && this.state.IsPanelOpen) {
        this.SetState({ IsPanelOpen: false });
        this._list?.FocusActive();
      }
    }

    const value = this.GetValue();
    if (value !== this._shown) {
      this._shown = value;
      this.ScrollContentToTop();
    }

    this.RequestItems();
    this.ScheduleStatus();
  }

  ComponentOnUnmount() {
    clearTimeout(this._statusTimer);
    if (this._panel?.open) this._panel.close();
    this._panel = null;
    this._root = null;
    this.props.Ref?.(null);
  }

  GetIndex() {
    const { Items } = this.props;
    if (!this._index || this._items !== Items) {
      this._index = IndexItems(Items);
      this._items = Items;
    }

    return this._index;
  }

  GetValue() {
    if (this.props.Value !== undefined) return this.props.Value;
    if (this.state.Value !== undefined) return this.state.Value;

    return this.GetIndex().entries.find((entry) => entry.canOpen)?.id ?? null;
  }

  GetQuery() {
    return this.props.Query ?? this.state.Query;
  }

  GetSearch() {
    const index = this.GetIndex();
    const query = this.GetQuery();
    const { Matches } = this.props;
    const key = this._searchKey;
    if (!key || key.index !== index || key.query !== query || key.matches !== Matches) {
      this._searchKey = { index, query, matches: Matches };
      this._search = SearchItems(index, query, Matches);
    }

    return this._search;
  }

  GetExpanded() {
    return this.props.Expanded ? new Set(this.props.Expanded) : this._expanded;
  }

  get NarrowForm() {
    const { Narrow = "auto" } = this.props;
    const index = this.GetIndex();
    if (Narrow !== "auto") return Narrow;

    return index.entries.length <= rowLimit && !index.hasGroups ? "row" : "panel";
  }

  GetPlace() {
    return this.state.IsStacked && this.NarrowForm === "panel" ? "panel" : "side";
  }

  FindPanel() {
    return this._root?.querySelector(":scope > .ct-browse-panel") ?? null;
  }

  // Opens the groups around the open item, once for each new value, as soon as that item is in the list.
  FollowValue() {
    const value = this.GetValue();
    if (value === this._followed) return;
    const entry = this.GetIndex().byId.get(value);
    if (!entry) return;
    this._followed = value;
    for (const group of GroupsAbove(entry)) this._expanded.add(group.id);
  }

  // Each open group without its items is asked for once, and again after it was closed.
  RequestItems() {
    const waiting = this._rows.filter((row) => row.open && !row.entry.children).map((row) => row.entry.id);
    for (const id of this._requested) {
      if (!waiting.includes(id)) this._requested.delete(id);
    }

    for (const id of waiting) {
      if (this._requested.has(id)) continue;
      this._requested.add(id);
      this.props.OnExpand?.(id);
    }
  }

  ScheduleStatus() {
    const query = this.GetQuery();
    if (query === this._statusQuery) return;
    this._statusQuery = query;
    clearTimeout(this._statusTimer);
    if (this.state.Status) this.SetState({ Status: "" });
    if (!query.trim()) return;
    this._statusTimer = setTimeout(() => this.SetState({ Status: this.DescribeMatches() }), statusDelay);
  }

  DescribeMatches() {
    const search = this.GetSearch();
    if (!search) return "";
    const count = [...search.matched].filter((entry) => entry.canOpen || entry.item.Disabled).length;
    if (!search.matched.size) return this.props.EmptyLabel ?? "No matches.";

    return `${count} ${count === 1 ? "match" : "matches"}`;
  }

  ChangeQuery(query) {
    if (query === this.GetQuery()) return;
    if (this.props.Query === undefined) this.SetState({ Query: query });
    this.props.OnQueryChange?.(query);
  }

  Select(entry) {
    const changed = entry.id !== this.GetValue();
    const clearQuery = this.props.ClearOnChange === true && this.GetQuery() !== "";
    const state = {};
    if (this.props.Value === undefined && changed) state.Value = entry.id;
    if (this.props.Query === undefined && clearQuery) state.Query = "";
    if (Object.keys(state).length) this.SetState(state);

    if (this._panel?.open) this._panel.close();
    if (clearQuery) this.props.OnQueryChange?.("");
    if (changed) this.props.OnChange?.(entry.id, entry.item);
  }

  OpenRow(entry, event) {
    if (entry.item.Href) {
      // Without OnChange a link is only a link, and with a modifier key it's the browser's.
      if (!this.props.OnChange || !IsPlainClick(event)) return;
      event.preventDefault();
    }

    this.Select(entry);
  }

  OpenBestMatch() {
    const entry = this.GetSearch()?.best;
    if (!entry) return;
    if (entry.item.Href && !this.props.OnChange) window.location.assign(entry.item.Href);
    else this.Select(entry);
  }

  IsOpen(entry, hasMatches) {
    return this.GetSearch() ? (this._searchToggles.get(entry.id) ?? hasMatches) : this._openGroups.has(entry.id);
  }

  Toggle(entry) {
    const search = this.GetSearch();
    if (search) {
      // Only for this search. Clearing it brings back the groups as they were.
      this._searchToggles.set(entry.id, !this.IsOpen(entry, search.above.has(entry)));
      this.ForceUpdate();

      return;
    }

    const expanded = new Set(this.GetExpanded());
    if (!expanded.delete(entry.id)) expanded.add(entry.id);
    if (!this.props.Expanded) {
      this._expanded = expanded;
      this.ForceUpdate();
    }

    this.props.OnExpandedChange?.([...expanded]);
  }

  HandleSearchKeyDown(event) {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const search = this.GetSearch();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const place = search ? this._rows.findIndex((row) => search.matched.has(row.entry)) : 0;
      this._list?.FocusPlace(Math.max(0, place));
    } else if (event.key === "Enter" && search) {
      event.preventDefault();
      this.OpenBestMatch();
    } else if (event.key === "Escape" && this.GetQuery()) {
      event.preventDefault();
      this.ChangeQuery("");
    }
  }

  // Returns false when there is no search field to go to.
  LeaveList() {
    const field = this._root?.querySelector(`[id="${this._id}-search"]`);
    field?.focus();

    return Boolean(field);
  }

  FocusSearch() {
    if (this._place === "panel" && !this._panel?.open) this.OpenPanel();
    if (!this.LeaveList()) this._list?.FocusActive();
  }

  FocusContent() {
    this._root?.querySelector(`[id="${this._id}-content"]`)?.focus();
  }

  OpenPanel() {
    if (!this._panel || this._panel.open) return;
    this._panel.showModal();
    this.SetState({ IsPanelOpen: true });
    this._list?.Show();
    // A touch keyboard would cover the list before anyone asked to type.
    if (matchMedia("(pointer: coarse)").matches || !this.LeaveList()) this._list?.FocusActive();
  }

  ScrollContentToTop() {
    const main = this._root.querySelector(`[id="${this._id}-content"]`).parentElement;
    const scrollport = FindScrollport(main);
    const top = scrollport === main.ownerDocument.documentElement ? 0 : scrollport.getBoundingClientRect().top + scrollport.clientTop;
    const distance = main.getBoundingClientRect().top - top - (parseFloat(getComputedStyle(main).scrollMarginTop) || 0);
    if (distance < 0) scrollport.scrollBy({ top: distance, behavior: "instant" });
  }

  // Content is asked for again when the parent renders or the value or query changes, not when a group opens.
  GetContent(value, query) {
    const { Content } = this.props;
    if (typeof Content !== "function") return Content;
    const key = this._contentKey;
    if (!key || key.props !== this.props || key.value !== value || key.query !== query) {
      this._contentKey = { props: this.props, value, query };
      this._content = Content({ Value: value, Query: query });
    }

    return this._content;
  }

  RenderBrowser(open, isWrapped) {
    const { Label, SearchLabel = "Search", EmptyLabel = "No matches.", ShowSearch = true, Filters } = this.props;

    return html`<div class="ct-browse-side">
      ${ShowSearch
        ? html`<label class="ct-browse-search">
            ${SearchLabel}
            <input
              type="search"
              autocomplete="off"
              ${CT.Attr("id", `${this._id}-search`)}
              ${CT.Attr("value", this.GetQuery())}
              ${CT.On("input", (event) => this.ChangeQuery(event.target.value))}
              ${CT.On("keydown", (event) => this.HandleSearchKeyDown(event))}
            />
          </label>`
        : null}
      ${Filters ? CT.View({ Component: BrowseSlot, Key: "filters", Props: { ClassName: "ct-browse-filters", Child: Filters } }) : null}
      ${CT.View({
        Component: BrowseListComponent,
        Key: "list",
        Props: {
          Id: this._id,
          Label,
          Rows: this._rows,
          Open: open,
          Query: this.GetQuery().trim(),
          Wrap: isWrapped,
          EmptyLabel,
          OnOpen: (entry, event) => this.OpenRow(entry, event),
          OnToggle: (entry) => this.Toggle(entry),
          OnLeave: () => this.LeaveList(),
          Ref: this._setList,
        },
      })}
    </div>`;
  }

  RenderBar(open) {
    const { Label } = this.props;
    const text = open ? `${open.parent?.item.Label ?? Label}: ${open.item.Label}` : Label;

    return html`<button
      type="button"
      class="ct-browse-bar"
      aria-haspopup="dialog"
      ${CT.Attr("aria-expanded", String(this.state.IsPanelOpen))}
      ${CT.Attr("aria-label", open?.parent ? `${Label}, ${text}` : null)}
      ${CT.On("click", () => this.OpenPanel())}
    >
      <span class="ct-browse-text">${text}</span>
    </button>`;
  }

  Render() {
    ValidateOptions(this.props);
    const { Label, SideWidth = { Min: "14rem", Max: "20rem" }, StackBelow = "48rem" } = this.props;
    const query = this.GetQuery();
    if (query !== this._query) {
      this._query = query;
      this._searchToggles.clear();
    }

    this.FollowValue();
    this._openGroups = this.GetExpanded();
    this._rows = ListRows(this.GetIndex(), this.GetSearch(), (entry, hasMatches) => this.IsOpen(entry, hasMatches));
    const value = this.GetValue();
    const open = this.GetIndex().byId.get(value) ?? null;
    const place = this.GetPlace();
    const browser = place === this._place ? this.RenderBrowser(open, this.state.IsStacked && place === "side") : null;
    const main = [
      { ...this.RenderBar(open), key: "bar" },
      {
        ...html`<div class="ct-browse-content" role="region" tabindex="-1" ${CT.Attr("id", `${this._id}-content`)} ${CT.Attr("aria-label", open?.item.Label ?? Label)}>
          ${CT.View({ Component: BrowseSlot, Props: { Child: this.GetContent(value, query) } })}
        </div>`,
        key: "content",
      },
    ];

    return html`<div class="ct-browse-layout" ${CT.Attr("data-narrow", this.NarrowForm)}>
      ${SplitLayout({
        Side: place === "side" ? browser : null,
        Main: main,
        SideWidth,
        StackBelow,
        Sticky: true,
        OnStackChange: (isStacked) => this.SetState({ IsStacked: isStacked }),
      })}
      ${place === "panel"
        ? html`<dialog
            class="ct-browse-panel"
            ${CT.Attr("aria-label", Label)}
            ${CT.On("click", (event) => {
              if (event.target === event.currentTarget) this._panel?.close();
            })}
          >
            <button type="button" class="ct-browse-close ct-button-secondary" ${CT.On("click", () => this._panel?.close())}>Close</button>
            ${browser}
          </dialog>`
        : null}
      <p class="ct-browse-status" role="status">${this.state.Status}</p>
    </div>`;
  }
}

export const BrowseLayout = (options = {}) => {
  ValidateOptions(options);

  return CreateComponent(BrowseLayoutComponent, options);
};
