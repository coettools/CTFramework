export const CellValue = (row, column) => (typeof column.Value === "function" ? column.Value(row) : row?.[column.Key]);

export const CanSort = (column, props) => column.Sortable ?? props.Sortable ?? false;

const directions = ["ascending", "descending"];

export const NextSort = (column, sort, unsort = false) => {
  const first = column.FirstDirection ?? "ascending";
  if (unsort && sort?.Key === column.Key && sort.Direction !== first) return null;
  const opposite = sort?.Direction === "ascending" ? "descending" : "ascending";

  return { Key: column.Key, Direction: sort?.Key === column.Key ? opposite : first };
};

const ValidKey = (key) => (typeof key === "string" && key.length > 0) || (typeof key === "number" && Number.isFinite(key));

export const ValidateCurrentRow = (key) => {
  if (key != null && !ValidKey(key)) throw new TypeError("DataTable CurrentRow must be a non-empty string, a finite number or null.");
};

export const ValidateKeys = (items, getKey, name) => {
  const keys = new Set();
  for (const item of items) {
    const key = getKey(item);
    if (!ValidKey(key)) {
      throw new Error(`DataTable ${name} must provide a non-empty string or finite number for every item.`);
    }

    if (keys.has(key)) throw new Error(`DataTable ${name} must be unique. Duplicate: ${key}`);
    keys.add(key);
  }
};

export const ColumnWidth = (column, name = "Width") => {
  const width = column[name];
  if (width === undefined) return null;
  if (Number.isFinite(width) && width > 0) return `${width}px`;
  if (typeof width === "string" && /^(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em|ch|%|vw|vh)$/i.test(width) && parseFloat(width) > 0) return width;

  throw new TypeError(`DataTable column ${column.Key} ${name} must be a positive pixel count or CSS size such as "8rem".`);
};

export const ValidateTable = (props, sort, selected) => {
  const { Columns = [], Rows = "pages", Narrow = "scroll", Label, MaxSelected, Pager = "always", OnRowActivate, Unsort } = props;
  if (!["pages", "scroll"].includes(Rows)) throw new TypeError('DataTable Rows must be "pages" or "scroll".');
  if (!["always", "auto"].includes(Pager)) throw new TypeError('DataTable Pager must be "always" or "auto".');
  if (OnRowActivate !== undefined && typeof OnRowActivate !== "function") throw new TypeError("DataTable OnRowActivate must be a function.");
  if (Unsort !== undefined && typeof Unsort !== "boolean") throw new TypeError("DataTable Unsort must be true or false.");
  ValidateCurrentRow(props.CurrentRow);
  if (!["scroll", "fold"].includes(Narrow)) throw new TypeError('DataTable Narrow must be "scroll" or "fold".');
  if ((Rows === "scroll" || Label !== undefined) && (typeof Label !== "string" || !Label.trim())) throw new TypeError('DataTable needs a nonempty Label with Rows: "scroll".');
  if (MaxSelected !== undefined && (!Number.isSafeInteger(MaxSelected) || MaxSelected < 1)) throw new RangeError("DataTable MaxSelected must be a positive integer.");
  if (!Array.isArray(selected)) throw new TypeError("DataTable Selected must be an array of row keys.");
  ValidateKeys(selected, (key) => key, "Selected keys");
  ValidateKeys(Columns, (column) => column.Key, "column Key");
  if (Columns.filter((column) => column.RowHeader).length > 1) throw new Error("DataTable allows at most one RowHeader column.");

  for (const column of Columns) {
    ColumnWidth(column);
    ColumnWidth(column, "MinWidth");
    if (column.FirstDirection !== undefined && !directions.includes(column.FirstDirection)) throw new TypeError(`DataTable column ${column.Key} FirstDirection must be ascending or descending.`);
    if (column.Align !== undefined && !["start", "end"].includes(column.Align)) throw new TypeError(`DataTable column ${column.Key} Align must be start or end.`);
    if (column.Priority !== undefined && (!Number.isSafeInteger(column.Priority) || column.Priority < 1)) throw new TypeError(`DataTable column ${column.Key} Priority must be a positive integer.`);
  }

  if (sort == null) return null;
  const column = Columns.find((item) => item.Key === sort.Key);
  if (!column || !directions.includes(sort.Direction)) throw new TypeError("DataTable Sort needs a column Key and a Direction of ascending or descending.");

  return column;
};

const TextComparer = () => {
  const language = globalThis.document?.documentElement?.lang || undefined;

  try {
    return new Intl.Collator(language, { numeric: true }).compare;
  } catch {
    return new Intl.Collator(undefined, { numeric: true }).compare;
  }
};

// Compute each key once. Native stable sort keeps ties in input order, even descending.
export const SortRows = (rows, column, direction) => {
  const present = [];
  const missing = [];
  let kind;

  for (const row of rows) {
    const cell = CellValue(row, column);
    const value = column.SortValue ? column.SortValue(row, cell) : cell;
    if (value == null || (typeof value === "string" && !value.trim())) {
      missing.push(row);
      continue;
    }

    const type = value instanceof Date ? "date" : typeof value;
    const key = type === "date" ? value.getTime() : value;
    if ((kind && type !== kind) || (type !== "string" && !Number.isFinite(key))) {
      throw new TypeError(`DataTable column "${column.Key}" has incomparable values. Use SortValue to return only numbers, text or valid dates, or null for missing values.`);
    }

    kind = type;
    present.push({ row, key });
  }

  const compare = kind === "string" ? TextComparer() : (left, right) => left - right;
  const order = direction === "descending" ? -1 : 1;
  present.sort((left, right) => order * compare(left.key, right.key));

  return present.map((entry) => entry.row).concat(missing);
};
