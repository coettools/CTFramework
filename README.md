# CTFramework

CTFramework is a small raw JavaScript frontend framework for coettools apps.

It uses one small `CT` entry point for HTML templates, components, mounting and direct DOM work.

## Principles

- plain HTML, JavaScript and CSS
- zero runtime dependencies
- small focused API surface
- production code in `src/`
- test and showcase code in `tests/`

## Naming

- PascalCase for classes, components, exported functions and public methods
- camelCase for parameters, local values and callback arguments
- `_camelCase` for private instance values when a private value is needed
- browser and HTML names keep their native spelling, such as `className`, `textContent` and `onClick`

## Structure

```text
src/                     production framework code
scripts/                 local build and browser test helpers
tests/node/              automated Node tests
tests/browser/showcase/  browser smoke test and example app
docs/                    framework documentation
```

## Install

```bash
npm install
```

The only dependency is esbuild, used at build time to bundle ES modules and minify
JavaScript and embedded CSS. It is not included in the browser
runtime. The library still has zero runtime dependencies.

## Commands

```bash
npm run build
npm run test
npm run test:browser
npm run check
npm run package:check
```

`npm run build` writes the distributable ES module package to `dist/`. Real projects import CTFramework from the package name after installation, or from a local package link during development:

```bash
npm link
```

```bash
npm link @coettools/ctframework
```

## Documentation

Start with the [CTFramework Guide](docs/Guide.md). It is the wiki-style documentation hub, with individual practical examples for every public API, service, utility, lifecycle method, DOM helper, and UI component.

`npm run check` also checks the documentation against the source exports: complete imports, the CT method index, component entries and usage examples, and styling references. These checks catch missing or stale entries; changes to behavior and options still need a documentation review alongside the tests and wiki updates.

