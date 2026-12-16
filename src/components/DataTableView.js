import { CT } from "../CTFramework.js";
import { NormalizeNodes } from "../html/RenderNodes.js";
import { CanSort, CellValue, ColumnWidth, NextSort } from "../utils/DataTableRows.js";

const html = CT.Html;
const selectionKey = Symbol("selection");
const disclosureKey = Symbol("details");
const gaps = [Symbol("before"), Symbol("between"), Symbol("after")];

const Title = (column) => column.Title ?? column.Key;

const CellContent = (row, column) => {
  const value = CellValue(row, column);
  if (column.Render) return column.Render(row, value);

  return value instanceof Date ? value.toString() : (value ?? "");
};

const RowName = (row, model) => {
  const value = model.props.RowLabel ? model.props.RowLabel(row) : model.header && CellValue(row, model.header);

  return String(value ?? "").trim() || String(model.keyOf(row));
};

export const RenderHeaders = (model, sortBy) => {
  const { visible, hidden, props, sort } = model;
  const headers = visible.map((column) => {
    const title = column.HideTitle ? html`<span class="ct-data-table-hidden">${Title(column)}</span>` : Title(column);
    const direction = sort?.Key === column.Key ? sort.Direction : null;
    const arrow = (direction ?? NextSort(column, sort).Direction) === "ascending" ? "↑" : "↓";
    const label = CanSort(column, props) ? html`<button type="button" class="ct-data-table-sort" ${CT.On("click", () => sortBy(column))}>${title}<span aria-hidden="true">${arrow}</span></button>` : title;
    const width = !model.scroll && !model.fold ? ColumnWidth(column) : null;

    return {
      ...html`<th scope="col" ${CT.Attr("aria-sort", direction)} ${CT.Attr("data-align", column.Align)} ${CT.Attr("style", width ? { width } : {})}>${label}</th>`,
      key: column.Key,
    };
  });

  if (model.selection) headers.unshift({ ...html`<th scope="col" class="ct-data-table-action"><span class="ct-data-table-hidden">Select</span></th>`, key: selectionKey });
  if (hidden.length) headers.push({ ...html`<th scope="col" class="ct-data-table-action"><span class="ct-data-table-hidden">Details</span></th>`, key: disclosureKey });

  return headers;
};

export const RenderSortField = (model, sortBy) => {
  const { props, sort, columns, hidden } = model;
  if (!hidden.some((column) => CanSort(column, props))) return null;
  const selected = columns.findIndex((column) => column.Key === sort?.Key);
  const change = (event) => {
    const column = columns[Number(event.target.value)];
    if (props.Sort !== undefined) event.target.value = String(selected);
    if (column) sortBy(column);
  };

  return html`<div class="ct-data-table-order">
    <label>
      Sort by
      <select ${CT.Attr("value", String(selected))} ${CT.On("change", change)}>
        ${selected < 0 ? html`<option value="-1" disabled>Choose a column</option>` : null} ${columns.map((column, index) => (CanSort(column, props) ? html`<option ${CT.Attr("value", String(index))}>${Title(column)}</option>` : null))}
      </select>
    </label>
    ${selected >= 0 && CanSort(columns[selected], props)
      ? html`<button type="button" class="ct-button-secondary" ${CT.On("click", () => sortBy(columns[selected]))}>${sort.Direction === "ascending" ? "Sort descending" : "Sort ascending"}</button>`
      : null}
  </div>`;
};

const RenderSelection = (model, key, name) => {
  const checked = model.selected.has(key);
  const change = (event) => {
    if (model.props.Selected !== undefined) event.target.checked = checked;
    model.select(key);
  };

  return {
    ...html`<td class="ct-data-table-action">
      <label>
        <input type="checkbox" ${CT.Attr("aria-label", `Select ${name}`)} ${CT.Attr("checked", checked)} ${CT.Attr("disabled", model.full && !checked)} ${CT.On("change", change)} />
      </label>
    </td>`,
    key: selectionKey,
  };
};

