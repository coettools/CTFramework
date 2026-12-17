import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";
import { CT } from "../CTFramework.js";
import { Tooltip } from "./Tooltip.js";

const html = CT.Html;

const GroupItems = (items) => {
  const ungrouped = [];
  const groups = new Map();

  for (const item of items) {
    if (!item.Group) {
      ungrouped.push(item);
      continue;
    }

    if (!groups.has(item.Group)) groups.set(item.Group, []);
    groups.get(item.Group).push(item);
  }

  return { ungrouped, groups };
};

export class SideNavigationComponent extends Component {
  constructor(props) {
    super(props);

    this.state = { IsOpen: true };
  }

  ToggleNavigation() {
    if (this.props.Collapsible === false) return;
    this.SetState((state) => ({ IsOpen: !state.IsOpen }));
  }

  RenderToggle(isOpen) {
    const toggleLabel = isOpen ? "Collapse" : "Expand";

    return Tooltip({
      Text: toggleLabel,
      Position: "right",
      ShowOnFocus: false,
      Content: html`
        <button type="button" class="ct-side-navigation-toggle" ${CT.Attr("aria-label", toggleLabel)} ${CT.Attr("aria-expanded", String(isOpen))} ${CT.On("click", () => this.ToggleNavigation())}>
          <span class="ct-side-navigation-collapse-icon" aria-hidden="true"></span>
        </button>
      `,
    });
  }

  RenderItem(item) {
    const { ActiveId, IsWithin, OnNavigate } = this.props;
    const active = item.Id === ActiveId;

    return html`<button type="button" ${CT.Attr("className", `ct-side-navigation-item ${active ? "is-active" : ""}`)} ${CT.Attr("aria-current", active ? (IsWithin ? "true" : "page") : null)} ${CT.On("click", () => OnNavigate?.(item))}>
      ${item.Label}
    </button>`;
  }

  RenderSelect(title, ungrouped, groups) {
    const { ActiveId, OnNavigate } = this.props;
    const items = ungrouped.concat(...groups.values());
    const active = items.findIndex((item) => item.Id === ActiveId);
    const Option = (item) => html`<option ${CT.Attr("value", item.Id)}>${item.Label}</option>`;

    // Select by position so numeric and string IDs retain their original types.
    return html`<select
      class="ct-side-navigation-select"
      ${CT.Attr("aria-label", title)}
      ${CT.Attr("disabled", !items.length)}
      ${CT.Attr("selectedIndex", active)}
      ${CT.On("change", (event) => {
        const item = items[event.target.selectedIndex];
        if (item) OnNavigate?.(item);
      })}
    >
      ${ungrouped.map(Option)} ${Array.from(groups, ([name, members]) => html`<optgroup ${CT.Attr("label", name)}>${members.map(Option)}</optgroup>`)}
    </select>`;
  }

  RenderContent(title, useSelect) {
    const { Items = [], Actions } = this.props;
    const { ungrouped, groups } = GroupItems(Items);

    return html`
      <div class="ct-side-navigation-content">
        <nav ${CT.Attr("aria-label", title)}>
          ${useSelect ? this.RenderSelect(title, ungrouped, groups) : null} ${Items.length ? ungrouped.map((item) => this.RenderItem(item)) : html`<p class="ct-muted">No navigation items.</p>`}
          ${Actions ? html`<div class="ct-side-navigation-actions">${Actions}</div>` : null}
          ${Array.from(
            groups,
            ([name, members]) => html`
              <div class="ct-side-navigation-group">
                <p class="ct-muted">${name}</p>
                <ul>
                  ${members.map((item) => html`<li>${this.RenderItem(item)}</li>`)}
                </ul>
              </div>
            `,
          )}
        </nav>
      </div>
    `;
  }

  Render() {
    const { Collapsible = true, Narrow, Title = "Navigation" } = this.props;
    const isOpen = !Collapsible || this.state.IsOpen;
    const useSelect = Narrow === "select";
    const classes = `ct-side-navigation ${isOpen ? "is-open" : "is-closed"}${useSelect ? " has-narrow-select" : ""}`;

    return html`
      <aside ${CT.Attr("className", classes)}>
        <header class="ct-side-navigation-header">${isOpen ? html`<strong>${Title}</strong>` : null} ${Collapsible ? this.RenderToggle(isOpen) : null}</header>
        ${isOpen || useSelect ? this.RenderContent(Title, useSelect) : null}
      </aside>
    `;
  }
}

export const SideNavigation = (options = {}) => CreateComponent(SideNavigationComponent, options);
