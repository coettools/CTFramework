import assert from "node:assert/strict";
import test from "node:test";
import { Video } from "../../src/Index.js";

const Sources = [
  { Src: "/orbit.webm", Type: "video/webm" },
  { Src: "/orbit.mp4", Type: "video/mp4" },
];

const Create = (options = {}) => {
  const view = Video({ Label: "Orbit", Sources, ...options });

  return new view.tag(view.props);
};

const Attributes = (view) => Object.fromEntries(view.props.values.filter((item) => item.name).map(({ name, value }) => [name, value]));

test("Video renders a labelled inline player with ordered sources and native controls", () => {
  const component = Create({ Key: 0, Poster: "/orbit.png", Width: 640, Height: 360 });
  const view = component.Render();
  assert.equal(Video({ Key: 0 }).key, 0);
  assert.match(view.props.strings.join(""), /<video\s+class="ct-video"\s+playsinline/);
  assert.doesNotMatch(view.props.strings.join(""), /autoplay/);
  assert.deepEqual(Attributes(view), { "aria-label": "Orbit", poster: "/orbit.png", width: 640, height: 360, muted: true, loop: true, controls: true, preload: "none" });
  assert.deepEqual(
    view.props.values.find(Array.isArray).map(Attributes),
    Sources.map(({ Src, Type }) => ({ src: Src, type: Type })),
  );
  const custom = Attributes(Create({ Muted: false, Loop: false, Controls: false, Preload: "metadata" }).Render());
  assert.deepEqual([custom.muted, custom.loop, custom.controls, custom.preload], [false, false, false, "metadata"]);
});

test("Video rejects incomplete sources, empty labels and invalid options", () => {
  for (const options of [
    { Label: " " },
    { Sources: [] },
    { Sources: [{ Src: "a" }] },
    { Sources: [null] },
    { Sources: [{ Type: "video/mp4", Src: "" }] },
    { Poster: 9 },
    { Width: -1 },
    { Height: 1.1 },
    { Preload: "lazy" },
    { Muted: 1 },
    { Loop: null },
    { PlayInView: "yes" },
    { Controls: 0 },
  ]) {
    assert.throws(() => Create(options).Render(), TypeError);
  }
});

test("Video can mount in a static DOM without playback APIs", () => {
  const component = Create({ PlayInView: true });
  component.vnode = { dom: {} };
  component.ComponentOnMount();
  component.ComponentOnUnmount();
});

const Player = (t, options = {}, reduced = false) => {
  const motion = Object.assign(new EventTarget(), { matches: reduced });
  let observer;
  class Observer {
    constructor(callback, settings) {
      observer = this;
      this.callback = callback;
      assert.equal(settings.threshold, 0.5);
    }
    observe(node) {
      assert.equal(node, video);
    }
    disconnect() {
      this.disconnected = true;
    }
  }
  for (const [name, value] of Object.entries({ IntersectionObserver: Observer, matchMedia: () => motion })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    globalThis[name] = value;
    t.after(() => (original ? Object.defineProperty(globalThis, name, original) : delete globalThis[name]));
  }

  const video = Object.assign(new EventTarget(), { paused: true, plays: 0, loads: 0 });
  video.play = async () => {
    video.plays++;
    video.paused = false;
  };

  video.pause = () => {
    video.paused = true;
    video.dispatchEvent(new Event("pause"));
  };

  video.load = () => {
    video.loads++;
    video.paused = true;
  };

  const component = Create({ PlayInView: true, ...options });
  component.vnode = { dom: video };
  component.ComponentOnMount();
  const Update = (changes) => {
    const previous = component.props;
    component.props = { ...previous, ...changes };
    component.ComponentOnUpdate(previous);
  };

  const Show = (ratio) => observer.callback([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]);
  const Reduce = (matches) => {
    motion.matches = matches;
    motion.dispatchEvent(new Event("change"));
  };

  return { component, video, observer, Show, Reduce, Update };
};

test("Video plays at half visibility, resumes after leaving, and remembers a user pause", (t) => {
  const { video, Show, component, observer, Reduce } = Player(t);
  Show(0.49);
  assert.equal(video.plays, 0);
  Show(0.5);
  assert.equal(video.paused, false);
  Show(0.2);
  assert.equal(video.paused, true);
  Show(1);
  assert.equal(video.plays, 2);
  video.pause();
  Show(0);
  Show(1);
  assert.equal(video.plays, 2);
  component.ComponentOnUnmount();
  assert.ok(observer.disconnected);
  Show(1);
  Reduce(false);
  assert.equal(video.plays, 2);
});

test("Video respects reduced motion at mount and when the preference changes", (t) => {
  const { video, Show, Reduce, component } = Player(t, {}, true);
  Show(1);
  assert.equal(video.plays, 0);
  Reduce(false);
  assert.equal(video.plays, 1);
  Reduce(true);
  assert.equal(video.paused, true);
  component.ComponentOnUnmount();
  Reduce(false);
  Show(1);
  assert.equal(video.plays, 1);
});

test("Video requires opt-in and never starts with sound", (t) => {
  const { video, Update, observer, Show, component } = Player(t, { PlayInView: false, Muted: false });
  assert.equal(observer, undefined);
  Update({ PlayInView: true });
  Show(1);
  assert.equal(video.plays, 0);
  Update({ Muted: true });
  Show(0);
  Show(1);
  assert.equal(video.plays, 1);
  Update({ PlayInView: false });
  assert.equal(video.paused, true);
  component.ComponentOnUnmount();
});

test("Video keeps manual controls after rejected play and reloads only for changed sources", async (t) => {
  const { video, Show, Update, component } = Player(t);
  const play = video.play;
  video.play = async () => {
    throw new Error("Playback denied");
  };

  Show(1);
  await Promise.resolve();
  assert.equal(video.paused, true);
  video.play = play;
  await video.play();
  video.pause();
  Update({ Sources: Sources.map((source) => ({ ...source })) });
  assert.equal(video.loads, 0);
  Update({ Sources: [Sources[1]] });
  assert.equal(video.loads, 1);
  assert.equal(video.plays, 2);
  component.ComponentOnUnmount();
  assert.equal(video.paused, true);
});
