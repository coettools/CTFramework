import CT, { Accordion, Component, DataTable, Dropdown, SegmentedControl, Stepper, ToggleGroup } from "../../../../src/Index.js";

const html = CT.Html;
const jobs = [
  { Id: 1, Task: "Refresh the search index for the project archive", Team: "Search", Status: "Running", Minutes: 6 },
  { Id: 2, Task: "Check links in the getting started guide", Team: "Docs", Status: "Done", Minutes: 2 },
  { Id: 3, Task: "Generate thumbnails for the landscape gallery", Team: "Media", Status: "Done", Minutes: 9 },
  { Id: 4, Task: "Compare the latest dashboard totals with yesterday’s report", Team: "Data", Status: "Running", Minutes: 4 },
  { Id: 5, Task: "Run the keyboard navigation checks", Team: "QA", Status: "Queued", Minutes: 0 },
  { Id: 6, Task: "Verify the deployment package", Team: "Release", Status: "Done", Minutes: 7 },
  { Id: 7, Task: "Update the preview service", Team: "Runtime", Status: "Queued", Minutes: 0 },
];

const teams = ["Search", "Docs", "Media", "Data", "QA", "Release", "Runtime", "Design"].map((team) => {
  const count = jobs.filter((job) => job.Team === team).length;

  return { Value: team, Label: team, Count: count, Disabled: !count };
});

const filters = { Status: "All", Teams: [], Comparison: "", Minutes: 0 };

export class JobLog extends Component {
  constructor(props) {
    super(props);

    this.state = { ...filters, Open: ["status"], Current: 1, Pinned: null, Page: 1, Sort: null };
    this._rows = jobs;
    this._onPageChange = (page) => this.SetState({ Page: page });
    this._onSortChange = (sort) => this.SetState({ Sort: sort });
    this._columns = [
      { Key: "Task", Title: "Task", RowHeader: true, MinWidth: "9rem", Sortable: true, Render: (row) => `${row.Id}. ${row.Task}` },
      { Key: "Team", Priority: 2 },
      { Key: "Status", Priority: 2 },
      { Key: "Minutes", Align: "end", Priority: 2, Sortable: true },
      {
        Key: "Pin",
        Priority: 3,
        Render: (row) => html`<button type="button" class="ct-button-secondary" ${CT.On("click", () => this.SetState({ Pinned: row.Id }))}>Pin job ${row.Id}</button>`,
      },
    ];
  }

  Filter(change) {
    const { Status, Teams, Comparison, Minutes } = { ...this.state, ...change };
    this._rows = jobs.filter((job) => {
      if (Status !== "All" && job.Status !== Status) return false;
      if (Teams.length && !Teams.includes(job.Team)) return false;

      return Comparison ? job.Minutes <= Minutes : job.Minutes >= Minutes;
    });

    this.SetState({ ...change, Page: 1 });
  }

  Filters() {
    const { Open, Status, Teams, Comparison, Minutes } = this.state;

    return Accordion({
      Key: "job-filters",
      Multiple: true,
      HeadingLevel: 4,
      OpenIds: Open,
      OnOpenChange: (ids) => this.SetState({ Open: ids }),
      Items: [
        {
          Id: "status",
          Title: "Status",
          Aside: Status,
          Content: SegmentedControl({
            Label: "Job status",
            Value: Status,
            Options: ["All", "Running", "Done", "Queued"].map((status) => ({
              Value: status,
              Label: status,
              Count: jobs.filter((job) => status === "All" || status === job.Status).length,
            })),
            Actions: html`<button type="button" class="ct-button-secondary" ${CT.On("click", () => this.Filter(filters))}>Reset filters</button>`,
            OnChange: (value) => this.Filter({ Status: value }),
          }),
        },
        {
          Id: "details",
          Title: "Team and time",
          Aside: `${Teams.join(", ") || "All teams"} · ${Comparison || "at least"} ${Minutes} min`,
          Content: html`<div class="component-card-content">
            <span id="job-teams">Choose up to three teams</span>
            ${ToggleGroup({
              LabelId: "job-teams",
              Values: Teams,
              Options: teams,
              Max: 3,
              OnChange: (values) => this.Filter({ Teams: values }),
            })}
            <div class="job-duration">
              <span>Elapsed time</span>
              ${Dropdown({
                Label: "Elapsed time comparison",
                HideLabel: true,
                Placeholder: null,
                Value: Comparison,
                Options: [
                  { Value: "", Label: "at least" },
                  { Value: "at most", Label: "at most" },
                ],
                OnChange: (value) => this.Filter({ Comparison: value }),
              })}
              ${Stepper({
                Label: "Elapsed minutes",
                HideLabel: true,
                Min: 0,
                Max: 10,
                Value: Minutes,
                OnChange: (value) => this.Filter({ Minutes: value }),
              })}
              <span>minutes</span>
            </div>
          </div>`,
        },
      ],
    });
  }

  Render() {
    const { Current, Pinned, Page, Sort } = this.state;

    return html`<section class="showcase-example" id="job-log">
      <h3>Filter the job log</h3>
      <div>
        <button type="button" class="ct-button-secondary" ${CT.On("click", () => this.SetState({ Open: ["status", "details"] }))}>Open all filters</button>
      </div>
      ${this.Filters()}
      <p>Click a row or press Enter to make it current. Pin a job separately. Sort a column three times to restore the original order.</p>
      <p role="status">Current job ${Current} · ${Pinned ? `Pinned job ${Pinned}` : "No pinned job"} · ${this._rows.length} of ${jobs.length} match</p>
      ${DataTable({
        Label: "Job log",
        Data: this._rows,
        Columns: this._columns,
        Narrow: "fold",
        ShowSearch: false,
        CurrentRow: Current,
        OnRowActivate: (row) => this.SetState({ Current: row.Id }),
        Pager: "auto",
        PageSize: 4,
        Page,
        OnPageChange: this._onPageChange,
        Unsort: true,
        Sort,
        OnSortChange: this._onSortChange,
      })}
    </section>`;
  }
}
