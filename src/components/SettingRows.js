import { CT } from "../CTFramework.js";
import { IsId, IsText } from "../utils/BrowseItems.js";
import { RankText, SearchTerms } from "../utils/ComboboxSearch.js";
import { Guid } from "../utils/Guid.js";
import { RowTexts, ValidateSections } from "../utils/SettingItems.js";
import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";

const html = CT.Html;

const ValidateOptions = ({ Sections = [], Value, Query, EmptyLabel }) => {
  ValidateSections(Sections);
  if (Value !== undefined && Value !== null && !IsId(Value)) throw new TypeError("SettingRows Value must be a non-empty string, a finite number or null.");
  if (Query !== undefined && typeof Query !== "string") throw new TypeError("SettingRows Query must be a string.");
  if (EmptyLabel !== undefined && !IsText(EmptyLabel)) throw new TypeError("SettingRows EmptyLabel must be a non-empty string.");
};

// The rows to show per section. BrowseLayout finds a section by the words of all its rows together, so a section whose rows
// only match the search between them shows each row with one of the words. The list and the rows then never disagree.
const FindRows = (section, terms) => {
  const items = section.Items ?? [];
  const Matches = (item, words) => RankText([section.Title, ...RowTexts(item)].join(" ").toLowerCase(), words) >= 0;
  const found = items.filter((item) => Matches(item, terms));
  if (found.length || RankText([section.Title, ...items.flatMap(RowTexts)].join(" ").toLowerCase(), terms) < 0) return new Set(found);

  return new Set(items.filter((item) => terms.some((term) => Matches(item, [term]))));
};

export class SettingRowsComponent extends Component {
  constructor(props) {
    super(props);

    this._ids = new Map();
  }

  // Generated IDs stay with their section and row, also when the order changes.
  UpdateIds(sections) {
    this._ids = new Map(
      sections.map((section) => {
        const previous = this._ids.get(section.Id);
        const items = new Map((section.Items ?? []).map((item) => [item.Id, previous?.Items.get(item.Id) ?? `ct-setting-${Guid()}`]));

        return [section.Id, { Id: previous?.Id ?? `ct-setting-section-${Guid()}`, Items: items }];
      }),
    );
  }

  RenderRow(item, id, isShown) {
    return {
      ...html`<li class="ct-setting-row" ${CT.Attr("hidden", !isShown)}>
        <div class="ct-setting-text">
          <span class="ct-setting-label" ${CT.Attr("id", `${id}-label`)}>${item.Label}</span>
          ${item.Description ? html`<span class="ct-setting-description ct-muted" ${CT.Attr("id", `${id}-description`)}>${item.Description}</span>` : null}
        </div>
        <div
          class="ct-setting-control"
          role="group"
          ${CT.Attr("data-shared-label", item.Control?.props?.Label === item.Label ? "true" : null)}
          ${CT.Attr("aria-labelledby", `${id}-label`)}
          ${CT.Attr("aria-describedby", item.Description ? `${id}-description` : null)}
        >
          ${item.Control}
        </div>
      </li>`,
      key: item.Id,
    };
  }

  // Rows out of sight stay in the page, so a half-typed value is still there after a search or a visit to another section.
  RenderSection(section, isShown, found) {
    const ids = this._ids.get(section.Id);

    return {
      ...html`<section class="ct-setting-section" ${CT.Attr("hidden", !isShown)} ${CT.Attr("aria-labelledby", `${ids.Id}-heading`)}>
        <h3 ${CT.Attr("id", `${ids.Id}-heading`)}>${section.Title}</h3>
        ${section.Description ? html`<p class="ct-muted" ${CT.Attr("hidden", Boolean(found))}>${section.Description}</p>` : null}
        <ul>
          ${(section.Items ?? []).map((item) => this.RenderRow(item, ids.Items.get(item.Id), !found || found.has(item)))}
        </ul>
      </section>`,
      key: section.Id,
    };
  }

  Render() {
    ValidateOptions(this.props);
    const { Sections = [], Value, Query = "", EmptyLabel = "No matching settings." } = this.props;
    this.UpdateIds(Sections);
    const terms = SearchTerms(Query);
    const selected = Sections.find((section) => section.Id === Value) ?? Sections[0];
    let isEmpty = true;

    const sections = Sections.map((section) => {
      const found = terms.length ? FindRows(section, terms) : null;
      const isShown = found ? found.size > 0 : section === selected;
      if (isShown) isEmpty = false;

      return this.RenderSection(section, isShown, found);
    });

    return html`<div class="ct-setting-rows">
      ${sections}
      <p class="ct-setting-empty ct-muted" ${CT.Attr("hidden", !isEmpty)}>${EmptyLabel}</p>
    </div>`;
  }
}

export const SettingRows = (options = {}) => {
  ValidateOptions(options);

  return CreateComponent(SettingRowsComponent, options);
};