const RenderDisclosure = (model, key, name, open) => ({
  ...html`<td class="ct-data-table-action">
    <button type="button" class="ct-button-secondary" ${CT.Attr("aria-expanded", String(open))} ${CT.Attr("aria-label", `${open ? "Hide" : "Show"} details for ${name}`)} ${CT.On("click", () => model.toggle(key))}>
      <span aria-hidden="true">${open ? "−" : "+"}</span>
    </button>
  </td>`,
  key: disclosureKey,
});

const RenderDetails = (model, row, index, position) => {
  const pairs = model.hidden.map((column) => ({
    ...html`<div>
      <dt>${Title(column)}</dt>
      <dd ${CT.Attr("data-align", column.Align)}>${CellContent(row, column)}</dd>
    </div>`,
    key: column.Key,
  }));

  return {
    ...html`<tr class="ct-data-table-detail" ${CT.Attr("data-detail", String(index))} ${CT.Attr("aria-rowindex", position)}>
      <td ${CT.Attr("colSpan", model.span)}><dl>${pairs}</dl></td>
    </tr>`,
    key: model.detailsKey(model.keyOf(row)),
  };
};

// Native keyed cells avoid parsing a separate HTML template for every value
// that enters the viewport. Custom views still use normal child reconciliation.
const RenderRecord = (model, row, index, position) => {
  const key = model.keyOf(row);
  const cells = model.visible.map((column) => {
    const children = NormalizeNodes([CellContent(row, column)]);
    const props = {};
    if (column.RowHeader) props.scope = "row";
    if (column.Align) props["data-align"] = column.Align;

    return {
      tag: column.RowHeader ? "th" : "td",
      props,
      key: column.Key,
      children: model.scroll ? [{ tag: "div", props: { className: "ct-data-table-value" }, children }] : children,
    };
  });

  const name = model.selection || model.hidden.length ? RowName(row, model) : "";
  const open = model.hidden.length && model.expanded.has(key);
  if (model.selection) cells.unshift(RenderSelection(model, key, name));
  if (model.hidden.length) cells.push(RenderDisclosure(model, key, name, open));

  const props = { "data-row": String(index) };
  if (model.virtual) props["aria-rowindex"] = position;
  const record = { tag: "tr", key, props, children: cells };

  return open ? [record, RenderDetails(model, row, index, model.virtual ? position + 1 : null)] : record;
};

const Spacer = (metrics, from, to, span, key) => {
  const count = to - from;
  const extra = metrics.Offset(to) - metrics.Offset(from) - metrics.height * count;
  const height = `calc(${count} * var(--_ct-table-row, 40px) + ${extra}px)`;

  return {
    ...html`<tr class="ct-data-table-spacer" aria-hidden="true">
      <td ${CT.Attr("colSpan", span)} ${CT.Attr("style", { height })}></td>
    </tr>`,
    key,
  };
};

export const RenderRecords = (model, layout, focused) => {
  const { rows, span, virtual } = model;
  if (!rows.length)
    return html`<tr>
      <td class="ct-data-table-empty" ${CT.Attr("colSpan", span)}>${model.props.EmptyText ?? "No matching records."}</td>
    </tr>`;

  if (!virtual) return rows.map((row, index) => RenderRecord(model, row, index));
  const { metrics, range } = layout;
  const records = [];
  let from = 0;
  let gap = 0;

  for (const { start, end } of metrics.Intervals(range, focused)) {
    records.push(Spacer(metrics, from, start, span, gaps[gap++]));
    for (let index = start; index < end; index++) {
      records.push(RenderRecord(model, rows[index], index, index + 2 + metrics.DetailsBefore(index)));
    }

    from = end;
  }

  records.push(Spacer(metrics, from, rows.length, span, gaps[2]));

  return records;
};

export const RenderRuler = (columns) =>
  html`<div class="ct-data-table-measure" aria-hidden="true">
    <span></span>
    ${columns.map((column) => html`<span ${CT.Attr("style", { width: ColumnWidth(column) ?? "auto" })}></span>`)}
  </div>`;
