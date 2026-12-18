import { FindScrollport } from "../utils/Scrollport.js";
import { DataTableWindow, FitColumns, InitialRange } from "../utils/DataTableWindow.js";

const SameColumns = (left, right) => left.length === right.length && left.every((column, index) => ["Key", "Title", "Width", "MinWidth", "Priority", "HideTitle", "Sortable"].every((name) => column[name] === right[index][name]));

const SameKeys = (left, right) => left.size === right.size && [...left].every((key) => right.has(key));

export class DataTableLayout {
  constructor(update) {
    this._update = update;
    this._sizes = new Map();
    this.folded = new Set();
    this._scroll = () => this.Scroll();
  }

  Mount(root) {
    this._root = root;
    this._box = root.querySelector(":scope > .ct-data-table-scroll");
    this._table = this._box.querySelector("table");
    this._body = this._table.querySelector(":scope > tbody");
    this._head = this._table.querySelector(":scope > thead");
    this._port = FindScrollport(root);
    this._viewport = this._port === root.ownerDocument.documentElement;
    this._events = new AbortController();
    const options = { signal: this._events.signal, passive: true };

    this._observer = new ResizeObserver(() => this.Measure());
    this._observer.observe(this._box);
    this._observer.observe(root.querySelector(":scope > .ct-data-table-measure > span"));
    if (!this._viewport) this._observer.observe(this._port);
    if (this._model.scroll) {
      (this._viewport ? window : this._port).addEventListener("scroll", this._scroll, options);
      window.addEventListener("resize", this._scroll, options);
    }

    this.Sync();
  }

  Dispose() {
    this._events?.abort();
    this._observer?.disconnect();
    if (this._root?.isConnected && this._head && this._box && this._table) {
      this._box.removeAttribute("data-fixed");
      this._box.removeAttribute("data-overflow");
      this._box.removeAttribute("tabindex");
      this._table.style.width = "";
      this._head.style.transform = "";
      for (const header of this._head.firstElementChild?.children ?? []) header.style.width = "";
      for (const name of ["row", "content", "header"]) this._root.style.removeProperty(`--_ct-table-${name}`);
    }

    this._root = null;
    this._head = null;
  }

  Prepare(model) {
    const previous = this._model;
    const changed = !previous || previous.data !== model.data || previous.selection !== model.selection || previous.sortable !== model.sortable || !SameColumns(previous.columns, model.columns);
    const reset = previous && (previous.query !== model.query || previous.sort?.Key !== model.sort?.Key || previous.sort?.Direction !== model.sort?.Direction);

    if (previous?.virtual && !reset && previous.expanded !== model.expanded && this._root) {
      const top = this.PortTop() - this._body.getBoundingClientRect().top;
      const index = this.metrics.IndexAt(top);
      if (top > 0 && index < previous.rows.length) this._anchor = { index, before: this.metrics.Offset(index) };
    }

    this._model = model;
    if (changed) {
      this._natural = null;
      this._sizes.clear();
      this.folded = new Set();
    }

    if (model.virtual) {
      if (!previous?.virtual || reset || this.range.start >= model.rows.length) this.range = InitialRange(model.rows.length);
      else this.range = { start: this.range.start, end: Math.min(this.range.end, model.rows.length) };
    }

    if (reset && model.scroll) this._reset = true;
    this.SetMetrics();
  }

  SetMetrics() {
    const { rows, expanded, keyOf } = this._model;
    const details = [];
    if (this.folded.size && expanded.size) {
      rows.forEach((row, index) => {
        const key = keyOf(row);
        if (expanded.has(key)) details.push({ index, height: this._sizes.get(key) ?? 0 });
      });
    }

    this.metrics = new DataTableWindow(rows.length, this._height, details);
  }

  Sync() {
    this._waitingForColumns = false;
    // Observe the rendered details only. Their content (images, child views)
    // can change height after the row opens.
    const observed = new Set(this._body.querySelectorAll(":scope > .ct-data-table-detail"));
    const first = this._body.querySelector(":scope > tr[data-row]");
    if (first) observed.add(first);
    for (const row of this._observed ?? []) if (!observed.has(row)) this._observer.unobserve(row);
    for (const row of observed) if (!this._observed?.has(row)) this._observer.observe(row);
    this._observed = observed;
    this._first = first;
    if (this._anchor) {
      this._port.scrollTop += this.metrics.Offset(this._anchor.index) - this._anchor.before;
      this._anchor = null;
    }

    this.Measure();
  }

