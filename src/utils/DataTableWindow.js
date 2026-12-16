const buffer = 6;

export const InitialRange = (count) => ({ start: 0, end: Math.min(count, 32) });

// Only expanded records have variable height. Prefix sums over those records
// keep a jump to the end independent of the number of ordinary rows.
export class DataTableWindow {
  constructor(count, height = 40, details = []) {
    this.count = count;
    this.height = height;
    this.details = details;
    this._extra = [0];

    for (const detail of details) this._extra.push(this._extra.at(-1) + detail.height);
  }

  DetailsBefore(index) {
    let low = 0;
    let high = this.details.length;

    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (this.details[middle].index < index) low = middle + 1;
      else high = middle;
    }

    return low;
  }

  Offset(index) {
    return index * this.height + this._extra[this.DetailsBefore(index)];
  }

  IndexAt(offset) {
    if (!this.details.length) return Math.max(0, Math.min(this.count, Math.floor(offset / this.height)));
    let low = 0;
    let high = this.count;

    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (this.Offset(middle + 1) <= offset) low = middle + 1;
      else high = middle;
    }

    return low;
  }

  Range(top, height, current) {
    const first = this.IndexAt(top);
    const last = Math.min(this.count, this.IndexAt(top + height) + 1);
    if (current.start <= Math.max(0, first - 1) && current.end >= Math.min(this.count, last + 1)) return current;

    return { start: Math.max(0, first - buffer), end: Math.min(this.count, last + buffer) };
  }

  // A focused record outside the viewport occupies its own one-row interval.
  // Drawing everything back to the focused record would defeat windowing.
  Intervals({ start, end }, focused) {
    const intervals = [{ start, end }];
    if (focused >= 0 && focused < start) intervals.unshift({ start: focused, end: focused + 1 });
    if (focused >= end && focused < this.count) intervals.push({ start: focused, end: focused + 1 });

    return intervals;
  }
}

export const FitColumns = (columns, sizes, available, toggleWidth, fold) => {
  const folded = new Set();
  let remaining = available - sizes.reduce((sum, width) => sum + width, 0);
  const candidates = columns.map((column, index) => ({ column, index })).filter(({ column }) => column.Priority > 1);
  candidates.sort((left, right) => right.column.Priority - left.column.Priority || right.index - left.index);

  if (fold && remaining < 0 && candidates.length) {
    remaining -= toggleWidth;
    for (const { column, index } of candidates) {
      folded.add(column.Key);
      remaining += sizes[index];
      if (remaining >= 0) break;
    }
  }

  const visible = columns.filter((column) => !folded.has(column.Key));
  const flexible = visible.filter((column) => column.Width === undefined);
  const spare = Math.max(0, remaining) / (flexible.length || 1);
  const widths = sizes.flatMap((width, index) => {
    const column = columns[index];
    if (folded.has(column.Key)) return [];

    return [column.Width === undefined ? width + spare : width];
  });

  return { folded, widths };
};