The [online guide](https://framework.coettools.com/) includes interactive examples. The documentation and tests in this repository work without another project checkout.

Documentation examples should be independent of any application's private setup. Include imports, component definitions and startup for standalone examples; name the required surrounding context for fragments. Explain framework behavior without prescribing a particular application structure or editor.

## Browser Verification

The [BrowseLayout checks](tests/browser/browse-layout/README.md) cover searching,
groups, links, the keyboard, 5,000 items and the narrow forms. The
[Combobox checks](tests/browser/combobox/README.md) cover searchable selection,
capped large lists, native forms and modal focus. The
[PanZoomView checks](tests/browser/pan-zoom-view/README.md) cover SVG/canvas,
camera geometry, drag/pinch/keyboard gestures, resize and managed cleanup.
The [Chart checks](tests/browser/chart/README.md) cover SVG geometry, signed
stacks, formatters, keyboard/touch inspection, full tables and responsive themes.

The [component checks](http://127.0.0.1:4170/tests/browser/components/) cover table
and accordion identity, native dropdown forms/reset, tooltip accessibility, menu
collapse cycles, popup focus, and alert priority. Add `?source` to test source
modules. Follow the [interaction checklist](tests/browser/components/README.md)
as well as the automated results, particularly for native reset-button timing.

Run `npm run test:browser` and open [the showcase](http://127.0.0.1:4170/tests/browser/showcase/). The development server binds only to `127.0.0.1` and serves browser tests, source, and distribution assets. It is not a production server.

The [runtime regression page](http://127.0.0.1:4170/tests/browser/runtime/) checks keyed updates, lifecycle guards, fallback recovery, cleanup, events, forms, dropdowns, toast reuse, and modal behavior. Add `?source` to test source modules instead of the minified bundle. Also run the `rendering`, `code-block`, and `image-carousel` pages under `tests/browser/`. Exercise the controls with mouse, keyboard, and a narrow viewport; Node tests alone do not validate browser behavior.

The [startup and child-view checks](tests/browser/startup/README.md) cover `CT.Start`,
`CT.View`, parent updates, input focus, cleanup, and startup failures.

The [DOM property checks](tests/browser/dom-properties/README.md) cover native form
and datalist associations, retained input focus, writable properties, and setter
failures. Run source, readable, and minified variants before changing DOM bindings.

The [runtime safety checks](tests/browser/runtime-safety/README.md) cover numeric
attribute removal, draft preservation, checkbox properties, template diagnostics,
private error details, bounded update loops and recovery. Exercise the supplied
keyboard and pointer controls at desktop and narrow widths as well.

- [Getting Started](docs/Getting-Started.md)
- [HTML And DOM](docs/Html-And-Dom.md)
- [Component Guide](docs/Component-Guide.md)
- [Components](docs/Components.md)
- [Data And Services](docs/Data-And-Services.md)
- [Styling](docs/Styling.md)
- [API Reference](docs/Api.md)

```js
import CT, {
  Component,
  Router,
  Route,
  Store,
  HttpClient,
  GetFormValues,
  Guid,
  Required,
  MaxLength
} from "@coettools/ctframework";
```

## Basic usage

```js
import CT, { Component } from "@coettools/ctframework";

const html = CT.Html;

class App extends Component {
  constructor(props) {
    super(props);
    this.state = { count: 0 };
  }

  Render() {
    return html`
      <main class="app-shell">
        <h1>CTFramework</h1>
        <button type="button" ${CT.On("click", () => this.SetState({ count: this.state.count + 1 }))}>
          Count: ${this.state.count}
        </button>
      </main>
    `;
  }
}

CT.Start({ App, Target: "#app" });
```

Use `CT.Start({ App, Target: "#app" })` to start an application with readiness and startup error handling included. Use `CT.View({ Component: Child, Props: { Name: "Ada" } })` inside a template or layout to include a managed child component. Do not call a child's `Render()` yourself. See [startup](docs/Getting-Started.md#start-an-application) and [child views](docs/Component-Guide.md#child-components).

## DOM helpers

`CT(...)` is the direct DOM helper. It returns a small chainable selection, modeled on the usefulness of `$()` without importing jQuery:

```js
CT("#save-button")
  .AddClass("is-ready")
  .Attr("aria-disabled", false)
  .On("click", save);

const title = CT(".page-title").Text();
```

`CT(callback)` runs when the document is ready. `CT.Html` is the primary component markup API. It accepts one root HTML element, supports `${value}` for text or child views, and keeps user data out of raw HTML strings. Use `CT.On(eventType, handler)` inside a start tag for events, and `CT.Attr(name, value)` for dynamic attributes.

`CT.On` supports non-bubbling `load` and `error` events, including results
from images that finished before the binding was installed. See
[image events](docs/Html-And-Dom.md#handle-image-loads-and-errors).

```js
const html = CT.Html;

return html`
  <button ${CT.Attr("className", isReady ? "ready" : "waiting")} ${CT.On("click", save)}>
    ${label}
  </button>
`;
```

`CT(...)` returns a chainable selection with PascalCase methods including `Get`, `Find`, `On`, `Attr`, `Data`, `Css`, `Html`, `Text`, `AddClass`, `RemoveClass`, `ToggleClass`, `HasClass`, and `Remove`.

## Browser showcase

The browser showcase is kept outside production code:

```text
tests/browser/showcase/
```

Run the local server:

```bash
npm run test:browser
```

Then open:

```text
http://localhost:4170/tests/browser/showcase/
```

## Default style

CTFramework adds its Split stylesheet once when `CT.Mount(...)` first renders a component: a dark graphite page, layered neutral surfaces, 15px body text, 34px controls, teal actions, and green selection or success states. Coarse-pointer controls and text fields have 44px minimum target height. Native buttons and text fields share compact size tokens; `kbd` and `progress` have defaults too. Role-based CSS properties and normal project styles provide overrides without compatibility aliases or another theme library.

Use [`ct-button-large`](docs/Styling.md#large-buttons) for larger buttons and
button-style links. Read [Styling.md](docs/Styling.md) for the supplied classes,
theme tokens, and component overrides.

## Components

`Chart` draws SVG line, area, scatter, and grouped or stacked bar charts. It
supports mixed continuous series, optional right-axis values, per-category bar
colors, keyboard inspection, a controlled cursor, and a full formatted data table. See
[Chart usage](docs/Components.md#chart) and [chart styling](docs/Styling.md#style-charts).

Read [Components.md](docs/Components.md) for `ApplicationLayout`, `Accordion`, `DataTable`, `Dropdown`, `Combobox`, `MenuBar`, `Meter`, `PanZoomView`, `SettingRows`, `SideNavigation`, `Stepper`, `Tooltip`, `Badge`, `BrowseLayout`, `Card`, `CodeBlock`, `ImageCarousel`, `Video`, `Alert`, `Dialog`, `PopupWindow`, `Toast`, and `FallbackView` usage.

`DataTable` supports opt-in column sorting, row selection and activation, a
current row, scrolling rows, and folded details for narrow tables. Wrapping
columns can define a minimum width and paged tables can opt into hiding a
single-page pager. Scrolling and folding modes also support static rendering.
See [DataTable](docs/Components.md#datatable). Use [SearchPanel](docs/Components.md#searchpanel)
for page search or [SearchDialog](docs/Components.md#searchdialog) for modal
search. Both can use the local [CreateSearchIndex](docs/Data-And-Services.md#create-search-index)
utility or an application search function.

`Meter` shows a labelled bounded value without visible text of its own. `Stepper` edits a bounded number with one keyboard stop and adjacent step buttons. `BrowseLayout` pairs a searchable list with the chosen item, on a page or inside a `Dialog`; `SettingRows` draws labelled setting rows in it. See [Meter](docs/Components.md#meter), [Stepper](docs/Components.md#stepper), [BrowseLayout](docs/Components.md#browselayout), [SettingRows](docs/Components.md#settingrows), and the [Dialog sizes, custom widths and actions](docs/Components.md#dialog).

`Tabs` switches from side-by-side panels to a tab list as its container narrows.
Set `Columns` for equal tracks that wrap into rows, and use `Span: "full"` for a
panel that fills a row. Set `ShowHeadings: false` when panel content already has
its own heading; the column regions keep accessible names. Without `Columns`,
panels retain weighted tracks; `"full"` can still create another row.
`TabLinks` provides the same navigation shape for real page links.
`SideNavigation` supports grouped items, separate actions, and a narrow
select. See [TabLinks](docs/Components.md#tablinks) and
[SideNavigation](docs/Components.md#sidenavigation).
`SplitLayout` pairs a bounded
side column with flexible main content. See
[Tabs](docs/Components.md#tabs) and [SplitLayout](docs/Components.md#splitlayout).
`MenuBar` groups application commands and navigation links. Register command keys with the named
`Shortcuts` service on mount and remove them on unmount. Bare F10 is built into
MenuBar. See [MenuBar usage](docs/Components.md#menubar) and
[keyboard shortcuts](docs/Data-And-Services.md#keyboard-shortcuts).
`Popover` shows structured details from a focusable trigger. `PopoverFor`
shares one preview among HTML or SVG elements matching a selector, with
configurable pointer hover delay and touch behavior. See
[Popover](docs/Components.md#popover) and [PopoverFor](docs/Components.md#popoverfor).

`Timeline` keeps playback, seeking, speed, and event marks together. The
application owns the playback clock and can share its value with a chart cursor.
See [Timeline usage](docs/Components.md#timeline).

`Card` supports edge-to-edge media, header actions and aligned footers on
equal-height cards. Use a [button-style link](docs/Styling.md#links-styled-as-buttons)
to give a footer destination a button treatment. See [Card](docs/Components.md#card).

[Accordion](docs/Components.md#accordion) supports controlled open sections,
per-item summaries and inline disclosures. [Toast](docs/Components.md#toast)
supports action buttons and optional timed dismissal.

Use [Switch](docs/Components.md#switch) for one on/off setting,
[SegmentedControl](docs/Components.md#segmentedcontrol) for one visible choice,
and [ToggleGroup](docs/Components.md#togglegroup) for several. Use
[SuggestingTextArea](docs/Components.md#suggestingtextarea) to suggest matches
after a trigger or from the [whole field](docs/Components.md#suggest-matches-for-the-whole-field).
[Dropdown](docs/Components.md#dropdown) can omit its placeholder
option, and both it and [Stepper](docs/Components.md#stepper) can visually hide
labels when surrounding text already identifies the fields. See
[control state and navigation](docs/Component-Guide.md#control-state-and-navigation).

[ReorderableList](docs/Components.md#reorderablelist) lets users move rows with
a mouse, touch, or keyboard. The parent updates the order using `OnMove(id, to)`.

`Steps` presents numbered instructions as a compact ordered list or
responsive cards. See [usage](docs/Components.md#steps) and
[style overrides](docs/Styling.md#style-steps).

`Combobox` provides searchable, controlled single selection for long option lists, including grouped and disabled options. `PanZoomView` provides a bounded pan and zoom viewport for SVG content or a canvas draw callback, with primary or secondary zoom buttons. See their [usage](docs/Components.md#combobox), [viewport examples](docs/Components.md#panzoomview), and [style overrides](docs/Styling.md#style-comboboxes-and-pan-zoom-views).

`ImageCarousel` provides manual image navigation, captions, slide selectors,
keyboard controls, and touch/drag swiping. It handles empty galleries and failed
images without adding dependencies. See [usage](docs/Components.md#imagecarousel)
and [style overrides](docs/Styling.md#style-image-galleries).

`Video` plays clips inline with native controls. Opt in to muted playback while
at least half the clip is visible. Automatic playback respects reduced motion
and manual pauses. See [usage](docs/Components.md#video) and
[styling](docs/Styling.md#style-video).

`CodeBlock` displays formatted source with basic syntax colours, line numbers, Copy,
and a Wrap toggle. It supports JavaScript, C# (`Language: "csharp"`), HTML, CSS, JSON,
and plain text. The wiki and showcase use it for their code examples. See the
[component options](docs/Components.md#codeblock) and [style overrides](docs/Styling.md#style-code-examples).

## License

CTFramework is licensed under the [MIT License](LICENSE).

## Contributing

Keep source, tests, and tooling readable: two-space indentation, double quotes, semicolons, focused methods, and blank lines between distinct steps. Use `_` for a required but unused callback argument. Preserve public signatures and side effects.

The coettools C# master standard, `CSHARP_CODE_CONVENTIONS.md`, governs the C# examples.
Keep their tabs, block-scoped namespaces, explicit visibility and method bodies;
JavaScript containers keep the formatting above. Lexer and clipboard tests also
include deliberately incomplete or nonconforming source to verify text preservation.

Run `npm run check` and exercise the relevant browser tests before submitting changes. Update the API documentation and examples when behavior changes. Generate bundles with the build command rather than editing them by hand.

Public documentation should explain installation, APIs, examples, styling, and contribution. Keep internal reviews, task notes, approval records, and local verification reports out of Git and package output. New public guides must be explicitly added to the documentation allowlist and reviewed for their intended audience.
