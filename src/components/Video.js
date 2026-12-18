import { Component } from "./Component.js";
import { CreateComponent } from "./ComponentFactory.js";
import { CT } from "../CTFramework.js";
import { IsText } from "../utils/BrowseItems.js";

const html = CT.Html;

const ValidateVideo = (props) => {
  if (!IsText(props.Label)) throw new TypeError("Video Label must be a non-empty string.");
  if (!Array.isArray(props.Sources) || !props.Sources.length) throw new TypeError("Video Sources must be a non-empty array.");
  for (const source of props.Sources) {
    if (!IsText(source?.Src) || !IsText(source.Type)) throw new TypeError("Video sources need a Src and Type.");
  }

  if (props.Poster !== undefined && !IsText(props.Poster)) throw new TypeError("Video Poster must be a non-empty string.");
  for (const name of ["Width", "Height"]) {
    if (props[name] !== undefined && (!Number.isInteger(props[name]) || props[name] <= 0)) throw new TypeError(`Video ${name} must be a positive integer.`);
  }

  for (const name of ["Muted", "Loop", "Controls", "PlayInView"]) {
    if (props[name] !== undefined && typeof props[name] !== "boolean") throw new TypeError(`Video ${name} must be a boolean.`);
  }

  if (props.Preload !== undefined && !["none", "metadata", "auto"].includes(props.Preload)) throw new TypeError("Video Preload must be none, metadata or auto.");
};

const SameSources = (left, right) => left.length === right.length && left.every(({ Src, Type }, index) => Src === right[index].Src && Type === right[index].Type);

export class VideoComponent extends Component {
  ComponentOnMount() {
    this._video = this.vnode.dom;
    this._video.muted = this.props.Muted ?? true;
    this.Watch();
  }

  ComponentOnUpdate(previous) {
    const watchingChanged = previous.PlayInView !== this.props.PlayInView;
    if (watchingChanged) this.StopWatching();
    if (previous.Muted !== this.props.Muted) this._video.muted = this.props.Muted ?? true;
    if (!SameSources(previous.Sources, this.props.Sources)) {
      this._pausedByUser = false;
      this._video.load?.();
      this.UpdatePlayback();
    }
    if (watchingChanged) this.Watch();
  }

  ComponentOnUnmount() {
    this.StopWatching();
  }

  Watch() {
    const video = this._video;
    if (!this.props.PlayInView || typeof video.play !== "function" || typeof IntersectionObserver !== "function" || !globalThis.matchMedia) return;

    this._motion = matchMedia("(prefers-reduced-motion: reduce)");
    this._pendingPauses = 0;
    this._onMotion = () => this.UpdatePlayback();
    this._motion.addEventListener("change", this._onMotion);
    this._onPause = () => {
      // A scripted pause queues the same event as a click on the native controls.
      if (this._pendingPauses) this._pendingPauses--;
      else if (!video.ended) this._pausedByUser = true;
      this._autoPlaying = false;
    };

    video.addEventListener("pause", this._onPause);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (this._observer !== observer) return;
        this._visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
        this.UpdatePlayback();
      },
      { threshold: 0.5 },
    );

    this._observer = observer;
    observer.observe(video);
  }

  UpdatePlayback() {
    if (!this._observer) return;
    const video = this._video;
    if (!this._visible || this._motion.matches) {
      if (!video.paused) {
        this._pendingPauses++;
        video.pause();
      }

      return;
    }

    if (video.muted && video.paused && !this._pausedByUser && !video.ended) {
      this._autoPlaying = true;
      video.play().catch(() => {
        if (video.paused) this._autoPlaying = false;
      });
    }
  }

  StopWatching() {
    if (!this._observer) return;
    this._observer.disconnect();
    this._observer = null;
    this._motion.removeEventListener("change", this._onMotion);
    this._video.removeEventListener("pause", this._onPause);
    if (this._autoPlaying && !this._video.paused) this._video.pause();
    this._autoPlaying = false;
    this._visible = false;
    this._pendingPauses = 0;
  }

  Render() {
    ValidateVideo(this.props);
    const { Label, Sources, Poster, Width, Height, Muted = true, Loop = true, Controls = true, Preload = "none" } = this.props;

    return html`<video
      class="ct-video"
      playsinline
      ${CT.Attr("aria-label", Label)}
      ${CT.Attr("poster", Poster)}
      ${CT.Attr("width", Width)}
      ${CT.Attr("height", Height)}
      ${CT.Attr("muted", Muted)}
      ${CT.Attr("loop", Loop)}
      ${CT.Attr("controls", Controls)}
      ${CT.Attr("preload", Preload)}
    >
      ${Sources.map(({ Src, Type }) => html`<source ${CT.Attr("src", Src)} ${CT.Attr("type", Type)} />`)}
    </video>`;
  }
}

export const Video = (options = {}) => CreateComponent(VideoComponent, options);
