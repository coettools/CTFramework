import CT, { Accordion, Alert, Badge, Card, CodeBlock, Combobox, Component, DataTable, Dialog, Tabs } from "../../../dist/ctframework.bundle.min.js";

const html = CT.Html;
const checks = [
  { Id: "build", Name: "Build assets", Status: "Passed", Time: "8 s" },
  { Id: "paths", Name: "Check routes", Status: "Passed", Time: "2 s" },
  { Id: "publish", Name: "Publish preview", Status: "Queued", Time: "—" },
];

class ReleaseWorkspace extends Component {
  constructor(props) {
    super(props);

    this.state = { Environment: "Staging", Open: false, Saved: false };
  }

  Render() {
    return html`<div class="example-stack">
      <div class="example-grid">
        ${Card({
          Title: "Deployment settings",
          Actions: Badge({ Text: "Ready", Type: "success" }),
          Content: html`<div class="example-stack">
            ${Combobox({ Id: "environment", Label: "Environment", Value: this.state.Environment, Options: ["Staging", "Production"], OnChange: (value) => this.SetState({ Environment: value }) })}
            <label class="example-field">Release name <input id="release-name" value="June preview" /></label>
            <label><input type="checkbox" checked /> Run route checks</label>
            <div class="example-actions">
              <button type="button" ${CT.On("click", () => this.SetState({ Open: true }))}>Review release</button>
              <button type="button" class="ct-button-secondary" disabled>Publish</button>
            </div>
          </div>`,
        })}
        ${Card({
          Title: "Release status",
          Content: html`<div class="example-stack">
            ${Alert({ Title: "Checks are running", Message: "The preview publishes after the final check passes." })}
            <label class="example-field">2 of 3 checks passed <progress max="3" value="2"></progress></label>
            <small class="ct-muted">Press <kbd>Esc</kbd> to close the review dialog.</small>
            ${Accordion({ Items: [{ Id: "about", Title: "What gets published?", Content: html`<p>Only the generated distribution goes to the preview.</p>` }] })}
          </div>`,
        })}
      </div>
      ${Tabs({
        Label: "Release details",
        Layout: "tabs",
        Items: [
          {
            Id: "checks",
            Title: "Checks",
            Content: DataTable({
              Data: checks,
              RowKey: "Id",
              Columns: [
                { Key: "Name", Title: "Check" },
                { Key: "Status", Title: "Status" },
                { Key: "Time", Title: "Duration" },
              ],
            }),
          },
          { Id: "command", Title: "Build command", Content: CodeBlock({ Title: "Terminal", Code: "npm run build", Language: "text" }) },
        ],
      })}
      ${Dialog({
        Title: "Review release",
        Open: this.state.Open,
        OnClose: () => this.SetState({ Open: false }),
        Content: html`<p>The deployment target is ${this.state.Environment}.</p>`,
        Actions: [{ Label: "Save settings", OnClick: () => this.SetState({ Open: false, Saved: true }) }],
      })}
      <div role="status">${this.state.Saved ? "Settings saved." : ""}</div>
    </div>`;
  }
}

CT.Start({ App: ReleaseWorkspace, Target: "#app" });
