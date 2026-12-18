import CT, { Accordion, Component, PopoverFor, SuggestingTextArea, Switch } from "../../../../src/Index.js";

const html = CT.Html;
const ProjectDetails = (project) => `${project.Team} · ${project.Region} · ${project.Jobs} completed jobs`;

export class ProjectNotes extends Component {
  constructor(props) {
    super(props);
    this.state = { Text: "", LastProject: "", Details: false, Project: "" };
  }

  Find(query) {
    return this.props.Projects.filter((project) => project.Name.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 8)
      .map((project) => ({ Value: project.Id, Label: project.Name, Description: ProjectDetails(project) }));
  }

  Render() {
    const { Projects } = this.props;
    const { Text, LastProject, Details, Project } = this.state;

    return html`<section class="showcase-example" id="project-notes">
      <h3>Preview projects and write a note</h3>
      <p>Hover over a project or focus its link to preview it. A tap opens the project directly. <a href="components#project-note">Skip to the note</a></p>
      <p class="project-links">${Projects.map((project) => html`<a ${CT.Attr("data-project", project.Id)} ${CT.Attr("href", `utilities/Project-${project.Id}`)}>${project.Name}</a>`)}</p>
      ${PopoverFor({
        Selector: "#project-notes [data-project]",
        Open: "hover",
        Delay: 300,
        Touch: "follow",
        Placement: "top",
        Width: "20rem",
        Content: (link) => {
          const project = Projects.find((item) => item.Id === Number(link.dataset.project));

          return project ? html`<span><strong>${project.Name}</strong><br />${ProjectDetails(project)}</span>` : null;
        },
      })}
      ${SuggestingTextArea({
        Id: "project-note",
        Label: "Project note",
        Hint: "Type @project 1 and use the arrows to choose a project. Press Enter or Tab to insert its name in brackets.",
        Rows: 3,
        Value: Text,
        Trigger: "@",
        Find: (query) => this.Find(query),
        Insert: (option) => `[${option.Label}]`,
        OnInsert: (option) => this.SetState({ LastProject: option.Label }),
        OnChange: (text) => this.SetState({ Text: text.trimEnd() }),
      })}
      ${Accordion({
        Key: "note-preview",
        HeadingLevel: null,
        Look: "plain",
        Items: [
          {
            Id: "preview",
            Title: "Note preview",
            Aside: Details ? "With insertion details" : "Text only",
            Content: html`<div>
              <div class="note-option">
                <span id="show-details">Show last insertion</span>
                ${Switch({ LabelId: "show-details", Checked: Details, OnChange: (checked) => this.SetState({ Details: checked }) })}
              </div>
              <p class="note-preview">${Text || "No text yet."}</p>
              ${Details ? html`<p>${LastProject ? `Last project inserted: ${LastProject}` : "No project inserted yet."}</p>` : null}
            </div>`,
          },
        ],
      })}
      ${SuggestingTextArea({
        Id: "project-name",
        Label: "Project name",
        Hint: "Type “pr” for suggestions or enter a new project name. Press Down then Enter to replace the entire field with the first match in brackets.",
        Rows: 2,
        Value: Project,
        Trigger: null,
        MinQuery: 2,
        Find: (query) => this.Find(query),
        Insert: (option) => `[${option.Label}]`,
        OnChange: (text) => this.SetState({ Project: text }),
      })}
    </section>`;
  }
}
