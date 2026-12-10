import { CT } from "../CTFramework.js";
import { Guid } from "../utils/Guid.js";
import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";

const html = CT.Html;
const IsId = (value) => (typeof value === "string" && value.trim().length > 0) || Number.isFinite(value);
const IsLabel = (value) => typeof value === "string" && value.trim().length > 0;
const Matches = (item, query) => !query || [item.Label, item.Description ?? "", ...(item.Keywords ?? [])].some((text) => text.toLowerCase().includes(query));

const ValidateSettings = (props) => {
  const { Sections = [] } = props;
  if (!Array.isArray(Sections)) throw new TypeError("SettingsLayout Sections must be an array.");
  for (const name of ["Value", "DefaultValue"]) {
    if (props[name] !== undefined && !IsId(props[name])) throw new TypeError(`SettingsLayout ${name} must be a non-empty string or finite number.`);
  }

  for (const name of ["Query", "DefaultQuery"]) {
    if (props[name] !== undefined && typeof props[name] !== "string") throw new TypeError(`SettingsLayout ${name} must be a string.`);
  }

  for (const name of ["Label", "SearchLabel", "EmptyLabel"]) {
    if (props[name] !== undefined && !IsLabel(props[name])) throw new TypeError(`SettingsLayout ${name} must be a non-empty string.`);
  }

  for (const name of ["OnChange", "OnQueryChange"]) {
    if (props[name] !== undefined && typeof props[name] !== "function") throw new TypeError(`SettingsLayout ${name} must be a function.`);
  }

  const ids = new Set();
  for (const section of Sections) {
    if (!section || !IsId(section.Id) || !IsLabel(section.Title)) throw new TypeError("SettingsLayout sections require an Id and Title.");
    if (ids.has(section.Id)) throw new TypeError("SettingsLayout section Id must be unique.");
    ids.add(section.Id);
    if (section.Description !== undefined && typeof section.Description !== "string") throw new TypeError("SettingsLayout section Description must be a string.");
    if (section.Items !== undefined && !Array.isArray(section.Items)) throw new TypeError("SettingsLayout section Items must be an array.");

    const itemIds = new Set();
    for (const item of section.Items ?? []) {
      if (!item || !IsId(item.Id) || !IsLabel(item.Label) || !Object.hasOwn(item, "Control")) throw new TypeError("SettingsLayout items require an Id, Label and Control.");
      if (itemIds.has(item.Id)) throw new TypeError("SettingsLayout item Id must be unique within its section.");
      itemIds.add(item.Id);
      if (item.Description !== undefined && typeof item.Description !== "string") throw new TypeError("SettingsLayout item Description must be a string.");
      if (item.Keywords !== undefined && (!Array.isArray(item.Keywords) || item.Keywords.some((keyword) => typeof keyword !== "string"))) throw new TypeError("SettingsLayout item Keywords must be an array of strings.");
    }
  }
};

export class SettingsLayoutComponent extends Component {
  constructor(props) {
    super(props);

    this.state = { Value: props.DefaultValue, Query: props.DefaultQuery ?? "" };
    this._ids = new Map();
    this._focus = null;
  }

  ComponentOnUpdate() {
    const active = this._focus;
    this._focus = null;
    const root = this.vnode?.dom;
    if (!active || !root?.isConnected) return;
    const doc = root.ownerDocument;
    // Do not take focus back if another handler deliberately moved it elsewhere.
    if (doc.activeElement !== active && doc.activeElement !== doc.body) return;
    if (!root.contains(active) || active.closest("[hidden]")) {
      root.querySelector(".ct-settings-search")?.focus();
    } else if (doc.activeElement === doc.body) {
      active.focus();
    }
  }

  GetValue() {
    const sections = this.props.Sections ?? [];
    const preferred = this.props.Value !== undefined ? this.props.Value : this.state.Value;

    return sections.find((section) => section.Id === preferred)?.Id ?? sections[0]?.Id ?? null;
  }

  GetQuery() {
    return this.props.Query !== undefined ? this.props.Query : this.state.Query;
  }

  ChangeQuery(query) {
    if (query === this.GetQuery()) return;
    if (this.props.Query === undefined) this.SetState({ Query: query });
    this.props.OnQueryChange?.(query);
  }

