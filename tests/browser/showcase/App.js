import CT, {
  Accordion,
  Alert,
  ApplicationLayout,
  Badge,
  BrowseLayout,
  Card,
  Chart,
  CodeBlock,
  Combobox,
  Component,
  CreateSearchIndex,
  SearchDialog,
  SearchPanel,
  SegmentedControl,
  Timeline,
  DataTable,
  Dialog,
  Dropdown,
  FallbackView,
  GetFormValues,
  Guid,
  HttpClient,
  ImageCarousel,
  MaxLength,
  MenuBar,
  Meter,
  PopupWindow,
  PanZoomView,
  Popover,
  PopoverFor,
  Required,
  SettingItems,
  SettingRows,
  SideNavigation,
  Shortcuts,
  SplitLayout,
  Stepper,
  Steps,
  Switch,
  TabLinks,
  Tabs,
  Toast,
  Tooltip,
  Video,
} from "../../../src/Index.js";
import { CSharpCode } from "../../fixtures/CSharpCode.js";
import { CarouselImages } from "../../fixtures/CarouselImages.js";
import { DatabaseItems } from "../../fixtures/DatabaseItems.js";
import { ChildCounter } from "./components/ChildCounter.js";
import { ControlSnippets } from "./components/ControlSnippets.js";
import { JobLog } from "./components/JobLog.js";
import { LandscapeCards } from "./components/LandscapeCards.js";
import { ImageStatus } from "./components/ImageStatus.js";
import { ProjectNotes } from "./components/ProjectNotes.js";
import { ReviewQueue } from "./components/ReviewQueue.js";

const html = CT.Html;

const showcaseGuides = [
  { Id: "start", Label: "Getting started", Keywords: ["first steps"], Text: "Mount a component and change its state." },
  { Id: "routing", Label: "Pages and routing", Keywords: ["address"], Text: "Give each page its own file and path." },
  { Id: "styling", Label: "Styling", Keywords: ["css", "theme"], Text: "Override tokens first, then single controls." },
];

const UsageExample = ({ Code }) => html`<section class="showcase-example">${CodeBlock({ Title: "Usage", Code })}</section>`;

const PanelHeading = ({ title, body }) => {
  return html`
    <header class="panel-heading">
      <h2>${title}</h2>
      <p>${body}</p>
    </header>
  `;
};

const StatCard = ({ label, value }) => {
  return html`
    <article class="stat-card">
      <span class="stat-label">${label}</span>
      <strong class="stat-value">${value}</strong>
    </article>
  `;
};

class TabsChartPanel extends Component {
  Render() {
    return html`<section>
      <h4>Completed tasks</h4>
      ${Chart({
        Title: "Completed tasks",
        ShowTitle: false,
        Type: "line",
        X: { Label: "Day" },
        Y: { Label: "Tasks", Min: 0 },
        Series: [
          {
            Id: "tasks",
            Label: "Completed",
            Points: [
              { X: 1, Y: 2 },
              { X: 2, Y: 4 },
              { X: 3, Y: 3 },
            ],
          },
        ],
      })}
    </section>`;
  }
}

class TabsDiagramPanel extends Component {
  constructor(props) {
    super(props);
    this.state = { Camera: null };
  }

  Render() {
    return html`<section>
      <h4>Process diagram</h4>
      <div style="height: 16rem">
        ${PanZoomView({
          Label: "Process diagram",
          Bounds: { MinX: -100, MinY: -70, MaxX: 100, MaxY: 70 },
          Camera: this.state.Camera,
          Content: html`<g>
            <circle cx="-40" cy="0" r="18" fill="var(--ct-color-accent)"></circle>
            <circle cx="40" cy="0" r="18" fill="var(--ct-color-success)"></circle>
            <line x1="-22" y1="0" x2="22" y2="0" stroke="currentColor"></line>
          </g>`,
          OnCameraChange: (camera) => this.SetState({ Camera: camera }),
        })}
      </div>
    </section>`;
  }
}

class PlaybackExample extends Component {
  constructor(props) {
    super(props);
    this.state = { Time: 0, Playing: false, Speed: 1 };
    this._series = [
      {
        Id: "jobs",
        Label: "Completed",
        Points: [0, 3, 7, 9, 14, 15, 21].map((value, x) => ({ X: x, Y: value })),
      },
    ];
    this._pick = (time) => {
      this.Play(false);
      this.SetState({ Time: time });
    };
  }

  ComponentOnUnmount() {
    clearInterval(this._clock);
  }

  Play(playing) {
    clearInterval(this._clock);
    this.SetState({ Playing: playing });
    if (!playing) return;

    let previous = performance.now();
    this._clock = setInterval(() => {
      const now = performance.now();
      const elapsed = (now - previous) / 1000;
      previous = now;
      const time = Math.min(6, this.state.Time + elapsed * this.state.Speed);
      this.SetState({ Time: time });
      if (time === 6) this.Play(false);
    }, 50);
  }

  Render() {
    const { Time, Playing, Speed } = this.state;

    return html`<section>
      ${Timeline({
        Label: "Job replay",
        Value: Time,
        End: 6,
        Playing,
        Speed,
        Speeds: [0.5, 1, 2],
        Step: 0.1,
        LargeStep: 1,
        Marks: [{ Time: 3, Label: "Second worker joined" }],
        Format: (seconds) => seconds.toFixed(1) + " s",
        OnPlay: (playing) => this.Play(playing),
        OnSpeed: (speed) => this.SetState({ Speed: speed }),
        OnSeek: (time) => this.SetState({ Time: time }),
      })}
      ${Chart({
        Title: "Completed jobs",
        Series: this._series,
        Cursor: Time,
        OnPick: this._pick,
      })}
    </section>`;
  }
}

class TableExample extends Component {
  constructor(props) {
    super(props);
    this._records = Array.from({ length: 2000 }, (_, index) => ({
      Id: index + 1,
      Name: "Project " + (index + 1),
      Jobs: (index * 37) % 101,
      Team: "Team " + ((index % 20) + 1),
      Region: index % 2 ? "North" : "South",
    }));
    this._columns = [
      { Key: "Name", Title: "Project", RowHeader: true },
      { Key: "Jobs", Align: "end", FirstDirection: "descending" },
      { Key: "Team", Priority: 2, Width: "9rem" },
      { Key: "Region", Priority: 3, Width: "9rem" },
    ];
  }

