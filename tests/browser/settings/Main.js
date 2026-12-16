import CT, { BrowseLayout, Component, Dialog, Meter, SettingItems, SettingRows, Stepper } from "../../../dist/ctframework.bundle.min.js";

const html = CT.Html;

class Workspace extends Component {
  constructor(props) {
    super(props);

    this.state = { Open: false, Section: "appearance", Query: "", Scale: 100, Jobs: 3, Changes: 0 };
  }

  RenderSettings() {
    const { Section, Query, Scale, Jobs } = this.state;

    const sections = [
      {
        Id: "appearance",
        Title: "Appearance",
        Items: [
          {
            Id: "scale",
            Label: "Display size",
            Description: "Scale labels in the workspace.",
            Keywords: ["zoom", "number"],
            Control: Stepper({
              Key: "display-size",
              Label: "Display size",
              Value: Scale,
              Min: 90,
              Max: 125,
              Step: 5,
              LargeStep: 10,
              Format: (value) => `${value}%`,
              OnChange: (value) => this.SetState((state) => ({ Scale: value, Changes: state.Changes + 1 })),
            }),
          },
        ],
      },
      {
        Id: "jobs",
        Title: "Jobs",
        Items: [
          {
            Id: "parallel",
            Label: "Concurrent jobs",
            Description: "Set the number of tasks that can run together.",
            Control: Stepper({
              Key: "concurrent-jobs",
              Label: "Concurrent jobs",
              Value: Jobs,
              Min: 1,
              Max: 20,
              OnChange: (value) => this.SetState({ Jobs: value }),
            }),
          },
        ],
      },
    ];

    return BrowseLayout({
      Key: "preferences",
      Label: "Workspace preferences",
      SearchLabel: "Search settings",
      SideWidth: { Min: "8rem", Max: "12rem" },
      StackBelow: "32rem",
      Items: SettingItems(sections),
      Value: Section,
      Query,
      OnChange: (section) => this.SetState({ Section: section }),
      OnQueryChange: (query) => this.SetState({ Query: query }),
      ClearOnChange: true,
      Content: (state) => SettingRows({ Sections: sections, ...state }),
    });
  }

  Render() {
    const { Open, Scale, Changes } = this.state;

    return html`<section>
      <button type="button" ${CT.On("click", () => this.SetState({ Open: true }))}>Open settings</button>
      <div class="example-meters">
        <p>Storage used · 7 of 10 ${Meter({ Label: "Storage used", Value: 7, Max: 10 })}</p>
        <p>Budget used · 12 of 10 (above limit) ${Meter({ Label: "Budget used", Value: 12, Max: 10, High: 8 })}</p>
      </div>
      <output id="changes">${Changes}</output>
      ${!Open ? this.RenderSettings() : null}
      ${Dialog({
        Title: "Settings",
        Open,
        Width: "52rem",
        OnClose: () => this.SetState({ Open: false }),
        Content: Open ? html`<div>${this.RenderSettings()}</div>` : null,
        Actions: [{ Label: "Apply", Disabled: Scale === 100, OnClick: () => this.SetState({ Open: false }) }],
      })}
    </section>`;
  }
}

CT.Start({ App: Workspace, Target: "#app" });
