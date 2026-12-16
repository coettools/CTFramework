import { CT } from "../CTFramework.js";
import { WindowRows } from "../utils/BrowseItems.js";
import { Component } from "./Component.js";

const html = CT.Html;
const windowAbove = 200; // Longer lists only draw the rows near the visible part.
const extraRows = 12; // Drawn before and after the visible rows.

// BrowseLayout's list: one Tab stop, arrow keys, and only the visible rows of a long list. BrowseLayout owns what is open,
// searched and chosen; this owns the focus, the scroll position and the rows in the page, so scrolling redraws nothing else.
export class BrowseListComponent extends Component {
  constructor(props) {
    super(props);

    this.state = { Active: null };
    this._query = props.Query;
    this._revealed = null;
    this._scrollBeforeSearch = 0;
    this._focusActive = false;
    this._hadFocus = false;
    this._scrollTop = 0;
    const place = this.FindPlace(props.Open?.id);
    this._from = Math.max(0, place - extraRows);
    this._to = this._from + 4 * extraRows;
  }

  ComponentOnMount() {
    this._root = this.vnode.dom;
    this._tip = this._root.querySelector(":scope > .ct-browse-tip");
    this._events = new AbortController();
    const { signal } = this._events;
    this._root.addEventListener(
      "scroll",
      () => {
        this._scrollTop = this._root.scrollTop;
        this.HideTip();
        this.ShowTip(this._root.querySelector(".ct-browse-label:focus-visible"));
        this.Measure();
      },
      { passive: true, signal },
    );
    this._observer = new ResizeObserver(() => {
      // The stylesheet or the surroundings can settle after the first render. Nobody has scrolled yet, so look again.
      if (this._root.scrollTop === this._revealedTop) this.Reveal(this.FindPlace(this.props.Open?.id));
      this.Measure();
    });
    this._observer.observe(this._root);
    this.props.Ref?.(this);
    this.RevealOpen();
    this.Measure();
  }

  ComponentOnUpdate(previous) {
    const { Rows, Query, Open } = this.props;
    if (previous.Rows !== Rows) this.HideTip();
    // Asking for a size makes the browser lay out the page at once, so typing only does it when the list has to move.
    const searched = previous.Query !== Query;
    const top = Query ? 0 : this._scrollBeforeSearch;
    if (searched && this._scrollTop !== top) this._root.scrollTop = top;
    this.RevealOpen();
    if (!searched && previous.Rows.length !== Rows.length) this.Measure();

    if (previous.Open?.id !== Open?.id && !this._hadFocus && this.state.Active !== null) this.SetState({ Active: null });
    this.RepairFocus();
  }

  ComponentOnUnmount() {
    this._events?.abort();
    this._observer?.disconnect();
    this.props.Ref?.(null);
    this._root = null;
  }

  FindPlace(id) {
    return id === undefined || id === null ? -1 : this.props.Rows.findIndex((row) => row.entry.id === id);
  }

  // The row that Tab goes to: the one last focused, or the group it went into, or the open item, or the first row.
  GetActivePlace() {
    for (const start of [this.state.Active, this.props.Open]) {
      for (let entry = start; entry; entry = entry.parent) {
        const place = this.FindPlace(entry.id);
        if (place >= 0) return place;
      }
    }

    return this.props.Rows.length ? 0 : -1;
  }

  FindLabel(place) {
    const entry = this.props.Rows[place]?.entry;

    return entry ? (this._root?.querySelector(`[data-entry="${entry.index}"] > .ct-browse-label`) ?? null) : null;
  }

  FindEntry(element) {
    const index = element.closest?.("[data-entry]")?.getAttribute("data-entry");

    return this.props.Rows.find((row) => String(row.entry.index) === index)?.entry ?? null;
  }

  get RowHeight() {
    const row = this._root.querySelector(".ct-browse-row");

    return row ? parseFloat(getComputedStyle(row).height) : 0;
  }

  Measure() {
    if (!this._windowed || !this._root?.clientHeight) return;
    const height = this.RowHeight;
    if (!height) return;
    const first = Math.floor(this._root.scrollTop / height);
    const last = Math.min(this.props.Rows.length, first + Math.ceil(this._root.clientHeight / height) + 1);
    if (this._from <= first && this._to >= last) return;
    this._from = Math.max(0, first - extraRows);
    this._to = last + extraRows;
    this.ForceUpdate();
  }

  // Scrolls the list only. The page around it stays where it is.
  Reveal(place) {
    const height = this._root.clientHeight;
    const row = this.RowHeight;
    if (place < 0 || !height || !row || this.props.Wrap) return;
    const top = place * row;
    if (top < this._root.scrollTop) this._root.scrollTop = top;
    else if (top + row > this._root.scrollTop + height) this._root.scrollTop = top + row - height;
    this._revealedTop = this._root.scrollTop;
  }