  Render() {
    return html`<section>
      <p>Choose up to two services. Your choices stay selected across pages.</p>
      ${DataTable({
        Label: "Services",
        Data: [
          { Id: 1, Name: "Guide", Status: 1 },
          { Id: 2, Name: "Runtime", Status: 1 },
          { Id: 3, Name: "Archive", Status: 0 },
        ],
        Sortable: true,
        DefaultSort: { Key: "Name", Direction: "ascending" },
        DefaultSelected: [],
        MaxSelected: 2,
        PageSize: 2,
        Columns: [
          { Key: "Name", Title: "Service", RowHeader: true },
          {
            Key: "Status",
            SearchText: (_, value) => (value ? "Ready" : "Offline"),
            Render: (_, value) =>
              Badge({
                Text: value ? "Ready" : "Offline",
                Type: value ? "success" : "warning",
              }),
          },
        ],
      })}
      <p>Scroll through 2,000 projects. On narrow screens, expand a row for details.</p>
      <div style="max-height: 20rem; overflow: auto">
        ${DataTable({
          Label: "Projects",
          Data: this._records,
          Columns: this._columns,
          Sortable: true,
          Rows: "scroll",
          Narrow: "fold",
          ShowSearch: false,
        })}
      </div>
      ${CT.View({ Component: ProjectNotes, Props: { Projects: this._records.slice(0, 50) } })}
    </section>`;
  }
}

class SearchExample extends Component {
  constructor(props) {
    super(props);
    this.state = { Open: false, Selected: "" };
    const entries = Array.from({ length: 7700 }, (_, index) => ({
      Id: index,
      Group: index % 2 ? "Reports" : "Projects",
      Label: (index % 2 ? "Report " : "Project ") + (index + 1),
      Text: "Monthly activity and completed jobs for team " + (index % 20),
      Href: "#record-" + (index + 1),
    }));
    const index = CreateSearchIndex(entries, { MaxPerGroup: 4 });
    this._search = (query) => index.Find(query);
  }

  Render() {
    const options = {
      Label: "Find a project or report",
      Search: this._search,
      Placeholder: "Project 17",
      Start: html`<p>Search 7,700 records by name or team.</p>`,
      OnSelect: (item) => this.SetState({ Selected: item.Label }),
    };

    return html`<section>
      ${this.props.Modal
        ? html`<div>
            <button type="button" ${CT.On("click", () => this.SetState({ Open: true }))}>Search records</button>
            ${SearchDialog({
              ...options,
              Open: this.state.Open,
              OnClose: () => this.SetState({ Open: false }),
            })}
          </div>`
        : SearchPanel(options)}
      <p role="status">${this.state.Selected}</p>
    </section>`;
  }
}

class ShowcaseMenu extends Component {
  constructor(props) {
    super(props);
    this.state = { Result: "Choose a command or use its shortcut." };
  }

  ComponentOnMount() {
    this._removeShortcuts = Shortcuts.Register([
      {
        Keys: "Mod+Alt+N",
        Label: "New document",
        Run: () => this.SetState({ Result: "New document selected." }),
      },
      {
        Keys: "Mod+I",
        Label: "Import document",
        Run: () => this.SetState({ Result: "Import selected." }),
      },
    ]);
  }

  ComponentOnUnmount() {
    this._removeShortcuts?.();
  }

  Render() {
    return html`<section>
      ${MenuBar({
        Label: "Document commands",
        Start: html`<strong>Workspace</strong>`,
        Menus: [
          {
            Id: "file",
            Label: "File",
            Items: [
              { Id: "new", Label: "New document", Shortcut: "Mod+Alt+N", OnSelect: () => this.SetState({ Result: "New document selected." }) },
              { Id: "import", Label: "Import document", Shortcut: "Mod+I", OnSelect: () => this.SetState({ Result: "Import selected." }) },
              { Type: "separator" },
              {
                Id: "guide",
                Label: "Component guide",
                Href: "https://framework.coettools.com/components",
                Current: false,
              },
              { Id: "recent", Label: "Open recent", Items: [] },
            ],
          },
          { Id: "view", Label: "View", Items: [{ Id: "summary", Label: "Summary", Checked: true, OnSelect: () => this.SetState({ Result: "Summary selected." }) }] },
        ],
        End: html`<span>Ready</span>`,
      })}
      <p role="status">${this.state.Result}</p>
      <p>F10 focuses the menu bar.</p>
    </section>`;
  }
}

