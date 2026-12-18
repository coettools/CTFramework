import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";
import { CT } from "../CTFramework.js";
import { DataTableLayout } from "./DataTableLayout.js";
import { RenderHeaders, RenderRecords, RenderRuler, RenderSortField } from "./DataTableView.js";
import { CanSort, CellValue, NextSort, SortRows, ValidateCurrentRow, ValidateKeys, ValidateTable } from "../utils/DataTableRows.js";

const html = CT.Html;

export class DataTableComponent extends Component {
  constructor(props = {}) {
    super(props);

    this.state = {
      SearchTerm: props.DefaultQuery ?? "",
      CurrentPage: props.DefaultPage ?? 1,
      Sort: props.DefaultSort ?? null,
      Selected: props.DefaultSelected ?? [],
      Expanded: new Map(),
    };
  }

  ShouldComponentUpdate(next, state) {
    const records = this._model?.records;
    if (!records || !this._root || this._state !== state || !("CurrentRow" in next)) return true;

    // Replay ticks can move the marker without sorting or reconciling cells.
    for (const key of new Set([...Object.keys(this.props), ...Object.keys(next)])) {
      if (key === "CurrentRow" || key === "children" || this.props[key] === next[key]) continue;
      if (key === "OnRowActivate" && typeof this.props[key] === "function" && typeof next[key] === "function") continue;

      return true;
    }

    ValidateCurrentRow(next.CurrentRow);
    this._model.props = next;
    if (next.CurrentRow === this.props.CurrentRow) return false;

    // Keep the keyed views in sync for the next page, sort or window update.
    const previous = records.get(this.props.CurrentRow);
    const current = records.get(next.CurrentRow);
    if (previous) {
      delete previous.props["aria-current"];
      previous.dom.removeAttribute("aria-current");
    }
    if (current) {
      current.props["aria-current"] = "true";
      current.dom.setAttribute("aria-current", "true");
    }

    return false;
  }

  ComponentOnMount() {
    this.SyncLayout();
  }

  ComponentOnUpdate() {
    this.SyncLayout();
    if (this._focus?.isConnected && this._focus.ownerDocument.activeElement === this._focus.ownerDocument.body) this._focus.focus({ preventScroll: true });
    this._focus = null;

    const input = this.vnode.dom.querySelector(":scope > .ct-data-table-toolbar input");
    if (input && this.props.Query !== undefined && input.value !== this.Query) input.value = this.Query;
  }

  ComponentOnUnmount() {
    this._mounted?.Dispose();
    this._mounted = null;
  }

  SyncLayout() {
    if (this._layout !== this._mounted || this._root !== this.vnode.dom) {
      this._mounted?.Dispose();
      this._root = this.vnode.dom;
      this._mounted = this._layout;
      this._mounted?.Mount(this._root);
    } else this._mounted?.Sync();
  }

  get Query() {
    return this.props.Query ?? this.state.SearchTerm;
  }

  get Sort() {
    return this.props.Sort === undefined ? this.state.Sort : this.props.Sort;
  }

  get Selected() {
    return this.props.Selected ?? this.state.Selected;
  }

  get Page() {
    return this.props.Page ?? this.state.CurrentPage;
  }

  GetCellValue(row, column) {
    return CellValue(row, column);
  }

  GetSearchText(row) {
    return (this.props.Columns || [])
      .filter((column) => column.Searchable !== false)
      .map((column) => {
        const value = this.GetCellValue(row, column);

        return column.SearchText ? column.SearchText(row, value) : value;
      })
      .filter((value) => ["string", "number", "boolean"].includes(typeof value))
      .join(" ")
      .toLowerCase();
  }

  GetRowKey(row) {
    const rowKey = this.props.RowKey ?? "Id";

    return typeof rowKey === "function" ? rowKey(row) : row?.[rowKey];
  }

  GetFilteredRows() {
    const searchTerm = this.Query.trim().toLowerCase();
    const data = this.props.Data || [];

    return searchTerm ? data.filter((row) => this.GetSearchText(row).includes(searchTerm)) : data;
  }

  GetPageSize() {
    const pageSize = Number(this.props.PageSize);

    return Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 10;
  }

  GetPageCount(rows) {
    return Math.max(1, Math.ceil(rows.length / this.GetPageSize()));
  }

  HandleSearch(event) {
    const query = event.target.value;
    if (query === this.Query) return;
    this.ResetPage(this.props.Query === undefined ? { SearchTerm: query } : {});
    this.props.OnQueryChange?.(query);
  }

  SortBy(column) {
    if (!CanSort(column, this.props)) return;
    const sort = NextSort(column, this.Sort, this.props.Unsort);
    this.ResetPage(this.props.Sort === undefined ? { Sort: sort } : {});
    this.props.OnSortChange?.(sort);
  }