  RevealOpen() {
    const { Open } = this.props;
    if (!Open) this._revealed = null;
    if (!Open || Open.id === this._revealed) return;
    this._revealed = Open.id;
    this.Reveal(this.FindPlace(Open.id));
    this.Measure();
  }

  // For a list that was hidden and has just been shown: it had no size and lost its scroll position.
  Show() {
    this.Reveal(this.FindPlace(this.props.Open?.id));
    this.Measure();
  }

  FocusPlace(place) {
    const row = this.props.Rows[place];
    if (!row) return;
    this._focusActive = true;
    this.SetState({ Active: row.entry });
    this.Reveal(place);
    this.Measure();
    this.FocusDrawn();
  }

  FocusDrawn() {
    const label = this.FindLabel(this.GetActivePlace());
    // A row that isn't drawn yet is focused after the update that draws it.
    if (!label) return;
    this._focusActive = false;
    label.focus();
  }

  FocusActive() {
    this.FocusPlace(this.GetActivePlace());
  }

  RepairFocus() {
    if (this._focusActive) {
      this.FocusDrawn();

      return;
    }

    const doc = this._root.ownerDocument;
    if (!this._hadFocus || doc.activeElement !== doc.body) return;
    if (this.props.Rows.length) this.FocusDrawn();
    else this.props.OnLeave();
  }

  HandleFocus(event) {
    const entry = this.FindEntry(event.target);
    if (entry && entry.id !== this.state.Active?.id) this.SetState({ Active: entry });
    if (event.target.matches(":focus-visible")) this.ShowTip(event.target);
  }

  HandleClick(event) {
    const entry = this.FindEntry(event.target);
    if (!entry) return;
    if (event.target.closest(".ct-browse-toggle")) this.props.OnToggle(entry);
    else if (event.target.closest(".ct-browse-label")) {
      if (entry.item.Disabled) event.preventDefault();
      else if (entry.canOpen) this.props.OnOpen(entry, event);
      else this.props.OnToggle(entry);
    }
  }

  HandleKeyDown(event) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (event.key === "Escape") {
      if (this.props.OnLeave()) event.preventDefault();

      return;
    }

    const { Rows, Wrap } = this.props;
    const place = this.GetActivePlace();
    const row = Rows[place];
    if (!row) return;
    const canToggle = row.entry.isGroup && !row.flat;
    const toEnd = getComputedStyle(this._root).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    let next = null;

