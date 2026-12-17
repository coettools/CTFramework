import { CT } from "../CTFramework.js";
import { IsPlainClick, ValidateHref } from "../utils/Links.js";
import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";

const html = CT.Html;
const IsLabel = (value) => typeof value === "string" && value.trim().length > 0;

class TabLinksComponent extends Component {
  ComponentOnMount() {
    this._observer = new ResizeObserver(() => this.RevealCurrent());
    this._observer.observe(this.vnode.dom);
    this.RevealCurrent();
  }

  ComponentOnUpdate(previous) {
    const { Items, Value } = this.props;
    if (Value !== previous.Value || Items.some((item, index) => item.Id !== previous.Items[index]?.Id || item.Title !== previous.Items[index]?.Title)) {
      this.RevealCurrent();
    }
  }

  ComponentOnUnmount() {
    this._observer.disconnect();
  }

  RevealCurrent() {
    // Scroll only the link strip. A route change must not move the document.
    const row = this.vnode?.dom;
    const current = row?.querySelector("a[aria-current]");
    if (!current || row.scrollWidth <= row.clientWidth) return;

    const bounds = row.getBoundingClientRect();
    const link = current.getBoundingClientRect();
    const left = bounds.left + row.clientLeft;
    const right = left + row.clientWidth;
    if (link.left < left) row.scrollLeft += link.left - left;
    else if (link.right > right) row.scrollLeft += link.right - right;
  }

  RenderLink(item) {
    const { Value, IsWithin, OnNavigate } = this.props;

    return {
      ...html`<a
        class="ct-tabs-tab"
        ${CT.Attr("href", item.Href)}
        ${CT.Attr("aria-current", item.Id === Value ? (IsWithin ? "true" : "page") : null)}
        ${CT.On("click", (event) => {
          if (IsPlainClick(event)) OnNavigate?.(event, item);
        })}
      >
        ${item.Title}
      </a>`,
      key: item.Id,
    };
  }

  Render() {
    const { Label, Items } = this.props;

    return html`<nav class="ct-tab-links ct-tabs-list" ${CT.Attr("aria-label", Label)}>${Items.map((item) => this.RenderLink(item))}</nav>`;
  }
}

export const TabLinks = (options = {}) => {
  const { Label, Items, IsWithin = false, OnNavigate } = options;
  if (!IsLabel(Label)) throw new TypeError("TabLinks Label must be a non-empty string.");
  if (!Array.isArray(Items)) throw new TypeError("TabLinks Items must be an array.");
  if (typeof IsWithin !== "boolean") throw new TypeError("TabLinks IsWithin must be a boolean.");
  if (OnNavigate !== undefined && typeof OnNavigate !== "function") throw new TypeError("TabLinks OnNavigate must be a function.");

  const ids = new Set();
  for (const item of Items) {
    if (!IsLabel(item?.Id) && !Number.isFinite(item?.Id)) throw new TypeError("TabLinks items require a non-empty string or finite number Id.");
    if (ids.has(item.Id)) throw new TypeError("TabLinks item Id must be unique.");
    if (!IsLabel(item.Title)) throw new TypeError("TabLinks item Title must be a non-empty string.");
    ValidateHref(item.Href, "TabLinks item");
    ids.add(item.Id);
  }

  return CreateComponent(TabLinksComponent, options);
};
