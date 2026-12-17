import { CodeBlock } from "../../../../src/Index.js";

const Snippet = (Id, Title, Code) => ({ Id, Title, Content: CodeBlock({ Title, Code }) });

export const ControlSnippets = () => [
  Snippet(
    "accordion",
    "Accordion",
    `Accordion({
  HeadingLevel: 4, Multiple: true,
  OpenIds: this.state.Open,
  OnOpenChange: (ids) => this.SetState({ Open: ids }),
  Items: [{ Id: "status", Title: "Status", Aside: status, Content: filters }]
});

// For a short fold inside a card, omit the heading.
Accordion({
  Key: "note-preview", HeadingLevel: null, Look: "plain",
  Items: [{ Id: "note", Title: "Preview", Content: this.state.Text }]
});`,
  ),
  Snippet(
    "button-link",
    "Links styled as buttons",
    'html`<a class="ct-button" href="/projects">Projects</a>\n<a class="ct-button ct-button-secondary" href="/notes">Notes</a>\n<a class="ct-button ct-button-success" href="/results">Results</a>`;',
  ),
  Snippet(
    "card",
    "Card",
    [
      "Card({",
      '  Media: html`<img src="/ridge.svg" alt="Blue mountain ridges" />`,',
      '  Title: "Northern ridge", HeadingLevel: 3,',
      '  Actions: html`<button type="button" ${CT.On("click", preview)}>Preview</button>`,',
      "  Content: html`<p>Cool blues in moonlight.</p>`,",
      '  Footer: html`<a class="ct-button" href="/ridge.svg" download>Save SVG</a>`',
      "});",
    ].join("\n"),
  ),
  Snippet(
    "current-row",
    "DataTable rows and sorting",
    `DataTable({
  Label: "Job log", Data: jobs, Narrow: "fold",
  Columns: [
    { Key: "Task", RowHeader: true, Sortable: true, MinWidth: "9rem" },
    { Key: "Team", Priority: 2 }
  ],
  CurrentRow: this.state.Current,
  OnRowActivate: (row) => this.SetState({ Current: row.Id }),
  Pager: "auto", // Hide a single page. The default is "always".
  Unsort: true, Sort: this.state.Sort,
  OnSortChange: (sort) => this.SetState({ Sort: sort })
});`,
  ),
  Snippet(
    "inline-fields",
    "Dropdown and Stepper in a sentence",
    `// The surrounding text already identifies the fields.
Dropdown({
  Label: "Elapsed time comparison", HideLabel: true, Placeholder: null,
  Value: this.state.Comparison,
  Options: [{ Value: "", Label: "at least" }, { Value: "max", Label: "at most" }],
  OnChange: (value) => this.SetState({ Comparison: value })
});

Stepper({
  Label: "Elapsed minutes", HideLabel: true,
  Min: 0, Max: 10, Value: this.state.Minutes,
  OnChange: (value) => this.SetState({ Minutes: value })
});`,
  ),
  Snippet(
    "popover-for",
    "PopoverFor",
    `PopoverFor({
  Selector: "#project-notes [data-project]",
  Open: "hover", Placement: "top",
  Content: (link) => describeProject(link.dataset.project)
});`,
  ),
  Snippet(
    "segmented-control",
    "SegmentedControl",
    `SegmentedControl({
  Label: "Job status", Value: this.state.Status,
  Options: [
    { Value: "All", Label: "All", Count: 7 },
    { Value: "Done", Label: "Done", Count: 3 }
  ],
  OnChange: (value) => this.SetState({ Status: value })
});`,
  ),
  Snippet(
    "side-navigation",
    "SideNavigation",
    `SideNavigation({
  Title: "Deployment areas", ActiveId: this.state.Area,
  IsWithin: true, Collapsible: false, Narrow: "select",
  Items: [
    { Id: "runtime", Label: "Runtime" },
    { Id: "services", Label: "Services", Group: "Monitoring" }
  ],
  Actions: settingsButton,
  OnNavigate: (item) => this.SetState({ Area: item.Id })
});`,
  ),
  Snippet(
    "suggesting-text-area",
    "SuggestingTextArea",
    `SuggestingTextArea({
  Label: "Project note", Hint: "Type @ and a project name.",
  Value: this.state.Text, Trigger: "@",
  Find: (query) => projects.filter((item) => item.Label.includes(query)),
  Insert: (item) => "[" + item.Label + "]",
  OnChange: (text) => this.SetState({ Text: text.trimEnd() })
});`,
  ),
  Snippet(
    "switch",
    "Switch",
    `Switch({
  Label: "Email summary", Checked: this.state.EmailSummary,
  OnChange: (checked) => this.SetState({ EmailSummary: checked })
});`,
  ),
  Snippet(
    "tab-links",
    "TabLinks",
    `TabLinks({
  Label: "Showcase pages", Value: router.currentPath,
  Items: [
    { Id: "/notes", Title: "Notes", Href: router.basePath + "/notes" },
    { Id: "/dom", Title: "DOM", Href: router.basePath + "/dom" }
  ],
  OnNavigate: (event, item) => {
    event.preventDefault();
    router.Navigate(item.Id);
  }
});`,
  ),
  Snippet(
    "toast",
    "Toast",
    `// Keep Review available on the page when the message expires.
Toast({
  Key: "deployment-notice", Visible: Boolean(this.state.notice),
  Message: this.state.notice, Duration: 8000,
  Actions: [{ Label: "Review", OnClick: review }],
  OnClose: () => this.SetState({ notice: null })
});`,
  ),
  Snippet(
    "toggle-group",
    "ToggleGroup",
    `ToggleGroup({
  Label: "Teams", Values: this.state.Teams, Max: 3,
  Options: teams.map((team) => ({ Value: team.Id, Label: team.Name })),
  OnChange: (values) => this.SetState({ Teams: values })
});`,
  ),
];