  ResetPage(changes) {
    const reset = this.props.Rows !== "scroll" && this.Page !== 1;
    if (reset && this.props.Page === undefined) changes.CurrentPage = 1;
    this.SetState(changes);
    if (reset) this.props.OnPageChange?.(1);
  }

  SetPage(currentPage) {
    const pageCount = this.GetPageCount(this.GetFilteredRows());
    const page = Math.min(Math.max(currentPage, 1), pageCount);
    if (page === this.Page) return;
    if (this.props.Page === undefined) this.SetState({ CurrentPage: page });
    this.props.OnPageChange?.(page);
  }

  ToggleSelection(key) {
    const selected = this.Selected;
    const checked = selected.includes(key);
    if (!checked && selected.length >= this.props.MaxSelected) return;
    const keys = checked ? selected.filter((item) => item !== key) : [...selected, key];

    if (this.props.Selected === undefined) this.SetState({ Selected: keys });
    this.props.OnSelectedChange?.(keys);
  }

  ToggleDetails(key) {
    const expanded = new Map(this.state.Expanded);
    if (!expanded.delete(key)) expanded.set(key, Symbol("detail"));
    this.SetState({ Expanded: expanded });
  }

  PrepareRows() {
    const { Columns: columns = [], Data: data = [], Rows, Narrow, RowKey, Selected, DefaultSelected, OnSelectedChange, MaxSelected } = this.props;
    const keyOf = (row) => this.GetRowKey(row);
    ValidateKeys(data, keyOf, "RowKey (default: Id)");
    const sort = this.Sort;
    const sorted = ValidateTable(this.props, sort, this.Selected);
    const filtered = this.GetFilteredRows();
    const ordered = sorted ? SortRows(filtered, sorted, sort.Direction) : filtered;
    const scroll = Rows === "scroll";
    const fold = Narrow === "fold";
    const root = globalThis.document?.documentElement;
    const canMeasure = !root || ("clientWidth" in root && typeof ResizeObserver === "function");
    const selection = Selected !== undefined || DefaultSelected !== undefined || OnSelectedChange !== undefined;
    const selected = new Set(this.Selected);
    const pageCount = this.GetPageCount(ordered);
    if (!Number.isSafeInteger(this.Page) || this.Page < 1) throw new RangeError("DataTable Page must be a positive integer.");
    const currentPage = Math.min(this.Page, pageCount);
    const start = (currentPage - 1) * this.GetPageSize();
    const rows = scroll ? ordered : ordered.slice(start, start + this.GetPageSize());
    const enhanced =
      scroll ||
      fold ||
      selection ||
      sorted ||
      this.props.Label ||
      this.props.ShowSearch === false ||
      this.props.Pager === "auto" ||
      this.props.OnRowActivate ||
      "CurrentRow" in this.props ||
      columns.some((column) => CanSort(column, this.props) || column.RowHeader || column.HideTitle || column.Align || column.Width || column.MinWidth);

    const model = {
      props: this.props,
      data,
      columns,
      keyOf,
      count: ordered.length,
      rows,
      currentPage,
      pageCount,
      enhanced,
      query: this.Query,
      sort,
      sorted,
      sortable: this.props.Sortable,
      selection,
      selected,
      full: selected.size >= MaxSelected,
      select: (key) => this.ToggleSelection(key),
      header: columns.find((column) => column.RowHeader),
      scroll,
      virtual: scroll && canMeasure && rows.length > 200,
      fold,
      expanded: this.state.Expanded,
      detailsKey: (key) => this.state.Expanded.get(key),
      toggle: (key) => this.ToggleDetails(key),
    };

    if ((scroll || fold) && canMeasure) {
      if (!this._layout || this._model.scroll !== scroll || this._model.fold !== fold || this._model.props.RowKey !== RowKey) {
        this._layout = new DataTableLayout(() => {
          this._layoutUpdate = true;
          this.ForceUpdate();
        });
      }

      this._layout.Prepare(model);
    } else this._layout = null;

    return model;
  }

