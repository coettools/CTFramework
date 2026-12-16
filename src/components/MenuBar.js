import { CT } from "../CTFramework.js";
import { Shortcuts } from "../services/Shortcuts.js";
import { Guid } from "../utils/Guid.js";
import { IsPlainClick } from "../utils/Links.js";
import { MenuBarDestination, MenuBarMatch, PositionMenuBar, ValidateMenuBar } from "../utils/MenuBarModel.js";
import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";

const html = CT.Html;
const attr = CT.Attr;

// Do not reconcile mutable CT template slots with themselves on parent updates.
class MenuBarSlot extends Component {
  ShouldComponentUpdate(next) {
    return next.Content !== this.props.Content;
  }

  Render() {
    return html`<div ${attr("className", this.props.ClassName)}>${this.props.Content}</div>`;
  }
}

export class MenuBarComponent extends Component {
  constructor(props) {
    super(props);
    this._id = `ct-menubar-${Guid()}`;
    this._nodes = new Map();
    this._elements = new Map();
    this._open = [];
    this._top = null;
    this._returnFocus = null;
    this._timer = null;
    this._pointerPending = false;
    this._pointerTimer = null;
    this._query = "";
    this._queryTime = 0;
    this._onPosition = () => this.Position();
  }

  ComponentOnMount() {
    const root = this.vnode.dom;
    const doc = root.ownerDocument;
    this._events = new AbortController();
    const { signal } = this._events;
    this.SyncElements();
    root.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button === 0 && this.NodeFrom(event.target)) {
          this.CancelPointer();
          this._pointerPending = true;
          this.RememberFocus();
        }
      },
      { signal, capture: true },
    );
    root.addEventListener(
      "click",
      (event) => {
        try {
          this.Click(event);
        } finally {
          this.CancelPointer();
        }
      },
      { signal },
    );
    root.addEventListener("contextmenu", () => this.CancelPointer(), { signal });
    root.addEventListener(
      "auxclick",
      (event) => {
        const node = this.NodeFrom(event.target);
        if (event.button === 1 && node?.Href && !node.Disabled) this.Close(true);
      },
      { signal },
    );
    root.addEventListener("pointerover", (event) => this.PointerOver(event), { signal });
    root.addEventListener(
      "pointerout",
      (event) => {
        const node = this.NodeFrom(event.target);
        if (node && !this._elements.get(node.key)?.button.contains(event.relatedTarget)) this.CancelHover();
      },
      { signal },
    );
    doc.addEventListener(
      "pointerup",
      () => {
        if (!this._pointerPending) return;
        // Touch may dispatch click after pointerup and an intervening focusout.
        // Release the guard even when the gesture produces no click.
        clearTimeout(this._pointerTimer);
        this._pointerTimer = setTimeout(() => this.CancelPointer(), 500);
      },
      { signal },
    );
    doc.addEventListener(
      "pointercancel",
      () => {
        this.CancelPointer();
        this.CancelHover();
      },
      { signal },
    );
    root.addEventListener("keydown", (event) => this.Navigate(event), { signal });
    root.addEventListener(
      "focusin",
      (event) => {
        const node = this.NodeFrom(event.target);
        if (!node) return;
        if (!root.contains(event.relatedTarget) && event.relatedTarget) this._returnFocus = event.relatedTarget;
        if (node.parent === null) this.SetTop(node.key);
      },
      { signal },
    );
    root.addEventListener(
      "focusout",
      () => {
        queueMicrotask(() => {
          if (!this._events || this._changing || this._pointerPending) return;
          if (!root.contains(doc.activeElement)) {
            this.Close(false);
            this._returnFocus = null;
          }
        });
      },
      { signal },
    );
    root.addEventListener("toggle", (event) => this.NativeToggle(event), { signal, capture: true });
    doc.addEventListener(
      "pointerdown",
      (event) => {
        if (!root.contains(event.target)) this.Close(false);
      },
      { signal, capture: true },
    );
    doc.defaultView.addEventListener("blur", () => this.Close(false), { signal });

    this._removeShortcut = Shortcuts.Register(
      [
        {
          Keys: "F10",
          Label: this.props.Label ?? "Application menu",
          InFields: true,
          When: () => this.ShortcutAvailable(),
          Run: () => {
            this.RememberFocus();
            this.Close(false);
            this.Focus(MenuBarDestination(this._menus, null, "first"));
          },
        },
      ],
      root,
    );
  }

  ComponentOnUpdate() {
    this.CancelHover();
    this.SyncElements();
    const active = this.vnode.dom.ownerDocument.activeElement;
    if (this._focusBefore && (!active || active === this.vnode.dom.ownerDocument.body || !active.isConnected)) {
      const node = this._nodes.get(this._focusBefore);
      if (node && (node.parent === null || this._open.includes(node.parent))) this.Focus(node);
      else this.Focus(this._nodes.get(this._open.at(-1) ?? this._top));
    }

    this._focusBefore = null;
    this.TrackPosition();
    this.Position();
  }

  ComponentOnUnmount() {
    this.Close(false);
    this._events?.abort();
    this._events = null;
    this._removeShortcut?.();
    this._removeShortcut = null;
    this._elements.clear();
    this._returnFocus = null;
  }

  ShortcutAvailable() {
    const root = this.vnode.dom;
    if (!this._menus.length || !root.isConnected || !root.getClientRects().length || root.closest("[hidden], [inert]")) return false;
    const { activeElement, body, documentElement } = root.ownerDocument;
    let scope = root;
    while (scope.parentElement && !scope.__ctRootComponent) scope = scope.parentElement;

    return activeElement === body || activeElement === documentElement || scope.contains(activeElement);
  }

  NodeFrom(target) {
    const element = target?.closest?.("[data-ct-menu-key]");
    if (!element || !this.vnode.dom.contains(element)) return null;

    return this._nodes.get(element.dataset.ctMenuKey) ?? null;
  }

  RememberFocus() {
    const active = this.vnode.dom.ownerDocument.activeElement;
    if (active && !this.vnode.dom.contains(active)) this._returnFocus = active;
  }

  SetTop(key) {
    this._top = key;
    for (const item of this._menus) {
      const button = this._elements.get(item.key)?.button;
      if (button) button.tabIndex = item.key === key ? 0 : -1;
    }
  }

  Focus(node) {
    if (!node) return;
    if (node.parent === null) this.SetTop(node.key);
    this._elements.get(node.key)?.button?.focus({ preventScroll: node.parent === null });
  }

  CancelHover() {
    clearTimeout(this._timer);
    this._timer = null;
  }

  CancelPointer() {
    clearTimeout(this._pointerTimer);
    this._pointerTimer = null;
    this._pointerPending = false;
  }

  CloseFrom(depth) {
    this.CancelHover();
    const closing = this._open.splice(depth);
    this._changing = true;

    try {
      for (const key of closing.reverse()) {
        const elements = this._elements.get(key);
        elements?.button?.setAttribute("aria-expanded", "false");
        if (elements?.panel?.matches(":popover-open")) elements.panel.hidePopover();
      }
    } finally {
      this._changing = false;
    }

    this._query = "";
    this.TrackPosition();
  }

  Close(restore = true) {
    this.CancelPointer();
    this.CloseFrom(0);
    if (restore) {
      const target = this._returnFocus;
      this._returnFocus = null;
      if (target?.isConnected && !target.closest?.("[hidden], [inert], :disabled")) target.focus({ preventScroll: true });
      if (this.vnode.dom.ownerDocument.activeElement !== target) this.Focus(this._nodes.get(this._top));
    }
  }

  Open(node, focus = null) {
    if (!node?.children || node.Disabled) return;
    this.RememberFocus();
    const depth = node.parent === null ? 0 : this._open.indexOf(node.parent) + 1;
    if (node.parent !== null && depth === 0) return;
    if (this._open[depth] !== node.key) {
      this.CloseFrom(depth);
      const elements = this._elements.get(node.key);
      if (!elements?.panel) return;
      elements.panel.showPopover();
      this._open.push(node.key);
      elements.button.setAttribute("aria-expanded", "true");
    }
    if (node.parent === null) this.SetTop(node.key);
    this.TrackPosition();
    this.Position();
    if (focus) this.Focus(MenuBarDestination(node.children, null, focus));
  }

  Select(node) {
    if (!node || node.Disabled) return;
    if (node.children) {
      this.Open(node, "first");

      return;
    }

    this.Close(true);
    node.OnSelect?.();
  }

  Click(event) {
    const node = this.NodeFrom(event.target);
    if (!node) return;
    this.Focus(node);
    if (node.Disabled) return;
    if (node.Href) {
      if (!node.OnSelect || !IsPlainClick(event)) {
        this.Close(true);

        return;
      }

      event.preventDefault();
    }
    if (node.parent === null && this._open[0] === node.key) this.Close(true);
    else this.Select(node);
  }

  PointerOver(event) {
    if (event.pointerType === "touch") return;
    const node = this.NodeFrom(event.target);
    if (!node || this._elements.get(node.key)?.button.contains(event.relatedTarget)) return;
    this.CancelHover();
    if (node.parent === null) {
      if (this._open.length && !node.Disabled) {
        this.Open(node);
        this.Focus(node);
      }

      return;
    }

    const depth = this._open.indexOf(node.parent) + 1;
    if (!depth) return;
    this.Focus(node);
    if (this._open[depth] === node.key) return;
    this.CloseFrom(depth);
    if (node.children && !node.Disabled) {
      this._timer = setTimeout(() => {
        this._timer = null;
        this.Open(this._nodes.get(node.key));
      }, 180);
    }
  }

  MoveTop(node, direction, open = this._open.length > 0) {
    const top = node.parent === null ? node : this._nodes.get(this._open[0]);
    const next = MenuBarDestination(this._menus, top, direction);
    this.Focus(next);
    if (open) this.Open(next, "first");
  }

  Navigate(event) {
    const node = this.NodeFrom(event.target);
    if (!node || event.defaultPrevented || event.isComposing) return;
    if (node.Href && !node.Disabled && event.key === "Enter") {
      // Native Enter generates a click with the browser's modifier keys intact.
      if (event.repeat) event.preventDefault();

      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const top = node.parent === null;
    const items = top ? this._menus : (this._nodes.get(node.parent)?.children ?? []);
    if (event.key === "Tab") {
      this.Close(false);
      if (!top) this.Focus(this._nodes.get(this._top));
      this._returnFocus = null;

      return;
    }

    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Enter", " ", "Escape"];
    if (!keys.includes(event.key)) {
      if (event.key.length === 1) this.Typeahead(event, items, node);

      return;
    }

    event.preventDefault();
    event.stopPropagation();
    this.CancelHover();
    this._query = "";
    switch (event.key) {
      case "Escape":
        if (!top && this._open.indexOf(node.parent) > 0) {
          const parent = this._nodes.get(node.parent);
          this.CloseFrom(this._open.indexOf(node.parent));
          this.Focus(parent);
        } else this.Close(true);
        break;
      case "Enter":
      case " ":
        if (event.repeat) break;
        if (node.Href && !node.Disabled) this._elements.get(node.key).button.click();
        else this.Select(node);
        break;
      case "ArrowDown":
      case "ArrowUp":
        if (top) this.Open(node, event.key === "ArrowUp" ? "last" : "first");
        else {
          this.CloseFrom(this._open.indexOf(node.parent) + 1);
          this.Focus(MenuBarDestination(items, node, event.key === "ArrowUp" ? "previous" : "next"));
        }

        break;
      case "Home":
      case "End":
        if (!top) this.CloseFrom(this._open.indexOf(node.parent) + 1);
        if (top) this.MoveTop(node, event.key === "Home" ? "first" : "last");
        else this.Focus(MenuBarDestination(items, node, event.key === "Home" ? "first" : "last"));
        break;
      case "ArrowRight":
        if (!top && node.children && !node.Disabled) this.Open(node, "first");
        else this.MoveTop(node, "next");
        break;
      case "ArrowLeft":
        if (!top && this._open.indexOf(node.parent) > 0) {
          const parent = this._nodes.get(node.parent);
          this.CloseFrom(this._open.indexOf(node.parent));
          this.Focus(parent);
        } else this.MoveTop(node, "previous");
        break;
    }
  }

  Typeahead(event, items, node) {
    event.preventDefault();
    event.stopPropagation();
    this.CancelHover();
    const now = Date.now();
    const letter = event.key.toLocaleLowerCase();
    this._query = now - this._queryTime > 600 ? letter : this._query + letter;
    this._queryTime = now;
    const repeated = [...this._query].every((character) => character === letter);
    const query = repeated ? letter : this._query;
    const match = MenuBarMatch(items, node, query, !repeated && query.length > 1);
    if (!match) return;
    if (node.parent !== null) this.CloseFrom(this._open.indexOf(node.parent) + 1);
    // Closing child menus resets search; retain this multi-character query.
    this._query = repeated ? letter : query;
    this.Focus(match);
    if (node.parent === null && this._open.length && !match.Disabled) this.Open(match);
  }

  NativeToggle(event) {
    const entry = [...this._elements].find(([, elements]) => elements.panel === event.target);
    if (!entry || event.target.matches(":popover-open")) return;
    const depth = this._open.indexOf(entry[0]);
    if (depth >= 0) this.CloseFrom(depth);
  }

  TrackPosition() {
    if (!this._open.length) {
      this._tracking?.abort();
      this._sizes?.disconnect();
      this._tracking = null;
      this._sizes = null;

      return;
    }
    if (!this._tracking) {
      this._tracking = new AbortController();
      const { signal } = this._tracking;
      const view = this.vnode.dom.ownerDocument.defaultView;
      view.addEventListener("resize", this._onPosition, { signal });
      view.addEventListener("scroll", this._onPosition, { signal, capture: true });
      view.visualViewport?.addEventListener("resize", this._onPosition, { signal });
      view.visualViewport?.addEventListener("scroll", this._onPosition, { signal });
      if (view.ResizeObserver) this._sizes = new view.ResizeObserver(this._onPosition);
    }

    this._sizes?.disconnect();
    for (const key of this._open) {
      const elements = this._elements.get(key);
      if (!elements) continue;
      this._sizes?.observe(elements.button);
      this._sizes?.observe(elements.panel);
    }
  }

  Position() {
    const doc = this.vnode.dom.ownerDocument;
    const visual = doc.defaultView.visualViewport;
    const viewport = { left: visual?.offsetLeft ?? 0, top: visual?.offsetTop ?? 0, width: visual?.width ?? doc.documentElement.clientWidth, height: visual?.height ?? doc.documentElement.clientHeight };
    for (const key of this._open) {
      const elements = this._elements.get(key);
      if (!elements?.panel?.matches(":popover-open")) continue;
      const { panel, button } = elements;
      panel.style.maxWidth = `${Math.max(0, viewport.width - 16)}px`;
      panel.style.maxHeight = `${Math.max(0, viewport.height - 16)}px`;
      const position = PositionMenuBar(button.getBoundingClientRect(), panel.getBoundingClientRect(), viewport, this._nodes.get(key).parent !== null);
      panel.style.left = `${position.left}px`;
      panel.style.top = `${position.top}px`;
      panel.dataset.placement = position.side;
    }
  }

  SyncElements() {
    const root = this.vnode.dom;
    const next = new Map();
    for (const button of root.querySelectorAll("[data-ct-menu-key]")) {
      if (this._nodes.has(button.dataset.ctMenuKey)) next.set(button.dataset.ctMenuKey, { button });
    }

    for (const panel of root.querySelectorAll("[data-ct-menu-panel]")) {
      const entry = next.get(panel.dataset.ctMenuPanel);
      if (entry) entry.panel = panel;
    }

    for (const [key, elements] of this._elements) {
      if (!this._open.includes(key) && elements.panel?.matches(":popover-open")) elements.panel.hidePopover();
    }

    this._elements = next;
    for (const [key, elements] of next) {
      if (!elements.panel) continue;
      const open = this._open.includes(key);
      elements.button.setAttribute("aria-expanded", String(open));
      if (open && !elements.panel.matches(":popover-open")) elements.panel.showPopover();
    }

    this.SetTop(this._top);
  }

  BuildNodes() {
    const previous = this._nodes;
    const next = new Map();
    const Visit = (items, parent = null) =>
      items.map((item, index) => {
        if (item.Type) return { ...item, key: `${parent}/${item.Type}/${index}` };
        const key = JSON.stringify([parent, item.Id]);
        const node = { ...item, key, parent, domId: previous.get(key)?.domId ?? `${this._id}-${Guid()}` };
        next.set(key, node);
        if (item.Items !== undefined) {
          const children = item.Items.length ? item.Items : [{ Id: "empty", Label: "Nothing here yet", Disabled: true }];
          node.entries = Visit(children, key);
          node.children = node.entries.filter((entry) => !entry.Type);
        }

        return node;
      });
    this._menus = Visit(this.props.Menus ?? []);
    this._nodes = next;
    const length = this._open.findIndex((key) => !next.get(key)?.children || next.get(key).Disabled);
    if (length >= 0) this._open = this._open.slice(0, length);
    if (!this._menus.some((node) => node.key === this._top)) this._top = MenuBarDestination(this._menus, null, "first")?.key ?? null;
  }

  RenderItem(node) {
    if (node.Type === "separator") return { ...html`<div class="ct-menu-separator" role="separator"></div>`, key: node.key };
    if (node.Type === "label") return { ...html`<div class="ct-menu-label" role="presentation">${node.Label}</div>`, key: node.key };
    const top = node.parent === null;
    if (node.Href && !node.Disabled) {
      return {
        ...html`<a
          role="menuitem"
          tabindex="-1"
          ${attr("className", node.Current ? "ct-menu-item ct-menu-item-current" : "ct-menu-item")}
          ${attr("href", node.Href)}
          ${attr("id", node.domId)}
          ${attr("data-ct-menu-key", node.key)}
          ${attr("aria-current", node.Current ? "page" : null)}
          ${attr("aria-labelledby", `${node.domId}-label`)}
          ${attr("aria-describedby", node.Description ? `${node.domId}-description` : null)}
        >
          <span class="ct-menu-check" aria-hidden="true"></span>
          <span class="ct-menu-text"
            ><span ${attr("id", `${node.domId}-label`)}>${node.Label}</span>
            ${node.Description ? html`<span class="ct-menu-description" ${attr("id", `${node.domId}-description`)}>${node.Description}</span>` : null}
          </span>
          ${node.Shortcut ? html`<span class="ct-menu-shortcut" aria-hidden="true">${Shortcuts.Format(node.Shortcut)}</span>` : null}
        </a>`,
        key: node.key,
      };
    }

    const button = {
      ...html`<button
        type="button"
        ${attr("className", top ? "ct-menubar-item" : "ct-menu-item")}
        ${attr("id", node.domId)}
        ${attr("data-ct-menu-key", node.key)}
        ${attr("role", node.Checked === undefined || top ? "menuitem" : "menuitemcheckbox")}
        ${attr("tabindex", top && node.key === this._top ? 0 : -1)}
        ${attr("aria-disabled", node.Disabled ? "true" : null)}
        ${attr("aria-checked", !top && node.Checked !== undefined ? String(node.Checked) : null)}
        ${attr("aria-haspopup", node.children ? "menu" : null)}
        ${attr("aria-expanded", node.children ? String(this._open.includes(node.key)) : null)}
        ${attr("aria-controls", node.children ? `${node.domId}-panel` : null)}
        ${attr("aria-labelledby", `${node.domId}-label`)}
        ${attr("aria-describedby", node.Description ? `${node.domId}-description` : null)}
      >
        ${top ? null : html`<span class="ct-menu-check" aria-hidden="true">${node.Checked ? "✓" : ""}</span>`}
        <span class="ct-menu-text"
          ><span ${attr("id", `${node.domId}-label`)}>${node.Label}</span>
          ${node.Description ? html`<span class="ct-menu-description" ${attr("id", `${node.domId}-description`)}>${node.Description}</span>` : null}
        </span>
        ${node.Shortcut ? html`<span class="ct-menu-shortcut" aria-hidden="true">${Shortcuts.Format(node.Shortcut)}</span>` : null} ${!top && node.children ? html`<span class="ct-menu-arrow" aria-hidden="true">›</span>` : null}
      </button>`,
      key: node.key,
    };
    if (node.children) {
      return { ...html`<div class="ct-menu-group" role="none">${button}${this.RenderPanel(node)}</div>`, key: node.key };
    }

    return button;
  }

  RenderPanel(node) {
    return {
      ...html`<div class="ct-menu" role="menu" popover="manual" ${attr("id", `${node.domId}-panel`)} ${attr("data-ct-menu-panel", node.key)} ${attr("aria-labelledby", node.domId)}>${node.entries.map((item) => this.RenderItem(item))}</div>`,
      key: node.key,
    };
  }

  Render() {
    ValidateMenuBar(this.props);
    this._focusBefore = this.NodeFrom(this.vnode?.dom?.ownerDocument.activeElement)?.key ?? null;
    this.BuildNodes();

    return html`<div class="ct-menubar" ${attr("id", this.props.Id ?? this._id)}>
      ${this.props.Start === undefined ? null : CreateComponent(MenuBarSlot, { ClassName: "ct-menubar-start", Content: this.props.Start })}
      <div class="ct-menubar-menus" role="menubar" ${attr("aria-label", this.props.Label ?? "Application menu")}>${this._menus.map((node) => this.RenderItem(node))}</div>
      ${this.props.End === undefined ? null : CreateComponent(MenuBarSlot, { ClassName: "ct-menubar-end", Content: this.props.End })}
    </div>`;
  }
}

export const MenuBar = (options = {}) => {
  ValidateMenuBar(options);

  return CreateComponent(MenuBarComponent, options);
};