export class App extends Component {
  constructor(props) {
    super(props);

    const storeState = props.store.GetState();

    this.state = {
      currentPath: props.router.currentPath,
      count: storeState.count,
      notes: storeState.notes,
      utilityResult: "Run a utility demonstration.",
      selectedEnvironment: "",
      environmentDisabled: false,
      environmentResult: "Submit an environment to inspect the form values.",
      selectedResource: "",
      diagramCamera: null,
      diagramItem: "none",
      hiddenChartSeries: [],
      selectedTab: "overview",
      narrowTabs: false,
      activeSystemArea: "runtime",
      splitStacked: null,
      isDialogOpen: false,
      isSettingsOpen: false,
      settingsSection: "appearance",
      settingsQuery: "",
      textSize: 100,
      emailSummary: false,
      summaryInterval: "weekly",
      hasSettingsChanges: false,
      isPopupOpen: false,
      notice: null,
      noticeCount: 0,
    };

    this.unsubscribeStore = null;
    this.unsubscribeRouter = null;
    this._httpClient = new HttpClient();

    this.actions = {
      incrementCount: (step = 1) => {
        this.props.store.SetState((storeState) => ({ count: storeState.count + step }));
      },
      addNote: (event) => {
        event.preventDefault();

        const values = GetFormValues(event.target);
        const note = String(values.note ?? "").trim();

        if (!note) {
          return;
        }

        this.props.store.SetState((storeState) => ({
          notes: [...storeState.notes, note],
        }));

        event.target.reset();
        CT("#note-input").Get()?.focus();
      },
      removeNote: (index) => {
        this.props.store.SetState((storeState) => ({
          notes: storeState.notes.filter((_, noteIndex) => noteIndex !== index),
        }));
      },
      toggleDomBox: () => {
        const box = CT("#dom-box");
        const nextIsActive = !box.HasClass("is-active");
        const timestamp = new Date().toLocaleTimeString();

        box
          .ToggleClass("is-active", nextIsActive)
          .Attr("data-last-update", timestamp)
          .Css({
            borderColor: nextIsActive ? "var(--ct-color-success)" : "var(--ct-color-border)",
            backgroundColor: nextIsActive ? "var(--ct-color-surface-raised)" : "var(--ct-color-surface)",
          })
          .Text(`Helper update: ${timestamp}`);
      },
      runGuidAndValidators: () => {
        const sampleValue = "CTFramework";
        const id = Guid();
        const isRequired = Required(sampleValue);
        const isValidLength = MaxLength(sampleValue, 16);

        this.SetState({
          utilityResult: `Guid: ${id} | Required: ${isRequired} | MaxLength(16): ${isValidLength}`,
        });
      },
      runHttpClient: async () => {
        try {
          const response = await this._httpClient.Get("data:application/json,%7B%22source%22%3A%22CTFramework%20showcase%22%2C%22status%22%3A%22ok%22%7D");
          const result = await response.json();

          this.SetState({ utilityResult: `HttpClient.Get: ${result.source} (${result.status})` });
        } catch (error) {
          this.SetState({ utilityResult: `HttpClient error: ${error.message}` });
        }
      },
      selectEnvironment: (value) => this.SetState({ selectedEnvironment: value }),
      selectSystemArea: (item) => this.SetState({ activeSystemArea: item.Id }),
      openDialog: () => this.SetState({ isDialogOpen: true }),
      closeDialog: () => this.SetState({ isDialogOpen: false }),
      openSettings: () => this.SetState({ isSettingsOpen: true }),
      closeSettings: () => this.SetState({ isSettingsOpen: false }),
      togglePopup: () => this.SetState((state) => ({ isPopupOpen: !state.isPopupOpen })),
      showToast: () => this.SetState(({ noticeCount }) => ({ noticeCount: noticeCount + 1, notice: `Review request ${noticeCount + 1} is ready.` })),
      closeToast: () => this.SetState({ notice: null }),
    };

    this.componentData = [
      { Name: "Gateway", Status: "Ready", Owner: "Systems" },
      { Name: "Archive", Status: "Warning", Owner: "Operations" },
      { Name: "Relay", Status: "Ready", Owner: "Communications" },
      { Name: "Indexer", Status: "Offline", Owner: "Systems" },
      { Name: "Console", Status: "Ready", Owner: "Operations" },
      { Name: "Bridge", Status: "Warning", Owner: "Communications" },
    ];

    this.componentColumns = [
      { Key: "Name", Title: "Component" },
      { Key: "Owner", Title: "Owner", Searchable: false, Value: (row) => `${row.Owner} team` },
      {
        Key: "Status",
        Title: "Status",
        SearchText: (_, value) => `${value} service`,
        Render: (_, value) => Badge({ Text: `${value} service`, Type: value === "Ready" ? "success" : value === "Warning" ? "warning" : "danger" }),
      },
    ];

    this.componentExamples = [
      ...ControlSnippets(),
      {
        Id: "timeline",
        Title: "Timeline",
        Content: CodeBlock({
          Title: "Timeline",
          Code: 'Timeline({\n  Label: "Job replay",\n  Value: this.state.Time,\n  End: 6,\n  Playing: this.state.Playing,\n  OnPlay: (playing) => this.Play(playing),\n  OnSeek: (time) => this.SetState({ Time: time })\n});',
        }),
      },
      {
        Id: "search-dialog",
        Title: "SearchDialog",
        Content: CodeBlock({
          Title: "SearchDialog",
          Code: 'const index = CreateSearchIndex([\n  { Id: 17, Group: "Projects", Label: "Project 17", Href: "#record-17" }\n]);\n\nSearchDialog({\n  Label: "Find a project or report",\n  Open: this.state.Open,\n  OnClose: () => this.SetState({ Open: false }),\n  Search: (query) => index.Find(query),\n  OnSelect: (item) => this.SetState({ Selected: item.Label })\n});',
        }),
      },
      {
        Id: "search-panel",
        Title: "SearchPanel",
        Content: CodeBlock({
          Title: "SearchPanel",
          Code: 'const index = CreateSearchIndex([\n  { Id: 17, Group: "Projects", Label: "Project 17", Href: "#record-17" }\n]);\n\nSearchPanel({\n  Label: "Find a project or report",\n  Search: (query) => index.Find(query),\n  OnSelect: (item) => this.SetState({ Selected: item.Label })\n});',
        }),
      },
      {
        Id: "meter",
        Title: "Meter",
        Content: CodeBlock({
          Title: "Usage",
          Code: 'Meter({ Label: "Storage used", Value: 7, Max: 10,\n  Low: 0, High: 8, Optimum: 4 });',
        }),
      },
      {
        Id: "stepper",
        Title: "Stepper",
        Content: CodeBlock({
          Title: "Usage",
          Code: 'Stepper({ Label: "Text size", Value: this.state.textSize,\n  Min: 90, Max: 125, Step: 5,\n  Format: (value) => `${value}%`,\n  OnChange: (value) => this.SetState({ textSize: value }) });',
        }),
      },
      {
        Id: "browse-layout",
        Title: "BrowseLayout",
        Content: CodeBlock({
          Title: "Usage",
          Code: 'BrowseLayout({\n  Label: "Guides",\n  Items: [\n    { Id: "start", Label: "Getting started" },\n    { Id: "tree", Label: "Passive tree" }\n  ],\n  Content: ({ Value }) => html`<p>${Value}</p>`\n});',
        }),
      },
      {
        Id: "setting-rows",
        Title: "SettingRows",
        Content: CodeBlock({
          Title: "Usage",
          Code: 'const sections = this.SettingsSections();\n\nBrowseLayout({\n  Label: "Settings sections", SearchLabel: "Search settings",\n  Items: SettingItems(sections), ClearOnChange: true,\n  Content: ({ Value, Query }) =>\n    SettingRows({ Sections: sections, Value, Query })\n});',
        }),
      },
      {
        Id: "chart",
        Title: "Chart",
        Content: CodeBlock({
          Title: "Usage",
          Code: [
            "Chart({",
            '  Title: "Completed jobs",',
            '  Type: "scatter",',
            "  Series: [{",
            '    Id: "queue", Label: "Queue A",',
            "    PointRadius: 5,",
            '    PointShape: "diamond",',
            "    Points: [{ X: 0, Y: 2 }, { X: 1, Y: 5 }]",
            "  }]",
            "});",
          ].join("\n"),
        }),
      },
      {
        Id: "tabs",
        Title: "Tabs",
        Content: CodeBlock({
          Title: "Usage",
          Code: [
            "Tabs({",
            '  Label: "Workspace sections",',
            '  Layout: "auto",',
            "  Columns: 2,",
            '  MinPanelWidth: "16rem",',
            "  ShowHeadings: false,",
            "  Items: [",
            '    { Id: "overview", Title: "Overview", Content: Card({ Title: "Overview", Content: html`<p>Work</p>` }) },',
            '    { Id: "notes", Title: "Notes", Content: Card({ Title: "Notes", Content: html`<p>Notes</p>` }) },',
            '    { Id: "chart", Title: "Chart", Span: "full", Content: CT.View({ Component: TabsChartPanel, Key: "chart" }) },',
            '    { Id: "diagram", Title: "Diagram", Span: "full", Content: CT.View({ Component: TabsDiagramPanel, Key: "diagram" }) }',
            "  ]",
            "});",
          ].join("\n"),
        }),
      },
      {
        Id: "menu-bar",
        Title: "MenuBar",
        Content: CodeBlock({
          Title: "MenuBar",
          Code: 'MenuBar({\n  Label: "Document commands",\n  Menus: [{\n    Id: "file", Label: "File",\n    Items: [\n      { Id: "new", Label: "New document",\n        OnSelect: () => this.SetState({ Result: "New document selected." }) },\n      { Id: "guide", Label: "Component guide",\n        Href: "https://framework.coettools.com/components" }\n    ]\n  }]\n});',
        }),
      },
      {
        Id: "split-layout",
        Title: "SplitLayout",
        Content: CodeBlock({
          Title: "Usage",
          Code: ["SplitLayout({", "  Side: html`<p>Summary</p>`,", "  Main: html`<p>Details</p>`,", '  Label: { Side: "Summary", Main: "Details" },', "  Sticky: true", "});"].join("\n"),
        }),
      },
      {
        Id: "popover",
        Title: "Popover",
        Content: CodeBlock({
          Title: "Usage",
          Code: ["Popover({", '  Label: "Record details",', '  Trigger: html`<button type="button">Inspect</button>`,', "  Content: html`<div><h3>Record</h3><p>Ready to review.</p></div>`,", '  Open: "hover"', "});"].join("\n"),
        }),
      },
      {
        Id: "combobox",
        Title: "Combobox",
        Content: CodeBlock({ Title: "Usage", Code: 'Combobox({\n  Label: "Resource",\n  Value: this.state.Resource,\n  Options: ["Copper", "Iron", "Silver"],\n  OnChange: (value) => this.SetState({ Resource: value })\n});' }),
      },
      {
        Id: "pan-zoom-view",
        Title: "PanZoomView",
        Content: CodeBlock({
          Title: "Usage",
          Code: 'PanZoomView({\n  Label: "Diagram",\n  ControlsVariant: "secondary",\n  Bounds: { MinX: -200, MinY: -100, MaxX: 200, MaxY: 100 },\n  Camera: this.state.Camera,\n  Content: html`<g><circle cx="0" cy="0" r="20" /></g>`,\n  OnCameraChange: (camera) => this.SetState({ Camera: camera })\n});',
        }),
      },
      {
        Id: "video",
        Title: "Video",
        Content: CodeBlock({
          Title: "Usage",
          Code: 'Video({\n  Label: "Three moons orbiting a planet",\n  Sources: [{ Src: "../../fixtures/Orbit.webm", Type: "video/webm" }],\n  Poster: "../../fixtures/OrbitPoster.png",\n  Width: 640,\n  Height: 360,\n  PlayInView: true\n});',
        }),
      },
      {
        Id: "svg-preview",
        Title: "PopoverFor on an SVG marker",
        Content: CodeBlock({
          Title: "Usage",
          Code: 'PopoverFor({\n  Selector: ".ct-pan-zoom-view circle[data-ct-item]",\n  Content: (node) => "Position " + node.dataset.ctItem\n});',
        }),
      },
      {
        Id: "image-carousel",
        Title: "ImageCarousel",
        Content: CodeBlock({
          Title: "Usage",
          Code: 'ImageCarousel({\n  Label: "Project gallery",\n  Images: [\n    { Src: "./images/ridge.jpg", Alt: "Mountain ridges", Caption: "Northern ridge" },\n    { Src: "./images/coast.jpg", Alt: "Coast at dusk", Caption: "Coastal dusk" }\n  ],\n  Loop: true,\n  Fit: "contain",\n  OnChange: (index, image) => console.log(index, image.Caption)\n});',
        }),
      },
      {
        Id: "application-layout",
        Title: "ApplicationLayout",
        Content: CodeBlock({
          Title: "ApplicationLayout",
          Code: 'ApplicationLayout({\n  Header: html`<strong>Operations</strong>`,\n  SideNavigation: SideNavigation({\n    Title: "Workspace",\n    Items: navigationItems\n  }),\n  Content: html`<section><h1>Overview</h1></section>`\n});',
        }),
      },
      { Id: "alert", Title: "Alert", Content: CodeBlock({ Title: "Alert", Code: 'Alert({\n  Title: "Saved",\n  Message: "Changes are available.",\n  Type: "success",\n  Live: "polite"\n});' }) },
      { Id: "badge", Title: "Badge", Content: CodeBlock({ Title: "Badge", Code: 'Badge({\n  Text: "Ready",\n  Type: "success"\n});' }) },
      {
        Id: "code-block",
        Title: "CodeBlock",
        Content: html`<section>
          ${CodeBlock({ Title: "Usage", Code: 'CodeBlock({\n  Title: "Greeting.cs",\n  Language: "csharp",\n  Code: source,\n  LineNumbers: true,\n  Wrap: false,\n  Copy: true\n});' })}
          <div class="showcase-csharp">${CodeBlock({ Title: "Greeting.cs", Language: "csharp", Code: CSharpCode })}</div>
        </section>`,
      },
      {
        Id: "data-table",
        Title: "DataTable",
        Content: CodeBlock({
          Title: "DataTable",
          Code: 'DataTable({\n  Label: "Services",\n  Data: [\n    { Id: 1, Name: "Guide" },\n    { Id: 2, Name: "Runtime" },\n    { Id: 3, Name: "Archive" }\n  ],\n  Columns: [{ Key: "Name", Title: "Service", RowHeader: true }],\n  PageSize: 2,\n  Sortable: true,\n  DefaultSort: { Key: "Name", Direction: "ascending" },\n  DefaultSelected: [],\n  MaxSelected: 2\n});',
        }),
      },
      {
        Id: "dialog",
        Title: "Dialog",
        Content: CodeBlock({
          Title: "Dialog",
          Code: 'Dialog({\n  Open: this.state.IsOpen,\n  Title: "Confirm",\n  Size: "small",\n  Content: Dropdown({\n    Label: "Destination", Options: ["Preview", "Production"],\n    Placeholder: null, Autofocus: true\n  }),\n  OnClose: () => this.SetState({ IsOpen: false })\n});',
        }),
      },
      {
        Id: "dropdown",
        Title: "Dropdown",
        Content: CodeBlock({
          Title: "Dropdown",
          Code: 'return html`<form ${CT.On("submit", (event) => {\n  event.preventDefault();\n  console.log(GetFormValues(event.currentTarget));\n})}>\n  ${Dropdown({\n    Id: "environment",\n    Name: "Environment",\n    Label: "Environment",\n    Required: true,\n    Disabled: false,\n    Value: this.state.Environment,\n    Options: ["development", "production"],\n    OnChange: (value) => this.SetState({ Environment: value })\n  })}\n  <button type="submit">Submit</button>\n  <button type="reset">Reset</button>\n</form>`;',
        }),
      },
      { Id: "fallback-view", Title: "FallbackView", Content: CodeBlock({ Title: "FallbackView", Code: 'FallbackView({\n  Title: "Page not found",\n  OnAction: () => router.Navigate("/")\n});' }) },
      {
        Id: "popup-window",
        Title: "PopupWindow",
        Content: CodeBlock({
          Title: "PopupWindow",
          Code: 'PopupWindow({\n  Open: this.state.IsPopupOpen,\n  Position: "bottom-right",\n  Title: "Output",\n  Content: html`<p>Build complete.</p>`,\n  OnClose: () => this.SetState({ IsPopupOpen: false })\n});',
        }),
      },
      {
        Id: "tooltip",
        Title: "Tooltip",
        Content: CodeBlock({ Title: "Tooltip", Code: 'Tooltip({\n  Text: "Save the current changes",\n  Position: "top",\n  ShowOnFocus: true,\n  Content: html`<button type="button">Save</button>`\n});' }),
      },
    ];

    this.views = {
      navigation: () => {
        const pages = [
          { Id: "/", Title: "Counter" },
          { Id: "/notes", Title: "Notes" },
          { Id: "/dom", Title: "DOM" },
          { Id: "/utilities", Title: "Utilities" },
          { Id: "/utilities/Faial", Title: "Faial route" },
          { Id: "/components", Title: "Components" },
        ];
        const path = this.state.currentPath;
        const within = path?.startsWith("/utilities/") && !pages.some((item) => item.Id === path);

        return html`<div class="top-nav">
          ${TabLinks({
            Label: "Showcase pages",
            Value: within ? "/utilities" : path,
            IsWithin: Boolean(within),
            Items: pages.map((item) => ({ ...item, Href: this.props.router.basePath + item.Id })),
            OnNavigate: (event, item) => {
              event.preventDefault();
              this.props.router.Navigate(item.Id);
            },
          })}
        </div>`;
      },
      home: () => html`
        <section class="ct-panel">
          ${PanelHeading({
            title: "Component state",
            body: "A small class component can own state updates without bringing in a large framework runtime.",
          })}
          <div class="stats-grid">${StatCard({ label: "Current count", value: this.state.count })} ${StatCard({ label: "Saved notes", value: this.state.notes.length })}</div>
          ${CT.View({ Component: ChildCounter, Props: { ParentCount: this.state.count } })}
          ${UsageExample({ Code: 'CT.Start({ App, Target: "#app" });\n\n// Inside Render, include a managed child:\nCT.View({\n  Component: ChildCounter,\n  Props: { ParentCount: this.state.count }\n});' })}
          <div class="button-row">
            <button type="button" ${CT.On("click", () => this.actions.incrementCount(1))}>Increment</button>
            <button type="button" class="ct-button-secondary" ${CT.On("click", () => this.actions.incrementCount(-1))}>Decrement</button>
          </div>
          ${UsageExample({
            Code: 'class App extends Component {\n  constructor(props) {\n    super(props);\n    this.state = { Count: 0 };\n  }\n\n  Increase() {\n    this.SetState((state) => ({ Count: state.Count + 1 }));\n  }\n\n  Render() {\n    return html`\n      <button type="button" ${CT.On("click", () => this.Increase())}>\n        ${this.state.Count}\n      </button>\n    `;\n  }\n}',
          })}
        </section>
      `,
      notes: () => html`
        <section class="ct-panel">
          ${PanelHeading({
            title: "Store + form helpers",
            body: "This view uses the small Store and GetFormValues helper to keep form logic plain and easy to trace.",
          })}
          <form class="note-form" ${CT.On("submit", this.actions.addNote)}>
            <input id="note-input" name="note" type="text" placeholder="Add a note" />
            <button type="submit">Add note</button>
          </form>
          <ul class="notes-list">
            ${this.state.notes.map(
              (note, index) => html`
                <li class="note-item">
                  <span>${note}</span>
                  <button type="button" class="ct-button-secondary ct-error" ${CT.On("click", () => this.actions.removeNote(index))}>Remove</button>
                </li>
              `,
            )}
          </ul>
          ${UsageExample({
            Code: "const values = GetFormValues(event.target);\nstore.SetState((state) => ({\n  notes: [...state.notes, values.note]\n}));",
          })}
        </section>
      `,
      dom: () => html`
        <section class="ct-panel">
          ${PanelHeading({
            title: "CT helper layer",
            body: "Direct DOM helpers are there when a full component rerender would be overkill.",
          })}
          <div id="dom-box" class="dom-box">Helper target</div>
          <button type="button" ${CT.On("click", this.actions.toggleDomBox)}>Run DOM helper update</button>
          ${UsageExample({
            Code: 'CT("#dom-box")\n  .ToggleClass("is-active", true)\n  .Attr("data-last-update", timestamp)\n  .Text("Updated");',
          })}
        </section>
      `,
      utilities: () => html`
        <section class="ct-panel">
          ${PanelHeading({
            title: "Utilities + HTTP",
            body: "Guid, Required, MaxLength and HttpClient run here without any external service dependency.",
          })}
          <div class="button-row">
            <button type="button" ${CT.On("click", this.actions.runGuidAndValidators)}>Run Guid + validators</button>
            <button type="button" class="ct-button-secondary" ${CT.On("click", this.actions.runHttpClient)}>Run HttpClient.Get</button>
          </div>
          <p class="utility-result">${this.state.utilityResult}</p>
          <h3>Named URL parameters</h3>
          <button type="button" ${CT.On("click", () => this.props.router.Navigate("/utilities/Faial"))}>Open Faial route</button>
          <p role="status">Route parameters: ${JSON.stringify(this.props.router.GetParameters())}</p>
          ${UsageExample({
            Code: 'const router = new Router([Route("/utilities/:Name", UtilitiesPage)]);\nrouter.Navigate("/utilities/Faial");\nrouter.GetParameters(); // { Name: "Faial" }',
          })}
          ${UsageExample({
            Code: "const id = Guid();\nconst isValid = Required(value) && MaxLength(value, 16);\nconst response = await httpClient.Get(url);",
          })}
        </section>
      `,
      components: () => html`
        <section class="ct-panel component-showcase">
          ${PanelHeading({
            title: "CTFramework components",
            body: "Every component below is production code, uses the default CTFramework CSS, and remains configurable through plain JavaScript objects.",
          })}
          <div class="component-layout" id="system-areas">
            ${SideNavigation({
              Title: "Deployment areas",
              ActiveId: this.state.activeSystemArea,
              IsWithin: true,
              Collapsible: false,
              Narrow: "select",
              Items: [
                { Id: "runtime", Label: "Runtime" },
                { Id: "services", Label: "Services", Group: "Monitoring" },
                { Id: "operations", Label: "Operations", Group: "Monitoring" },
              ],
              Actions: html`<button type="button" class="ct-button-secondary" ${CT.On("click", this.actions.openSettings)}>Settings</button>`,
              OnNavigate: this.actions.selectSystemArea,
            })}
            <div class="component-main">
              ${Card({
                Title: "Deployment controls",
                HeadingLevel: 3,
                Actions: html` <button type="button" class="ct-button-secondary" ${CT.On("click", this.actions.openDialog)}>Review deployment</button> `,
                Content: html`
                  <div class="component-card-content">
                    <p role="status">Selected area: ${this.state.activeSystemArea}</p>
                    ${Alert({ Title: "Default styles active", Message: "This screen uses CTFramework CSS without its own component theme.", Type: "success" })}
                    <form
                      ${CT.On("submit", (event) => {
                        event.preventDefault();
                        this.SetState({ environmentResult: JSON.stringify(GetFormValues(event.currentTarget)) });
                      })}
                    >
                      ${Dropdown({
                        Id: "environment-select",
                        Name: "Environment",
                        Required: true,
                        Disabled: this.state.environmentDisabled,
                        Label: "Environment",
                        Placeholder: "Choose an environment",
                        Value: this.state.selectedEnvironment,
                        Options: [
                          { Value: "development", Label: "Development" },
                          { Value: "staging", Label: "Staging" },
                          { Value: "production", Label: "Production" },
                        ],
                        OnChange: this.actions.selectEnvironment,
                      })}
                      <p class="ct-status">${this.state.selectedEnvironment || "No environment selected"}</p>
                      <div class="button-row">
                        <button type="submit">Read form values</button>
                        <button type="reset" class="ct-button-secondary">Reset environment</button>
                        <button type="button" class="ct-button-secondary" ${CT.On("click", () => this.SetState({ environmentDisabled: !this.state.environmentDisabled }))}>
                          ${this.state.environmentDisabled ? "Enable dropdown" : "Disable dropdown"}
                        </button>
                      </div>
                      <p class="ct-status">${this.state.environmentResult}</p>
                    </form>
                  </div>
                `,
                Footer: html`
                  <div class="button-row">
                    <button type="button" ${CT.On("click", this.actions.openDialog)}>Open dialog</button>
                    <button type="button" class="ct-button-secondary" ${CT.On("click", this.actions.togglePopup)}>Toggle window</button>
                    <button type="button" class="ct-button-success" ${CT.On("click", this.actions.showToast)}>Show toast</button>
                    ${Tooltip({ Text: "Hover or focus for help. Escape dismisses this hint.", Content: html`<button type="button" class="ct-button-secondary">Hover for help</button>` })}
                  </div>
                `,
              })}
              ${DataTable({ RowKey: "Name", Data: this.componentData, Columns: this.componentColumns, PageSize: 3 })}
            </div>
          </div>
          <section class="component-examples">
            <h3>Publish a project</h3>
            ${Steps({
              Label: "Publish a project",
              Look: "cards",
              Items: [
                { Id: "choose", Content: "Choose a project." },
                { Id: "review", Content: "Review the changes." },
                { Id: "publish", Content: "Publish the new version." },
              ],
            })}
            ${CT.View({ Component: ImageStatus })}
            <h3>Find a project</h3>
            ${CT.View({ Component: SearchExample, Key: "inline" })} ${CT.View({ Component: SearchExample, Props: { Modal: true }, Key: "modal" })}
            <h3>Replay completed jobs</h3>
            ${CT.View({ Component: PlaybackExample })} ${CT.View({ Component: JobLog })} ${CT.View({ Component: ReviewQueue })}
            <h3>Sort and compare records</h3>
            ${CT.View({ Component: TableExample })}
            <h3>Use the command menu</h3>
            ${CT.View({ Component: ShowcaseMenu, Key: "showcase-menu" })}
            <h3>Read a bounded value</h3>
            <p>Storage used: 7 of 10 GB</p>
            ${Meter({ Label: "Storage used", Value: 7, Max: 10, Low: 0, High: 8, Optimum: 4 })}
            <p>Requests used: 12 of 10</p>
            ${Meter({ Label: "Requests used", Value: 12, Max: 10, Tone: "#9ac6e8" })}
            <h3>Edit a bounded number</h3>
            ${Stepper({
              Key: "showcase-stepper",
              Label: "Text size",
              Value: this.state.textSize,
              Min: 90,
              Max: 125,
              Step: 5,
              Format: (value) => `${value}%`,
              Description: "Adjust the size of interface text.",
              OnChange: (value) => this.SetState({ textSize: value, hasSettingsChanges: true }),
            })}
            <h3>Browse a short list on a page</h3>
            ${BrowseLayout({
              Key: "showcase-guides",
              Label: "Guides",
              SearchLabel: "Find a guide",
              Items: showcaseGuides,
              Content: ({ Value }) => html`<p>${showcaseGuides.find((guide) => guide.Id === Value)?.Text}</p>`,
            })}
            <h3>Browse 5,000 items in three levels</h3>
            <div class="showcase-browse">
              ${BrowseLayout({
                Key: "showcase-database",
                Label: "Item bases",
                SearchLabel: "Find a base",
                Items: DatabaseItems,
                DefaultValue: "item-3-4-30",
                Content: ({ Value }) => html`<p>Open item: ${Value}</p>`,
              })}
            </div>
            <h3 id="settings-example">Settings on a page</h3>
            ${this.SettingsBrowser("showcase-settings-page")}
            <button type="button" ${CT.On("click", this.actions.openSettings)}>Open settings dialog</button>
            <h3>Switch between panels as space changes</h3>
            <button type="button" ${CT.On("click", () => this.SetState({ narrowTabs: !this.state.narrowTabs }))}>${this.state.narrowTabs ? "Use full width" : "Use narrow width"}</button>
            <div
              ${CT.Attr("style", {
                width: this.state.narrowTabs ? "20rem" : "100%",
                maxWidth: "100%",
              })}
            >
              ${Tabs({
                Key: "showcase-tabs",
                Label: "Workspace sections",
                Layout: "auto",
                MinPanelWidth: "16rem",
                Columns: 2,
                ShowHeadings: false,
                Value: this.state.selectedTab,
                OnChange: (id) => this.SetState({ selectedTab: id }),
                Items: [
                  {
                    Id: "overview",
                    Title: "Overview",
                    Content: Card({
                      Title: "Overview",
                      HeadingLevel: 4,
                      Content: CT.View({
                        Component: ChildCounter,
                        Props: { ParentCount: this.state.count },
                        Key: "tabs-counter",
                      }),
                    }),
                  },
                  {
                    Id: "notes",
                    Title: "Notes",
                    Badge: this.state.notes.length,
                    Content: Card({
                      Title: "Notes",
                      HeadingLevel: 4,
                      Content: html`<p>There are ${this.state.notes.length} saved notes.</p>`,
                    }),
                  },
                  {
                    Id: "chart",
                    Title: "Chart",
                    Span: "full",
                    Content: CT.View({ Component: TabsChartPanel, Key: "tabs-chart" }),
                  },
                  {
                    Id: "diagram",
                    Title: "Diagram",
                    Span: "full",
                    Content: CT.View({ Component: TabsDiagramPanel, Key: "tabs-diagram" }),
                  },
                ],
              })}
            </div>
            <p role="status">Selected panel: ${this.state.selectedTab}</p>
            <h3>Keep an outline beside details</h3>
            ${ApplicationLayout({
              Header: html`<strong>Review workspace</strong>`,
              SideNavigation: SideNavigation({
                Title: "System areas",
                ActiveId: this.state.activeSystemArea,
                Items: [
                  { Id: "runtime", Label: "Runtime" },
                  { Id: "services", Label: "Services" },
                  { Id: "operations", Label: "Operations" },
                ],
                OnNavigate: this.actions.selectSystemArea,
              }),
              Content: html`<section>
                ${SplitLayout({
                  Label: { Side: "Outline", Main: "Review details" },
                  SideWidth: { Min: "12rem", Max: "18rem" },
                  StackBelow: "48rem",
                  Sticky: true,
                  Side: html`<section>
                    <h4>Outline</h4>
                    <ol>
                      ${Array.from({ length: 48 }, (_, index) => html`<li>Section ${index + 1}</li>`)}
                    </ol>
                  </section>`,
                  Main: SplitLayout({
                    Key: "nested-review",
                    Label: { Side: "Preview", Main: "Review details" },
                    SidePosition: "end",
                    SideWidth: { Min: "10rem", Max: "14rem" },
                    StackBelow: "35rem",
                    Sticky: true,
                    OnStackChange: (stacked) => this.SetState({ splitStacked: stacked }),
                    Side: html`<section>
                      <h4>Preview</h4>
                      <p>Current summary</p>
                    </section>`,
                    Main: html`<section>
                      <h4>Review details</h4>
                      ${Array.from({ length: 24 }, (_, index) => html`<p>Record ${index + 1}: review the current details.</p>`)}
                    </section>`,
                  }),
                })}
                <p role="status">Inner layout: ${this.state.splitStacked === null ? "measuring" : this.state.splitStacked ? "stacked" : "columns"}</p>
              </section>`,
            })}
            <h3>Inspect chart values on two axes</h3>
            ${Chart({
              Title: "Completed jobs",
              Type: "line",
              X: { Label: "Time", Format: (value) => `${value}s` },
              Y: { Label: "Jobs", Min: 0, Format: (value) => `${value} jobs` },
              Y2: {
                Label: "Completion rate",
                Min: 0,
                Max: 100,
                Format: (value) => `${value}%`,
              },
              Series: [
                {
                  Id: "a",
                  Label: "Queue A",
                  Type: "area",
                  Points: [
                    { X: 0, Y: 2 },
                    { X: 1, Y: 5 },
                    { X: 2, Y: 3 },
                  ],
                },
                {
                  Id: "b",
                  Label: "Completion rate",
                  Type: "scatter",
                  Axis: "right",
                  PointRadius: 5,
                  PointShape: "diamond",
                  Points: [
                    { X: 0, Y: 25 },
                    { X: 1, Y: 50 },
                    { X: 2, Y: 75 },
                  ],
                },
                {
                  Id: "c",
                  Label: "Queue C",
                  Type: "line",
                  PointRadius: 4,
                  PointShape: "square",
                  Points: [
                    { X: 0, Y: 1 },
                    { X: 1, Y: null },
                    { X: 2, Y: 4 },
                  ],
                },
              ],
              Markers: [{ X: 1, Label: "Added worker" }],
              Hidden: this.state.hiddenChartSeries,
              OnToggleSeries: (id, visible) => this.SetState((state) => ({ hiddenChartSeries: visible ? state.hiddenChartSeries.filter((value) => value !== id) : [...state.hiddenChartSeries, id] })),
            })}
            <h3>Jobs by shift</h3>
            ${Chart({
              Title: "Jobs by shift",
              Type: "bar",
              Categories: ["Morning", "Afternoon", "Evening"],
              Y: { Label: "Jobs", Min: 0 },
              Series: [
                {
                  Id: "shifts",
                  Label: "Completed jobs",
                  Values: [12, 17, 9],
                  Colors: ["var(--ct-chart-1)", null, "var(--ct-chart-3)"],
                },
              ],
            })}
            <h3>Inspect details by hover, focus, or click</h3>
            ${Card({
              Title: "Records",
              HeadingLevel: 4,
              Content: html`<div style="max-height: 12rem; overflow: auto">
                <p>Scroll this card while the detail view is open.</p>
                ${Popover({
                  Label: "Record A details",
                  Trigger: html`<button type="button">Hover or focus on Record A</button>`,
                  Content: html`<div>
                    <h4>Record A</h4>
                    <p>Three updates are ready.</p>
                    <ul>
                      <li>Owner assigned</li>
                      <li>Review requested</li>
                    </ul>
                  </div>`,
                  Open: "hover",
                  Placement: "right",
                  Width: "20rem",
                })}
                ${Popover({
                  Label: "Record B details",
                  Trigger: html`<button type="button">Click for Record B</button>`,
                  Content: html`<div>
                    <h4>Record B</h4>
                    <p>Two notes are ready to read.</p>
                  </div>`,
                  Open: "click",
                  Placement: "bottom",
                })}
                ${Array.from({ length: 12 }, (_, index) => html`<p>Record note ${index + 1}</p>`)}
              </div>`,
            })}
            <h3>Search a long list</h3>
            ${Combobox({
              Id: "resource-search",
              Name: "Resource",
              Label: "Resource",
              Value: this.state.selectedResource,
              Options: [
                { Value: "iron", Label: "Iron ore", Group: "Metals", Keywords: ["mining"], Description: "Smelted into iron." },
                { Value: "copper", Label: "Copper ore", Group: "Metals", Keywords: ["mining"] },
                { Value: "oak", Label: "Oak timber", Group: "Wood", Disabled: true },
              ],
              OnChange: (value) => this.SetState({ selectedResource: value }),
            })}
            <p>Selected resource: ${this.state.selectedResource || "none"}</p>
            <h3>Pan and zoom a diagram</h3>
            <p>Hover over a node or focus it with Tab to see its position.</p>
            ${PanZoomView({
              Label: "Resource diagram",
              ControlsVariant: "secondary",
              Bounds: { MinX: -200, MinY: -100, MaxX: 200, MaxY: 100 },
              Camera: this.state.diagramCamera,
              Content: html`<g
                ><line x1="-100" y1="0" x2="100" y2="0" stroke="currentColor"></line>
                ${[-100, 0, 100].map((x) => html`<circle ${CT.Attr("cx", x)} cy="0" r="20" fill="var(--ct-color-accent)" role="button" tabindex="0" ${CT.Attr("aria-label", `Node ${x}`)} ${CT.Attr("data-ct-item", String(x))}></circle>`)}
              </g>`,
              OnCameraChange: (camera) => this.SetState({ diagramCamera: camera }),
              OnItemActivate: (id) => this.SetState({ diagramItem: id }),
            })}
            ${PopoverFor({ Selector: ".ct-pan-zoom-view circle[data-ct-item]", Content: (node) => "Position " + node.dataset.ctItem })}
            <p>Activated node: ${this.state.diagramItem}</p>
            <h3>Inspect a diagram node</h3>
            <div style="height: 20rem">
              ${PanZoomView({
                Label: "Popover diagram",
                Bounds: { MinX: -120, MinY: -80, MaxX: 120, MaxY: 80 },
                Content: html`<g>
                  <foreignObject x="-80" y="-30" width="160" height="60">
                    <div xmlns="http://www.w3.org/1999/xhtml">
                      ${Popover({
                        Label: "Diagram node details",
                        Trigger: html`<button type="button">Inspect node</button>`,
                        Content: html`<div>
                          <h4>Diagram node</h4>
                          <p>This node is part of the example diagram.</p>
                        </div>`,
                        Open: "hover",
                        Placement: "top",
                      })}
                    </div>
                  </foreignObject>
                </g>`,
              })}
            </div>
            <h3>Image gallery</h3>
            ${ImageCarousel({ Label: "Landscape gallery", Images: CarouselImages })} ${CT.View({ Component: LandscapeCards })}
            <h3>Video playback</h3>
            <p>Scroll the clip out of view and back. Pause it yourself to keep it paused.</p>
            ${Video({
              Label: "Three moons orbiting a planet",
              Sources: [{ Src: "../../fixtures/Orbit.webm", Type: "video/webm" }],
              Poster: "../../fixtures/OrbitPoster.png",
              Width: 640,
              Height: 360,
              PlayInView: true,
            })}
            <h3 id="usage-snippets">Usage snippets</h3>
            ${Accordion({ Items: this.componentExamples, OpenIds: ["accordion"], Multiple: true, HeadingLevel: 4 })}
          </section>
          ${Dialog({
            Open: this.state.isDialogOpen,
            Title: "Confirm deployment",
            Size: "small",
            Content: Dropdown({ Label: "Destination", Options: ["Preview", "Production"], Placeholder: null, Autofocus: true }),
            OnClose: this.actions.closeDialog,
            Actions: [
              { Label: "Cancel", ClassName: "ct-button-secondary", OnClick: this.actions.closeDialog },
              { Label: "Confirm", ClassName: "ct-button-success", Disabled: true, OnClick: this.actions.closeDialog },
            ],
          })}
          ${Dialog({
            Open: this.state.isSettingsOpen,
            Title: "Settings",
            Width: "52rem",
            Content: this.SettingsBrowser("showcase-settings-dialog"),
            OnClose: this.actions.closeSettings,
            Actions: [
              { Label: "Close", ClassName: "ct-button-secondary", OnClick: this.actions.closeSettings },
              {
                Label: "Apply",
                Disabled: !this.state.hasSettingsChanges,
                OnClick: () => this.SetState({ hasSettingsChanges: false, isSettingsOpen: false }),
              },
            ],
          })}
          ${PopupWindow({
            Open: this.state.isPopupOpen,
            Position: "bottom-right",
            Title: "Runtime window",
            Content: html`<p class="ct-muted">A non-blocking popup window can remain visible while the page is usable.</p>`,
            OnClose: this.actions.togglePopup,
          })}
          ${Toast({
            Key: "deployment-notice",
            Visible: Boolean(this.state.notice),
            Title: "Deployment",
            Message: this.state.notice,
            Type: "success",
            Duration: 8000,
            Actions: [
              {
                Label: "Review",
                OnClick: () => {
                  this.actions.closeToast();
                  this.actions.openDialog();
                },
              },
            ],
            OnClose: this.actions.closeToast,
          })}
        </section>
      `,
      current: () => {
        const activeRoute = this.props.router.Resolve(this.state.currentPath);
        const activeView = activeRoute?.component;

        return activeView && this.views[activeView]
          ? this.views[activeView]()
          : FallbackView({
              Title: "Page not found",
              Message: `The route ${this.state.currentPath} is not available in this application.`,
              ActionLabel: "Return to dashboard",
              OnAction: () => this.props.router.Navigate("/"),
            });
      },
      app: () => html`
        <main class="ct-shell showcase-shell">
          <header class="ct-panel hero">
            <p class="ct-eyebrow">CTFramework</p>
            <h1>Raw JavaScript components without the framework weight</h1>
            <p class="hero-copy ct-muted">This showcase stays outside src so the framework can stay production-clean while still proving the runtime works.</p>
          </header>
          ${this.views.navigation()} ${this.views.current()}
        </main>
      `,
    };
  }

