import CT, { Card, Component, Dialog, SegmentedControl } from "../../../../src/Index.js";
import { CarouselImages } from "../../../fixtures/CarouselImages.js";

const html = CT.Html;
const landscapes = [
  { ClassName: "", Description: "Cool blues in moonlight.", Action: "Save SVG" },
  { ClassName: "ct-button-secondary", Description: "A warm sunset behind two layers of mountains, with a band of deep blue water in the foreground.", Action: "Download SVG" },
  { ClassName: "ct-button-success", Description: "Muted greens and a pale sky over still water.", Action: "Save image" },
];

export class LandscapeCards extends Component {
  constructor(props) {
    super(props);
    this.state = { Preview: null };
  }

  RenderCard(image, index) {
    const { ClassName, Description, Action } = landscapes[index];

    return Card({
      Media: html`<img ${CT.Attr("src", image.Src)} ${CT.Attr("alt", image.Alt)} width="1200" height="675" />`,
      Title: image.Caption,
      HeadingLevel: 4,
      Content: html`<p>${Description}</p>`,
      Footer: html`<div class="landscape-actions">
        <a ${CT.Attr("className", `ct-button ${ClassName}`)} ${CT.Attr("href", image.Src)} ${CT.Attr("download", `${image.Caption}.svg`)}>${Action}</a>
        <button type="button" ${CT.Attr("className", ClassName)} ${CT.On("click", () => this.SetState({ Preview: index }))}>Preview</button>
      </div>`,
    });
  }

  Render() {
    const image = CarouselImages[this.state.Preview];

    return html`<section class="showcase-example" id="landscape-cards">
      <h3>Landscape cards</h3>
      <p>Each download link sits beside a native Preview button in the same color.</p>
      <div class="landscape-row">${CarouselImages.map((item, index) => this.RenderCard(item, index))}</div>
      ${Dialog({
        Open: Boolean(image),
        Title: "Landscape preview",
        Width: "40rem",
        OnClose: () => this.SetState({ Preview: null }),
        Content: image
          ? html`<div class="component-card-content">
              <img class="landscape-preview" ${CT.Attr("src", image.Src)} ${CT.Attr("alt", image.Alt)} width="1200" height="675" />
              ${SegmentedControl({
                Label: "Choose a landscape",
                Layout: "grid",
                Value: this.state.Preview,
                Options: CarouselImages.map((item, index) => ({
                  Value: index,
                  Title: item.Alt,
                  Label: html`<span><img ${CT.Attr("src", item.Src)} alt="" width="64" height="36" /><br />${item.Caption}</span>`,
                })),
                OnChange: (index) => this.SetState({ Preview: index }),
              })}
            </div>`
          : null,
      })}
    </section>`;
  }
}