  SizeColumns(width) {
    const { columns, selection, fold } = this._model;
    const probe = this._root.querySelector(":scope > .ct-data-table-measure");
    const control = probe.firstElementChild.getBoundingClientRect().width;
    const scale = control / (this._control || control || 1);
    const headers = [...this._head.firstElementChild.children];

    if (!this._natural) {
      // Use the intrinsic widths of the first sample, never the latest scroll window.
      this._box.removeAttribute("data-fixed");
      this._table.style.width = "";
      for (const header of headers) header.style.width = "";
      this._natural = columns.map((_, index) => headers[index + Number(selection)].getBoundingClientRect().width);
    } else if (scale !== 1) this._natural = this._natural.map((size) => size * scale);

    this._control = control;
    this._width = width;
    const sizes = columns.map((column, index) => {
      if (column.Width === undefined && column.MinWidth === undefined) return this._natural[index];

      return probe.children[index + 1].getBoundingClientRect().width;
    });
    const { folded, widths } = FitColumns(columns, sizes, width - (selection ? control : 0), control, fold);
    if (!SameKeys(folded, this.folded)) {
      this.folded = folded;
      this._waitingForColumns = true;
      this._sizes.clear();
      this.SetMetrics();
      this._update();

      return false;
    }

    if (selection) widths.unshift(control);
    if (folded.size) widths.push(control);
    const total = widths.reduce((sum, size) => sum + size, 0);
    const overflow = total > width + 0.5;
    this._box.toggleAttribute("data-overflow", overflow);
    if (overflow) this._box.tabIndex = 0;
    else this._box.removeAttribute("tabindex");

    this._box.setAttribute("data-fixed", "");
    this._table.style.width = `${total || width}px`;
    headers.forEach((header, index) => {
      header.style.width = `${widths[index]}px`;
    });

    return true;
  }

  Measure() {
    if (!this._root || this._waitingForColumns || !this._box.clientWidth) return;
    const width = this._box.clientWidth;
    const control = this._root.querySelector(":scope > .ct-data-table-measure > span").getBoundingClientRect().width;
    if (!this._natural || this._width !== width || this._control !== control || this._appliedFold !== this.folded) {
      this._root.style.removeProperty("--_ct-table-row");
      this._root.style.removeProperty("--_ct-table-content");
      if (!control || !this.SizeColumns(width)) return;
      this._appliedFold = this.folded;
    }

    if (!this._model.scroll) return;
    if (this._first) this.MeasureRows();
    this.Scroll();
  }

  MeasureRows() {
    const { rows, keyOf } = this._model;
    let height = this._first.getBoundingClientRect().height;
    if (!height) return;

    // Keep a uniform scroll stride even when a later text cell needs more lines.
    const wrapping = this._model.visible?.some((column) => column.MinWidth !== undefined);
    if (wrapping) {
      for (const row of this._body.querySelectorAll(":scope > tr[data-row]")) {
        height = Math.max(height, row.getBoundingClientRect().height);
      }
    }

    if (height !== this._height || !this._root.style.getPropertyValue("--_ct-table-row")) {
      // The checkbox and disclosure use compact padding. The clipping height
      // belongs to the data cells, even when a checkbox comes first.
      const cell = this._first.querySelector(":scope > :not(.ct-data-table-action)") ?? this._first.firstElementChild;
      if (!cell) return;
      const style = cell.ownerDocument.defaultView.getComputedStyle(cell);
      const content = height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - parseFloat(style.borderBottomWidth);
      const top = wrapping && this._model.virtual && this._height && !this._reset ? this.PortTop() - this._body.getBoundingClientRect().top : 0;
      const anchor = this.metrics.IndexAt(top);
      this._root.style.setProperty("--_ct-table-row", `${height}px`);
      this._root.style.setProperty("--_ct-table-content", `${Math.max(1, content)}px`);
      if (top > 0 && anchor < rows.length) this._port.scrollTop += anchor * (height - this.metrics.height);
      this._height = height;
      this.metrics.height = height;
    }

    if (this._observed.size === 1 || !this._model.virtual) return;
    let changed = false;
    for (const row of this._observed) {
      if (row === this._first) continue;
      const key = keyOf(rows[Number(row.dataset.detail)]);
      const size = row.getBoundingClientRect().height;
      if (this._sizes.get(key) !== size) {
        this._sizes.set(key, size);
        changed = true;
      }
    }

    if (!changed) return;
    const top = this.PortTop() - this._body.getBoundingClientRect().top;
    const anchor = this.metrics.IndexAt(top);
    const offset = this.metrics.Offset(anchor);
    this.SetMetrics();
    if (top > 0 && anchor < rows.length) this._port.scrollTop += this.metrics.Offset(anchor) - offset;
  }

  PortTop() {
    return this._viewport ? 0 : this._port.getBoundingClientRect().top + this._port.clientTop;
  }

  Scroll() {
    if (!this._root || !this._model.scroll) return;
    const top = this.PortTop();
    const bounds = this._table.getBoundingClientRect();
    if (this._reset) {
      this._reset = false;
      if (bounds.top < top) {
        this._port.scrollTop += bounds.top - top;
        this.Scroll();

        return;
      }
    }

    // Horizontal overflow creates a separate sticky containing block.
    const header = this._head;
    const height = header.getBoundingClientRect().height;
    if (height !== this._headerHeight) {
      this._headerHeight = height;
      this._root.style.setProperty("--_ct-table-header", `${height}px`);
    }

    const shift = this._box.hasAttribute("data-overflow") ? Math.max(0, Math.min(top - bounds.top, bounds.height - height)) : 0;
    if (shift !== this._shift) {
      this._shift = shift;
      header.style.transform = shift ? `translateY(${shift}px)` : "";
    }

    if (!this._model.virtual) return;
    const range = this.metrics.Range(top - bounds.top - height, this._port.clientHeight, this.range);
    if (range === this.range) return;
    this.range = range;
    this._update();
  }
}