    if (event.key === "ArrowDown") next = place + 1;
    else if (event.key === "ArrowUp") next = place - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = Rows.length - 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const forward = event.key === toEnd;
      if (canToggle && row.open !== forward) this.props.OnToggle(row.entry);
      else if (forward && row.end > place + 1) next = place + 1;
      else if (!forward && row.parent >= 0) next = row.parent;
      // Wrapped rows sit side by side.
      else if (Wrap && !canToggle) next = Math.max(0, place + (forward ? 1 : -1));
    } else return;

    event.preventDefault();
    if (next === -1) this.props.OnLeave();
    else if (next !== null && next < Rows.length) this.FocusPlace(next);
  }

  // A name cut short is shown in full over its own row.
  ShowTip(target) {
    const text = target?.closest?.(".ct-browse-label")?.querySelector(".ct-browse-text");
    if (!text || text.scrollWidth <= text.clientWidth || !this._tip?.showPopover) return;
    const bounds = text.getBoundingClientRect();
    const list = this._root.getBoundingClientRect();
    if (bounds.top < list.top || bounds.bottom > list.bottom + 1) return;
    this._tip.textContent = text.textContent;
    this._tip.style.left = `${bounds.left}px`;
    this._tip.style.top = `${bounds.top}px`;
    this._tip.style.maxWidth = `calc(100vw - ${bounds.left}px - 0.5rem)`;
    if (!this._tip.matches(":popover-open")) this._tip.showPopover();
  }

  HideTip() {
    if (this._tip?.matches(":popover-open")) this._tip.hidePopover();
  }

  RenderToggle(row) {
    if (!row.entry.isGroup || row.flat) return null;
    if (!row.entry.canOpen && !row.entry.item.Disabled) return html`<span class="ct-browse-toggle" aria-hidden="true"></span>`;

    // Arrow keys do this from the label, so the button is for pointers and screen readers.
    return html`<button type="button" class="ct-browse-toggle" tabindex="-1" ${CT.Attr("aria-labelledby", `${this.props.Id}-${row.entry.index}`)} ${CT.Attr("aria-expanded", String(row.open))}></button>`;
  }

  RenderItem({ row, gap, level }, active, hasToggles) {
    const { Id, Open } = this.props;
    const { entry } = row;
    const { item } = entry;
    const showsGroup = entry.isGroup && !row.flat;
    const isLink = Boolean(item.Href) && entry.canOpen;

    const itemClass = CT.Attr("className", showsGroup ? "ct-browse-item ct-browse-group" : "ct-browse-item");
    const style = CT.Attr("style", gap ? `--_ct-browse-gap: ${gap}` : null);
    const size = CT.Attr("aria-setsize", this._windowed ? String(row.size) : null);
    const position = CT.Attr("aria-posinset", this._windowed ? String(row.position) : null);

    const index = CT.Attr("data-entry", String(entry.index));
    const opened = CT.Attr("data-open", row.open ? "true" : null);
    const toggles = CT.Attr("data-toggles", hasToggles ? "true" : null);
    const busy = CT.Attr("aria-busy", row.open && !entry.children ? "true" : null);
    const toggle = this.RenderToggle(row);

    const id = CT.Attr("id", `${Id}-${entry.index}`);
    const tabindex = CT.Attr("tabindex", row === active ? "0" : "-1");
    const current = CT.Attr("aria-current", entry.id === Open?.id ? (isLink ? "page" : "true") : null);
    const expanded = CT.Attr("aria-expanded", showsGroup ? String(row.open) : null);
    const image = item.Image ? html`<img class="ct-browse-image" alt="" width="24" height="24" loading="lazy" decoding="async" ${CT.Attr("src", item.Image)} />` : null;
    const group = row.flat && entry.parent ? html`<span class="ct-browse-parent">${entry.parent.item.Label}</span>` : null;
    const detail = item.Detail ?? (item.Count === undefined ? null : String(item.Count));
    const inner = level ? this.RenderLevel(level, active, hasToggles) : null;

    // One template per row, not one per part: a long list creates many rows at once.
    const view = isLink
      ? html`<li ${itemClass} ${style} ${size} ${position}>
          <div class="ct-browse-row" ${index} ${opened} ${toggles} ${busy}>
            ${toggle}<a class="ct-browse-label" ${CT.Attr("href", item.Href)} ${id} ${tabindex} ${current} ${expanded}>${image}<span class="ct-browse-text">${item.Label}</span>${group} <span class="ct-browse-detail">${detail}</span></a>
          </div>
          ${inner}
        </li>`
      : html`<li ${itemClass} ${style} ${size} ${position}>
          <div class="ct-browse-row" ${index} ${opened} ${toggles} ${busy}>
            ${toggle}<button type="button" class="ct-browse-label" ${CT.Attr("aria-disabled", item.Disabled ? "true" : null)} ${id} ${tabindex} ${current} ${expanded}>
              ${image}<span class="ct-browse-text">${item.Label}</span>${group} <span class="ct-browse-detail">${detail}</span>
            </button>
          </div>
          ${inner}
        </li>`;
    view.key = entry.id;

    return view;
  }

  RenderLevel({ rows, rest }, active, hasToggles) {
    return html`<ul ${CT.Attr("style", rest ? `--_ct-browse-rest: ${rest}` : null)}>
      ${rows.map((entry) => this.RenderItem(entry, active, hasToggles))}
    </ul>`;
  }

  Render() {
    const { Rows, Query, Label, Wrap, EmptyLabel } = this.props;
    const focused = this._root?.ownerDocument.activeElement;
    this._hadFocus = Boolean(focused && this._root.contains(focused));

    if (Query !== this._query) {
      if (!this._query) {
        this._scrollBeforeSearch = this._scrollTop;
        this._fromBeforeSearch = this._from;
      }

      const length = this._to - this._from;
      this._query = Query;
      this._from = Query ? 0 : (this._fromBeforeSearch ?? 0);
      this._to = this._from + length;
    }

    this._windowed = !Wrap && Rows.length > windowAbove;
    const place = this.GetActivePlace();
    const level = this._windowed ? WindowRows(Rows, this._from, this._to, place) : WindowRows(Rows, 0, Rows.length, -1);
    const hasToggles = Rows.some((row) => row.entry.isGroup && !row.flat);

    return html`<nav
      class="ct-browse-list"
      tabindex="-1"
      ${CT.Attr("aria-label", Label)}
      ${CT.Attr("data-wrap", Wrap ? "true" : null)}
      ${CT.On("click", (event) => this.HandleClick(event))}
      ${CT.On("keydown", (event) => this.HandleKeyDown(event))}
      ${CT.On("focusin", (event) => this.HandleFocus(event))}
      ${CT.On("focusout", () => this.HideTip())}
      ${CT.On("pointerover", (event) => this.ShowTip(event.target))}
      ${CT.On("pointerout", () => this.HideTip())}
    >
      ${Rows.length ? this.RenderLevel(level, Rows[place], hasToggles) : null} ${!Rows.length && Query ? html`<p class="ct-browse-empty ct-muted">${EmptyLabel}</p>` : null}
      <div class="ct-browse-tip" popover="manual" aria-hidden="true"></div>
    </nav>`;
  }
}
