import { ValidateHref } from "./Links.js";

const ValidId = (value) => (typeof value === "string" && value.trim().length > 0) || (typeof value === "number" && Number.isFinite(value));
const RequireLabel = (value) => {
  if (typeof value !== "string" || !value.trim()) throw new TypeError("MenuBar Label must be a non-empty string.");
};

export const ValidateMenuBar = (options) => {
  if (!options || typeof options !== "object" || Array.isArray(options)) throw new TypeError("MenuBar options must be an object.");
  if (options.Label !== undefined) RequireLabel(options.Label);
  if (options.Id !== undefined && (typeof options.Id !== "string" || !options.Id.trim())) throw new TypeError("MenuBar Id must be a non-empty string.");

  const ancestors = new Set();
  const Visit = (items, top = false) => {
    if (!Array.isArray(items) || ancestors.has(items)) throw new TypeError("MenuBar Items and Menus must be non-circular arrays.");
    ancestors.add(items);
    const ids = new Set();
    for (const item of items) {
      if (!item || typeof item !== "object" || Array.isArray(item)) throw new TypeError("MenuBar entries must be objects.");
      if (item.Href !== undefined) {
        if (top || item.Type !== undefined || item.Items !== undefined || item.Checked !== undefined) {
          throw new TypeError("MenuBar Href requires a menu item without Type, Items or Checked.");
        }

        ValidateHref(item.Href, "MenuBar");
      } else if (item.Current !== undefined) throw new TypeError("MenuBar Current requires Href.");
      if (!top && item.Type === "separator") continue;
      RequireLabel(item.Label);
      if (!top && item.Type === "label") continue;
      if (item.Type !== undefined) throw new TypeError("MenuBar Type must be separator or label.");
      if (!ValidId(item.Id) || ids.has(item.Id)) throw new TypeError("MenuBar entries require unique sibling Id values.");
      ids.add(item.Id);
      for (const name of ["Disabled", "Checked", "Current"]) {
        if (item[name] !== undefined && typeof item[name] !== "boolean") throw new TypeError(`MenuBar ${name} must be a boolean.`);
      }

      for (const name of ["Shortcut", "Description"]) {
        if (item[name] !== undefined && typeof item[name] !== "string") throw new TypeError(`MenuBar ${name} must be a string.`);
      }

      if (item.OnSelect !== undefined && typeof item.OnSelect !== "function") throw new TypeError("MenuBar OnSelect must be a function.");
      if (top || item.Items !== undefined) {
        if (item.OnSelect !== undefined) throw new TypeError("MenuBar submenu entries cannot have OnSelect.");
        Visit(item.Items);
      }
    }

    ancestors.delete(items);
  };

  Visit(options.Menus ?? [], true);
};

// Disabled links keep a keyboard destination even though their address is removed.
export const MenuBarDestination = (items, current, direction) => {
  const enabled = items.filter((item) => !item.Disabled || item.Href);
  const candidates = enabled.length ? enabled : items;
  if (!candidates.length) return null;
  if (direction === "first") return candidates[0];
  if (direction === "last") return candidates.at(-1);
  const index = items.indexOf(current);
  const step = direction === "previous" ? -1 : 1;
  for (let offset = 1; offset <= items.length; offset++) {
    const item = items[(index + step * offset + items.length) % items.length];
    if (candidates.includes(item)) return item;
  }

  return candidates[0];
};

export const MenuBarMatch = (items, current, query, includeCurrent = false) => {
  const index = items.indexOf(current);
  for (let offset = includeCurrent ? 0 : 1; offset < items.length + (includeCurrent ? 0 : 1); offset++) {
    const item = items[(Math.max(-1, index) + offset + items.length) % items.length];
    if (item?.Label.trim().toLocaleLowerCase().startsWith(query)) return item;
  }

  return null;
};

export const PositionMenuBar = (anchor, panel, viewport, submenu = false) => {
  const left = viewport.left + 8;
  const top = viewport.top + 8;
  const right = viewport.left + viewport.width - 8;
  const bottom = viewport.top + viewport.height - 8;
  let side = submenu ? "right" : "bottom";
  if (submenu && anchor.right + panel.width > right && anchor.left - left > right - anchor.right) side = "left";
  if (!submenu && anchor.bottom + panel.height > bottom && anchor.top - top > bottom - anchor.bottom) side = "top";
  const x = submenu ? (side === "left" ? anchor.left - panel.width : anchor.right) : anchor.left;
  const y = submenu ? anchor.top : side === "top" ? anchor.top - panel.height : anchor.bottom;

  return { side, left: Math.max(left, Math.min(right - panel.width, x)), top: Math.max(top, Math.min(bottom - panel.height, y)) };
};
