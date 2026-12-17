import CT, { Component, ReorderableList } from "../../../../src/Index.js";

const html = CT.Html;

export class ReviewQueue extends Component {
  constructor(props) {
    super(props);
    this.state = {
      Checks: [
        { Id: "links", Label: "Links" },
        { Id: "headings", Label: "Headings" },
        { Id: "images", Label: "Images" },
        { Id: "contrast", Label: "Contrast" },
        { Id: "keyboard", Label: "Keyboard" },
        { Id: "touch", Label: "Touch" },
        { Id: "zoom", Label: "Zoom" },
        { Id: "forms", Label: "Forms" },
      ],
    };
  }

  Move(id, to) {
    const checks = this.state.Checks.slice();
    const from = checks.findIndex((check) => check.Id === id);
    if (from < 0 || from === to) return;

    const [moved] = checks.splice(from, 1);
    checks.splice(to, 0, moved);
    this.SetState({ Checks: checks });
  }

  ToggleFlag(id) {
    this.SetState({ Checks: this.state.Checks.map((check) => (check.Id === id ? { ...check, Flagged: !check.Flagged } : check)) });
  }

  RenderCheck({ Id, Label, Flagged }) {
    const action = Flagged ? "Unflag" : "Flag";

    return html`<div class="review-check">
      <span>${Label}</span>
      <button type="button" class="ct-button-secondary" ${CT.Attr("aria-label", `${action} ${Label}`)} ${CT.On("click", () => this.ToggleFlag(Id))}>${action}</button>
    </div>`;
  }

  Render() {
    return html`<section class="showcase-example" id="review-queue">
      <h3>Reorder the review queue</h3>
      <p>Drag a handle or focus it and press Space. Use Up or Down to move the row, then Space to drop it or Escape to cancel.</p>
      ${ReorderableList({
        Label: "Review queue",
        Items: this.state.Checks.map((check) => ({ Id: check.Id, Label: check.Label, Content: this.RenderCheck(check) })),
        OnMove: (id, to) => this.Move(id, to),
      })}
    </section>`;
  }
}