  SettingsBrowser(key) {
    const sections = this.SettingsSections();

    return BrowseLayout({
      Key: key,
      Label: "Settings sections",
      SearchLabel: "Search settings",
      SideWidth: { Min: "8rem", Max: "12rem" },
      StackBelow: "32rem",
      Items: SettingItems(sections),
      Value: this.state.settingsSection,
      OnChange: (sectionId) => this.SetState({ settingsSection: sectionId }),
      Query: this.state.settingsQuery,
      OnQueryChange: (text) => this.SetState({ settingsQuery: text }),
      ClearOnChange: true,
      Content: ({ Value, Query }) => SettingRows({ Sections: sections, Value, Query }),
    });
  }

  SettingsSections() {
    return [
      {
        Id: "appearance",
        Title: "Appearance",
        Description: "Choose how this example is displayed.",
        Items: [
          {
            Id: "text-size",
            Label: "Text size",
            Description: "Adjust the size of interface text.",
            Keywords: ["font", "zoom"],
            Control: Stepper({
              Key: "text-size-setting",
              Label: "Text size",
              Value: this.state.textSize,
              Min: 90,
              Max: 125,
              Step: 5,
              Format: (value) => `${value}%`,
              OnChange: (value) => this.SetState({ textSize: value, hasSettingsChanges: true }),
            }),
          },
        ],
      },
      {
        Id: "notifications",
        Title: "Notifications",
        Items: [
          {
            Id: "email-summary",
            Label: "Email summary",
            Description: "Receive a summary of recent updates.",
            Keywords: ["mail", "digest"],
            Control: Switch({
              Label: "Email summary",
              Checked: this.state.emailSummary,
              OnChange: (checked) => this.SetState({ emailSummary: checked, hasSettingsChanges: true }),
            }),
          },
          {
            Id: "frequency",
            Label: "Summary frequency",
            Description: "Turn on Email summary to choose how often.",
            Control: SegmentedControl({
              Label: "Summary frequency",
              Look: "joined",
              Disabled: !this.state.emailSummary,
              Value: this.state.summaryInterval,
              Options: [
                { Value: "daily", Label: "Daily" },
                { Value: "weekly", Label: "Weekly" },
              ],
              OnChange: (value) => this.SetState({ summaryInterval: value, hasSettingsChanges: true }),
            }),
          },
        ],
      },
    ];
  }

  ComponentOnMount() {
    this.unsubscribeStore = this.props.store.Subscribe((storeState) => {
      this.SetState({ count: storeState.count, notes: storeState.notes });
    });

    this.unsubscribeRouter = this.props.router.Subscribe((currentPath) => {
      this.SetState({ currentPath });
    });

    CT(".showcase-shell").Data("framework", "ready");
  }

  ComponentOnUnmount() {
    this.unsubscribeStore && this.unsubscribeStore();
    this.unsubscribeRouter && this.unsubscribeRouter();
  }

  Render() {
    return this.views.app();
  }
}