  Select(id) {
    if (!(this.props.Sections ?? []).some((section) => section.Id === id)) return;
    const changed = id !== this.GetValue();
    const clearQuery = this.GetQuery() !== "";
    const state = {};
    if (this.props.Value === undefined && changed) state.Value = id;
    if (this.props.Query === undefined && clearQuery) state.Query = "";
    if (Object.keys(state).length) this.SetState(state);

    if (clearQuery) this.props.OnQueryChange?.("");
    if (changed) this.props.OnChange?.(id);
  }

  RenderRow(item, id, query) {
    return {
      ...html`<li class="ct-settings-row" ${CT.Attr("hidden", !Matches(item, query))}>
        <div class="ct-settings-text">
          <span class="ct-settings-label" ${CT.Attr("id", `${id}-label`)}>${item.Label}</span>
          ${item.Description ? html`<span class="ct-settings-description ct-muted" ${CT.Attr("id", `${id}-description`)}>${item.Description}</span>` : null}
        </div>
        <div class="ct-settings-control" role="group" ${CT.Attr("aria-labelledby", `${id}-label`)} ${CT.Attr("aria-describedby", item.Description ? `${id}-description` : null)}>${item.Control}</div>
      </li>`,
      key: item.Id,
    };
  }

  RenderSection(section, selected, query) {
    const ids = this._ids.get(section.Id);
    const items = section.Items ?? [];
    const shown = query ? items.some((item) => Matches(item, query)) : section.Id === selected;

    return {
      ...html`<section class="ct-settings-section" ${CT.Attr("hidden", !shown)} ${CT.Attr("aria-labelledby", `${ids.Id}-heading`)}>
        <h3 ${CT.Attr("id", `${ids.Id}-heading`)}>${section.Title}</h3>
        ${section.Description ? html`<p class="ct-muted" ${CT.Attr("hidden", Boolean(query))}>${section.Description}</p>` : null}
        <ul class="ct-settings-rows">
          ${items.map((item) => this.RenderRow(item, ids.Items.get(item.Id), query))}
        </ul>
      </section>`,
      key: section.Id,
    };
  }

  Render() {
    ValidateSettings(this.props);
    const { Sections = [], Label = "Settings", SearchLabel = "Search settings", EmptyLabel = "No matching settings." } = this.props;
    const selected = this.GetValue();
    const text = this.GetQuery();
    const query = text.trim().toLowerCase();
    const root = this.vnode?.dom;
    const active = root?.ownerDocument.activeElement;
    this._focus = active && root.contains(active) ? active : null;
    this._ids = new Map(
      Sections.map((section) => {
        const previous = this._ids.get(section.Id);

        return [
          section.Id,
          {
            Id: previous?.Id ?? `ct-settings-${Guid()}`,
            Items: new Map((section.Items ?? []).map((item) => [item.Id, previous?.Items.get(item.Id) ?? `ct-setting-${Guid()}`])),
          },
        ];
      }),
    );
    const hasResults = query ? Sections.some((section) => (section.Items ?? []).some((item) => Matches(item, query))) : Sections.length > 0;

    return html`<div class="ct-settings-layout" role="group" ${CT.Attr("aria-label", Label)}>
      <div class="ct-settings-grid">
        <nav class="ct-settings-nav" ${CT.Attr("aria-label", Label)}>
          <label class="ct-settings-search-label">
            ${SearchLabel}
            <input type="search" class="ct-settings-search" ${CT.Attr("value", text)} ${CT.On("input", (event) => this.ChangeQuery(event.target.value))} />
          </label>
          <ul>
            ${Sections.map((section) => ({
              ...html`<li><button type="button" ${CT.Attr("aria-current", !query && section.Id === selected ? "true" : null)} ${CT.On("click", () => this.Select(section.Id))}>${section.Title}</button></li>`,
              key: section.Id,
            }))}
          </ul>
        </nav>
        <div class="ct-settings-content" aria-live="polite">
          ${Sections.map((section) => this.RenderSection(section, selected, query))}
          <p class="ct-settings-empty ct-muted" ${CT.Attr("hidden", hasResults)}>${EmptyLabel}</p>
        </div>
      </div>
    </div>`;
  }
}

export const SettingsLayout = (options = {}) => {
  ValidateSettings(options);

  return CreateComponent(SettingsLayoutComponent, options);
};
