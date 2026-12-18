import CT, { Component } from "../../../../src/Index.js";
import { CarouselImages } from "../../../fixtures/CarouselImages.js";

const html = CT.Html;

export class ImageStatus extends Component {
  constructor(props) {
    super(props);
    this.state = { Broken: false, Status: "Loading image" };
  }

  Render() {
    const { Broken, Status } = this.state;
    const image = CarouselImages[0];

    return html`<section id="image-status" class="showcase-example">
      <h3>Image events</h3>
      <img
        width="160"
        height="90"
        ${CT.Attr("src", Broken ? "data:image/png;base64,invalid" : image.Src)}
        ${CT.Attr("alt", image.Alt)}
        ${CT.Attr("hidden", Status === "Image unavailable")}
        ${CT.On("load", () => this.SetState({ Status: "Image loaded" }))}
        ${CT.On("error", () => this.SetState({ Status: "Image unavailable" }))}
      />
      <p role="status">${Status}</p>
      <button type="button" class="ct-button-secondary" ${CT.On("click", () => this.SetState({ Broken: !Broken, Status: "Loading image" }))}>${Broken ? "Restore image" : "Try a broken image"}</button>
    </section>`;
  }
}