  Render() {
    const previous = this._model;
    const focus = this._root?.ownerDocument.activeElement;
    this._focus = focus && this._root.contains(focus) ? focus : null;
    const record = this._focus?.closest("tr[data-row], tr[data-detail]");
    const index = record ? Number(record.dataset.row ?? record.dataset.detail) : -1;

    // Moving the window must not revalidate, refilter or resort the full list.
    if (!this._layoutUpdate || previous?.props !== this.props || this._state !== this.state) this._model = this.PrepareRows();
    this._layoutUpdate = false;
    this._state = this.state;
    const model = this._model;
    if (!model.enhanced) return this.RenderPages(model);
    if (!model.sort && this._focus?.matches(".ct-data-table-order > button")) this._focus = this._focus.parentElement.querySelector("select");

    let focused = index;
    if (model.virtual && previous !== model && previous?.rows[index]) {
      const key = previous.keyOf(previous.rows[index]);
      focused = model.rows.findIndex((row) => model.keyOf(row) === key);
    }

    const { columns, scroll, virtual, sorted, sort, currentPage, pageCount, count } = model;
    const { Label, ShowSearch = true, SearchPlaceholder = "Search records", MaxSelected } = this.props;
    model.visible = columns.filter((column) => !this._layout?.folded.has(column.Key));
    model.hidden = columns.filter((column) => this._layout?.folded.has(column.Key));
    model.span = Math.max(1, model.visible.length + Number(model.selection) + Number(model.hidden.length > 0));
    const rowCount = virtual ? count + 1 + this._layout.metrics.details.length : null;
    const limit = MaxSelected === 1 ? "You can select only one row." : `You can select up to ${MaxSelected} rows.`;
    const sortBy = (column) => this.SortBy(column);

    return html`
      <section class="ct-data-table" ${CT.Attr("data-rows", scroll ? "scroll" : "pages")}>
        ${ShowSearch
          ? html`<div class="ct-data-table-toolbar">
              <label class="ct-data-table-search">
                <span>Search</span>
                <input type="search" ${CT.Attr("placeholder", SearchPlaceholder)} ${CT.Attr("value", this.Query)} ${CT.On("input", (event) => this.HandleSearch(event))} />
              </label>
              <span class="ct-status">${count} records</span>
            </div>`
          : null}
        ${this._layout ? RenderRuler(columns) : null} ${RenderSortField(model, sortBy)}
        <div class="ct-data-table-status" role="status">
          ${sorted ? html`<span>Sorted by ${sorted.Title ?? sorted.Key}, ${sort.Direction}</span>` : null} ${model.selection && model.full ? html`<span>${limit} Deselect a row to choose another.</span>` : null}
        </div>
        <div class="ct-data-table-scroll">
          <table ${CT.Attr("aria-label", Label)} ${CT.Attr("aria-rowcount", rowCount)}>
            <thead>
              <tr ${CT.Attr("aria-rowindex", virtual ? 1 : null)}>
                ${RenderHeaders(model, sortBy)}
              </tr>
            </thead>
            <tbody>
              ${RenderRecords(model, this._layout, focused)}
            </tbody>
          </table>
        </div>
        ${scroll || (this.props.Pager === "auto" && pageCount === 1)
          ? null
          : html`<footer class="ct-data-table-pagination">
              <button type="button" class="ct-button-secondary" ${CT.Attr("disabled", currentPage <= 1)} ${CT.On("click", () => this.SetPage(currentPage - 1))}>Previous</button>
              <span>Page ${currentPage} of ${pageCount}</span>
              <button type="button" class="ct-button-secondary" ${CT.Attr("disabled", currentPage >= pageCount)} ${CT.On("click", () => this.SetPage(currentPage + 1))}>Next</button>
            </footer>`}
      </section>
    `;
  }

  // Keep the unconfigured page template, including its template slots and keys.
  RenderPages({ rows, currentPage, count, pageCount }) {
    const { Columns = [], EmptyText = "No matching records.", SearchPlaceholder = "Search records" } = this.props;

    return html`
      <section class="ct-data-table">
        <div class="ct-data-table-toolbar">
          <label class="ct-data-table-search">
            <span>Search</span>
            <input type="search" ${CT.Attr("placeholder", SearchPlaceholder)} ${CT.Attr("value", this.Query)} ${CT.On("input", (event) => this.HandleSearch(event))} />
          </label>
          <span class="ct-status">${count} records</span>
        </div>
        <div class="ct-data-table-scroll">
          <table>
            <thead>
              <tr>
                ${Columns.map((column) => ({ ...html`<th scope="col">${column.Title ?? column.Key}</th>`, key: column.Key }))}
              </tr>
            </thead>
            <tbody>
              ${rows.length
                ? rows.map((row) => ({
                    ...html`<tr>
                      ${Columns.map((column) => {
                        const value = this.GetCellValue(row, column);

                        return { ...html`<td>${column.Render ? column.Render(row, value) : (value ?? "")}</td>`, key: column.Key };
                      })}
                    </tr>`,
                    key: this.GetRowKey(row),
                  }))
                : html`<tr>
                    <td class="ct-data-table-empty" ${CT.Attr("colSpan", Math.max(1, Columns.length))}>${EmptyText}</td>
                  </tr>`}
            </tbody>
          </table>
        </div>
        <footer class="ct-data-table-pagination">
          <button type="button" class="ct-button-secondary" ${CT.Attr("disabled", currentPage <= 1)} ${CT.On("click", () => this.SetPage(currentPage - 1))}>Previous</button>
          <span>Page ${currentPage} of ${pageCount}</span>
          <button type="button" class="ct-button-secondary" ${CT.Attr("disabled", currentPage >= pageCount)} ${CT.On("click", () => this.SetPage(currentPage + 1))}>Next</button>
        </footer>
      </section>
    `;
  }
}

export const DataTable = (options = {}) => CreateComponent(DataTableComponent, options);
