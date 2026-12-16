import { DatabaseGroups, DatabaseItems } from "../../fixtures/DatabaseItems.js";

const parameters = new URLSearchParams(location.search);
const { BrowseLayout, CT, Component } = await import(parameters.has("source") ? "../../../src/Index.js" : "../../../dist/ctframework.bundle.min.js");

const html = CT.Html;
const view = parameters.get("view") ?? "database";
const guides = [
  { Id: "start", Label: "Getting started", Keywords: ["first steps"] },
  { Id: "tree", Label: "Passive tree" },
  { Id: "gear", Label: "Gear", Disabled: true },
  { Id: "skills", Label: "Skills" },
];
const longText = Array.from({ length: 60 }, (_, index) => `Paragraph ${index + 1}.`);

// What the checks read: every callback in order, and the handle for FocusSearch and FocusContent.
window.calls = [];
const Record =
  (name) =>
  (...values) =>
    window.calls.push([name, ...values.map((value) => value?.Id ?? value)]);

class Notes extends Component {
  constructor(props) {
    super(props);

    this.state = { Count: 0 };
  }

  Render() {
    return html`<button type="button" class="filter ct-button-secondary" ${CT.On("click", () => this.SetState({ Count: this.state.Count + 1 }))}>Filter used ${this.state.Count}</button>`;
  }
}

class Example extends Component {
  constructor(props) {
    super(props);

    this.state = { Value: parameters.get("item") ?? (view === "database" ? "item-3-4-30" : undefined), Query: "", Loaded: false, Parent: 0 };
    this._filters = CT.View({ Component: Notes });
    window.example = this;
  }

  RenderContent({ Value, Query }) {
    return html`<article>
      <h1>${Value ?? "Overview"}</h1>
      <p id="query">${Query}</p>
      <input aria-label="Draft" />
      ${longText.map((text) => html`<p>${text}</p>`)}
    </article>`;
  }

  Options() {
    const common = {
      Key: view,
      Label: "Entries",
      Content: (state) => this.RenderContent(state),
      Ref: (handle) => (window.handle = handle),
      OnChange: Record("change"),
      OnQueryChange: Record("query"),
      OnExpandedChange: Record("expanded"),
      OnExpand: Record("expand"),
    };
    if (view === "flat") return { ...common, Label: "Guides", Items: guides };
    if (view === "links") return { ...common, OnChange: undefined, Items: DatabaseItems };
    if (view === "overview") return { ...common, Items: DatabaseItems, DefaultValue: null };
    if (view === "matches") return { ...common, Items: DatabaseItems, Matches: () => ["item-1-2-3", "missing", "kind-4", "item-0-0-0"] };
    if (view === "lazy") {
      return {
        ...common,
        Items: [
          { Id: "loaded", Label: "Loaded", Items: [{ Id: "one", Label: "One" }] },
          { Id: "heading", Label: "Heading only", Selectable: false, Items: [{ Id: "two", Label: "Two" }] },
          {
            Id: "later",
            Label: "Later",
            Count: 2,
            ...(this.state.Loaded
              ? {
                  Items: [
                    { Id: "three", Label: "Three" },
                    { Id: "four", Label: "Four" },
                  ],
                }
              : {}),
          },
        ],
      };
    }

    const options = {
      ...common,
      Label: "Item bases",
      SearchLabel: "Find a base",
      Items: DatabaseItems,
      Filters: this._filters,
      Value: this.state.Value,
      OnChange: (value, item) => {
        common.OnChange(value, item);
        this.SetState({ Value: value });
      },
    };

    return parameters.has("all") ? { ...options, DefaultExpanded: DatabaseGroups } : options;
  }

  Render() {
    return BrowseLayout(this.Options());
  }
}

window.started = performance.now();
CT.Start({ App: Example, Target: "#app" });
window.mounted = performance.now();
