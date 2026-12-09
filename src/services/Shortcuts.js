const modifiers = new Set(["Mod", "Ctrl", "Alt", "Shift"]);
const reserved = new Set(["n", "t", "w", "tab", "shift+n", "shift+t", "shift+w", "shift+c", "shift+i", "shift+j"]);
const IsMac = () => /Mac|iPhone|iPad|iPod/i.test(globalThis.navigator?.userAgentData?.platform ?? globalThis.navigator?.platform ?? "");
const Readable = typeof CT_SHORTCUT_WARNINGS === "undefined" || CT_SHORTCUT_WARNINGS;
const entries = [];

const ParseKeys = (keys) => {
  if (typeof keys !== "string") throw new TypeError("Shortcut Keys must be text.");
  // A final plus sign can itself be the key, including in Mod++.
  const plus = keys === "+" || keys.endsWith("++");
  const parts = keys === "+" ? [] : (plus ? keys.slice(0, -2) : keys).split("+");
  const key = plus ? "+" : parts.pop();
  if (!key || /\s/.test(key) || parts.some((part) => !modifiers.has(part)) || new Set(parts).size !== parts.length) {
    throw new TypeError('Shortcut Keys must use Mod, Ctrl, Alt or Shift followed by a key, such as "Mod+I". Use "Space" for the space bar.');
  }

  return { Key: key, Mod: parts.includes("Mod"), Ctrl: parts.includes("Ctrl"), Alt: parts.includes("Alt"), Shift: parts.includes("Shift") };
};

const ControlKey = (entry, mac) => entry.Ctrl || (entry.Mod && !mac);
const Display = (entry, mac) => {
  const key = entry.Key.length === 1 ? entry.Key.toUpperCase() : entry.Key;
  if (mac) return `${entry.Ctrl ? "⌃" : ""}${entry.Alt ? "⌥" : ""}${entry.Shift ? "⇧" : ""}${entry.Mod ? "⌘" : ""}${key}`;

  return [ControlKey(entry, mac) && "Ctrl", entry.Alt && "Alt", entry.Shift && "Shift", key].filter(Boolean).join("+");
};

const Matches = (event, entry, mac) => {
  const key = entry.Key.toLowerCase();
  // For a printable symbol the shift key may be needed just to produce the symbol.
  const symbol = key.length === 1 && !/[\p{L}\p{N}]/u.test(key);
  const actual = event.key === " " ? "space" : event.key.toLowerCase();

  return event.ctrlKey === ControlKey(entry, mac) && event.metaKey === (entry.Mod && mac) && event.altKey === entry.Alt && (event.shiftKey === entry.Shift || (symbol && !entry.Shift)) && actual === key;
};

const InField = (path) => {
  const target = path.find((element) => typeof element?.closest === "function");

  return Boolean(target?.isContentEditable || target?.closest("input, textarea, select"));
};

const OnKeyDown = (event) => {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.key === "Dead" || event.getModifierState("AltGraph")) return;
  const doc = event.currentTarget;
  const path = event.composedPath();
  const targetModal = path.find((element) => element?.matches?.("dialog[open]:modal"));
  const modal = targetModal ?? doc.activeElement?.closest("dialog[open]:modal") ?? doc.querySelector("dialog[open]:modal");
  const mac = IsMac();
  const inField = InField(path);
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index];
    if (entry.Document !== doc || (entry.Modal ?? null) !== modal || (!entry.InFields && inField) || !Matches(event, entry.Parsed, mac)) continue;
    if (entry.When && !entry.When()) continue;

    event.preventDefault();
    entry.Run(event);

    return;
  }
};

const Format = (keys) => Display(ParseKeys(keys), IsMac());

const Register = (list, scope = globalThis.document?.activeElement) => {
  if (!Array.isArray(list)) throw new TypeError("Shortcuts.Register expects an array.");
  const doc = scope?.ownerDocument ?? globalThis.document;
  if (!doc) throw new Error("Shortcuts.Register requires a browser document.");

  const modal = scope?.closest("dialog") ?? null;
  const added = list.map((entry) => {
    if (typeof entry?.Label !== "string" || !entry.Label.trim() || typeof entry.Run !== "function") throw new TypeError("Each shortcut requires a Label and a Run function.");
    if (entry.When !== undefined && typeof entry.When !== "function") throw new TypeError("Shortcut When must be a function.");
    if (entry.InFields !== undefined && typeof entry.InFields !== "boolean") throw new TypeError("Shortcut InFields must be a boolean.");

    return { ...entry, Parsed: ParseKeys(entry.Keys), Modal: modal, Document: doc };
  });
  if (!added.length) return () => {};

  const mac = IsMac();
  for (const { Parsed: parsed } of added) {
    const command = mac ? parsed.Mod : ControlKey(parsed, mac);
    const combination = `${parsed.Shift ? "shift+" : ""}${parsed.Key.toLowerCase()}`;
    if (Readable && command && !parsed.Alt && !(mac && parsed.Ctrl) && reserved.has(combination)) console.warn(`The browser may reserve ${Display(parsed, mac)}. Choose a different shortcut.`);
  }

  if (!entries.some((entry) => entry.Document === doc)) doc.addEventListener("keydown", OnKeyDown);
  entries.push(...added);

  let active = true;

  return () => {
    if (!active) return;
    active = false;
    for (const entry of added) {
      const index = entries.indexOf(entry);
      if (index !== -1) entries.splice(index, 1);
    }

    if (!entries.some((entry) => entry.Document === doc)) doc.removeEventListener("keydown", OnKeyDown);
  };
};

const List = () => entries.map(({ Keys, Label, Parsed }) => ({ Keys, Label, Text: Display(Parsed, IsMac()) }));

export const Shortcuts = Object.freeze({ Register, Format, List });
