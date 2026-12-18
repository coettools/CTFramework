# CTFramework Styling

Split is the default coettools design: dark graphite surroundings, layered neutral
surfaces, compact controls, teal actions, and green selection or success states. Borders stay neutral;
accent edges belong to headers and selected navigation items.

At the default 16px root size, body text is 15px and controls have a 34px minimum
height. On coarse pointers, buttons, menu items, icon controls, and text fields
have a 44px minimum target height; text inputs use at least 16px text. The root
font size stays available for project overrides.

## Load The Default

`CT.Start` and `CT.Mount` add the stylesheet once. Both standalone bundles embed it; no separate
framework CSS download or import is needed. The module distribution includes its
stylesheet in styles/Default.css.

```js
import CT, { Card, Component } from "./vendor/ctframework.bundle.min.js";

class App extends Component {
  Render() {
    return Card({
      Title: "Project status",
      Content: CT.Html`<p>Ready to work.</p>`
    });
  }
}

CT.Start({ App, Target: "#app" });
```

The stylesheet uses `@layer ctframework`. Normal, unlayered project CSS takes
precedence even when loaded before the first mount. Do not edit the vendor bundle
or framework source from a consuming project.

## Surface And Accent Roles

| Role | Default |
| --- | --- |
| Page, application navigation, inputs | Dark graphite #151719 |
| Cards, panels, dialogs, popups | Surface #1b1e21 |
| Headers, alerts, raised regions | Raised surface #24282c |
| Primary actions, links, keyboard focus | Teal #2ab0b5 |
| Selected navigation and success | Green #32cd32 |
| Panels / controls / badges | 10px / 6px / pill corners at the default 16px root size |

Use the same roles in project-specific themes. Do not use a success color to imply
that an unrelated action succeeded. Status badges also include text, not color alone.

## Supplied Classes

```js
const html = CT.Html;

const Dashboard = () => html`
  <main class="ct-shell">
    <section class="ct-panel">
      <p class="ct-eyebrow">Project status</p>
      <h1>Ready to work</h1>
      <p class="ct-muted">Select a project to continue.</p>
      <button type="button">Open project</button>
      <button type="button" class="ct-button-secondary">Cancel</button>
    </section>
  </main>
`;
```

| Class | Purpose |
| --- | --- |
| `ct-shell` | Centered page container with responsive spacing. |
| `ct-panel` | Neutral content surface with a border and rounded corners. |
| `ct-eyebrow` | Small uppercase accent label. |
| `ct-muted` | Secondary readable text. |
| `ct-button` | Gives an anchor the size, color, weight, and focus treatment of a native button. |
| `ct-button-large` | Larger text, padding, and minimum height for a native button or a `ct-button` link. |
| `ct-button-secondary` | Transparent secondary action; raised surface on hover. |
| `ct-button-success` | Filled positive action with its own hover color. |
| `ct-status` | Compact success-colored monospace status text. |
| `ct-error` | Error text. |
| `ct-code-snippet` | Plain wrapping preformatted text, also used by startup/error fallbacks. Use CodeBlock for interactive source examples. |

Native buttons, fields, links, `kbd`, `progress`, and keyboard focus indicators are styled as well.
Use labels on fields and keep the visible focus outline.

### Links styled as buttons

Use an anchor with `ct-button` when a prominent action goes to another
address. Add `ct-button-secondary` or `ct-button-success` for the matching
button color. These links keep their native navigation, context menu, and
keyboard behavior. They use the button height, padding, font size and
radius tokens, including the larger coarse-pointer target. Their button
appearance persists on hover and after visiting the destination.

```html
<a class="ct-button" href="/projects">Browse projects</a>
<a class="ct-button ct-button-secondary" href="/help">Read the help guide</a>
<a class="ct-button ct-button-success" href="/downloads">Get the files</a>
```

Use a button for a command such as opening a dialog. Omit unavailable
destinations and reserve native `disabled` for buttons.

The default `kbd` style marks a keyboard key without a utility class. Native
`progress` uses the teal accent. Supply text for its purpose and
current value; the bar alone does not explain progress.
Checkboxes, radios, and ranges keep their intrinsic size and use the teal accent.

```html
<p>Press <kbd>F10</kbd> to focus the menu.</p>
<label for="upload-progress">Upload progress</label>
<progress id="upload-progress" value="3" max="5">3 of 5</progress>
<span>3 of 5 files</span>
```

### Large buttons

Add `ct-button-large` to a native button or a link styled with `ct-button`.
The class keeps the button's color, weight, border, radius, and focus styles.
Labels stay on one line. On coarse pointers, the minimum height is the largest
of `--ct-button-large-height`, `2.75rem`, and `44px`.

```html
<button type="button" class="ct-button-large">Start review</button>
<a class="ct-button ct-button-large" href="/projects">Browse projects</a>
<a class="ct-button ct-button-large ct-button-secondary" href="/help">Read the guide</a>
```

## Theme Properties

Names describe purpose rather than a particular palette. These are the supported
properties; no compatibility aliases are provided.

| Property | Default | Purpose |
| --- | --- | --- |
| `--ct-color-background` | #151719 | Page, navigation, code and field backgrounds. |
| `--ct-color-surface` | #1b1e21 | Panels, cards and windows. |
| `--ct-color-surface-raised` | #24282c | Headers, alerts and secondary hover surfaces. |
| `--ct-color-accent` | #2ab0b5 | Main actions, links, selected accent edges and focus. |
| `--ct-color-accent-hover` | #46c8cc | Primary action hover. |
| `--ct-color-on-accent` | #021019 | Text on filled primary and success actions. |
| `--ct-color-success` | #32cd32 | Positive text, active navigation and success actions. |
| `--ct-color-success-hover` | #55dd55 | Success action hover. |
| `--ct-color-success-soft` | #19371f | Selected navigation and success badge backgrounds. |
| `--ct-color-text` | #edf0f2 | Primary text. |
| `--ct-color-muted` | #aeb7c0 | Secondary text and placeholders. |
| `--ct-color-warning` | #edc671 | Warning text and indicators. |
| `--ct-color-warning-soft` | #3b3020 | Warning badge background. |
| `--ct-color-danger` | #f3a2aa | Error text and indicators. |
| `--ct-color-danger-soft` | #40262e | Error badge background. |
| `--ct-color-border` | #353d44 | Panel borders and dividers. |
| `--ct-color-field-border` | #657580 | Visible boundaries around editable fields. |
| `--ct-color-backdrop` | rgba(5, 11, 18, .79) | Modal backdrop. |
| `--ct-code-keyword` | #81b6fa | Code keywords and HTML tags. |
| `--ct-code-string` | #b1ce91 | Code strings and template literals. |
| `--ct-code-number` | #e7b66b | Numbers, literal values and HTML entities. |
| `--ct-code-property` | #70cbd2 | Object properties, HTML attributes and CSS properties. |
| `--ct-code-function` | #e4d29c | JavaScript function calls. |
| `--ct-code-comment` | #94a3af | Code comments. |
| `--ct-radius-panel` | .625rem | Panels, cards and windows. |
| `--ct-radius-control` | .375rem | Buttons, fields, code, alerts, tooltips and toast. |
| `--ct-radius-badge` | 999px | Pill badges. |
| `--ct-font-family` | system-ui, sans-serif | Interface text; no remote font dependency. |
| `--ct-font-mono` | Consolas, "Courier New", monospace | Code and technical text. |
| `--ct-focus-ring` | none | Optional focus shadow; the accent outline stays visible. |
| `--ct-control-height` | 2.125rem | Minimum height for native buttons and text fields. |
| `--ct-control-padding` | .3125rem .625rem | Padding for native buttons and text fields. |
| `--ct-control-font-size` | .875rem | Text size for native buttons and fields. |
| `--ct-button-large-font-size` | 1rem | Text size for large buttons and button-style links. |
| `--ct-button-large-padding` | .65rem 1.25rem | Padding for large buttons and button-style links. |
| `--ct-button-large-height` | 2.75rem | Minimum height for large buttons and button-style links. |
| `--ct-panel-padding` | .875rem | Padding for panels and cards. |
| `--ct-chart-1` | light-dark(#126a70, #46c8cc) | First chart series: light/dark scheme. |
| `--ct-chart-2` | light-dark(#245993, #8ebfff) | Second chart series. |
| `--ct-chart-3` | light-dark(#795410, #ebbc74) | Third chart series. |
| `--ct-chart-4` | light-dark(#734187, #c8a4fa) | Fourth chart series. |
| `--ct-chart-5` | light-dark(#3b641d, #b5d986) | Fifth chart series. |
| `--ct-chart-6` | light-dark(#a8273a, #f3a2aa) | Sixth chart series. |
| `--ct-chart-7` | light-dark(#67551d, #e4d29c) | Seventh chart series. |
| `--ct-chart-8` | light-dark(#14616a, #70cbd2) | Eighth chart series. |
| `--ct-layout-gap` | 1rem | Default gap in SplitLayout. |
| `--ct-browse-row-height` | 2.125rem | Height of every BrowseLayout row; at least 2.75rem with a coarse pointer. |
| `--ct-split-layout-sticky-top` | 0px | Offset for a sticky SplitLayout side column. |
| `--ct-tabs-gap` | 1rem | Gap between Tabs panels in columns mode. |
| `--ct-tabs-padding` | .375rem .625rem | Padding inside tab buttons. |

## Change An Accent

Place this in the project's own stylesheet. Update the hover and on-accent text
together so the button remains readable in both states.

```css
:root {
  --ct-color-accent: #e7b66b;
  --ct-color-accent-hover: #f2cc92;
  --ct-color-on-accent: #021019;
}
```

This changes actions and accent edges. It does not change success, warning, or error
meaning. To change positive states too, set success, success-hover, and success-soft.

## Change Corners

```css
/* Square treatment for this project. */
:root {
  --ct-radius-panel: 0;
  --ct-radius-control: 0;
  --ct-radius-badge: 0;
}
```

## Theme One Section

Custom properties inherit. A scoped override affects only that section, including
controls rendered within it. It does not change the wiki navigation or another page.

```css
.settings-section {
  --ct-color-accent: #e7b66b;
  --ct-color-accent-hover: #f2cc92;
}
```

```js
const Settings = () => CT.Html`
  <section class="settings-section">
    ${Card({ Title: "Settings", Content: CT.Html`<button>Save settings</button>` })}
  </section>
`;
```

## Use A Light Palette

Change the complete surface and status set, not just the page background. Bright
dark-theme accents need darker counterparts for text on pale surfaces.

```css
:root {
  color-scheme: light;
  --ct-color-background: #e6ebeb;
  --ct-color-surface: #f8fafa;
  --ct-color-surface-raised: #dce5e6;
  --ct-color-text: #162b34;
  --ct-color-muted: #4e626c;
  --ct-color-accent: #126a70;
  --ct-color-accent-hover: #0d555a;
  --ct-color-on-accent: #ffffff;
  --ct-color-success: #197532;
  --ct-color-success-hover: #105d26;
  --ct-color-success-soft: #d6e9db;
  --ct-color-warning: #795410;
  --ct-color-warning-soft: #f2e5c7;
  --ct-color-danger: #a8273a;
  --ct-color-danger-soft: #f6dce1;
  --ct-color-border: #a4b5bc;
  --ct-color-field-border: #697e89;
  --ct-color-backdrop: rgba(5, 11, 18, .65);
  --ct-code-keyword: #245993;
  --ct-code-string: #3b641d;
  --ct-code-number: #7a4b12;
  --ct-code-property: #14616a;
  --ct-code-function: #67551d;
  --ct-code-comment: #4e626c;
}
```

This is an optional project override, not an automatically switched framework theme.
Check normal, hover, focus, disabled, and status states after changing colors.

## Override A Component

Use normal selectors without `!important` or a competing layer. For example:

```css
/* Only this project's cards lose the header accent edge. */
.project-card .ct-card-header {
  border-left: 0;
}

/* Give a project popup more space without changing every dialog. */
.ct-popup-window {
  width: min(calc(100% - 2rem), 32rem);
}
```

Do not clip a navigation container to round its corners: its tooltip must be able
to extend over nearby content. Defaults preserve that overflow.

## Style Code Examples

`CodeBlock` uses a graphite code surface, a raised toolbar, 14px monospace text, and
1.65 line spacing. Long lines scroll locally unless Wrap is enabled. Syntax colours
are independent of success/warning colours so highlighting does not imply a status.

C# uses these same six syntax properties and token classes. No language-specific
stylesheet is needed; existing dark, light, and scoped overrides apply to C# too.
The default dialog constrains its content to the viewport, including on mobile;
unwrapped code scrolls inside the block instead of widening the dialog.

```css
/* Scope these changes to examples in one part of the project. */
.project-examples {
  --ct-code-keyword: #9fc7fa;
  --ct-code-string: #c3daa9;
}

.project-examples .ct-code-viewport {
  font-size: 1rem;
  line-height: 1.8;
  max-height: 32rem;
}
```

The root is `ct-code-block`; the main parts are `ct-code-toolbar`, `ct-code-caption`,
`ct-code-actions`, `ct-code-viewport`, `ct-code-source`, `ct-code-line`,
`ct-code-number`, `ct-code-text`, and `ct-code-feedback`. Highlight spans use
`ct-code-token-keyword`, `ct-code-token-string`, `ct-code-token-number`,
`ct-code-token-property`, `ct-code-token-function`, and `ct-code-token-comment`.
Prefer the six properties above to overriding individual token classes. When using
a light palette, change all six along with the code background and text.

## Style Image Galleries

`ImageCarousel` uses the same neutral frame, graphite image surface, and green selected
state as other controls. It starts with a 16:9 image area and `Fit: "contain"` so
images are not cropped. Use `Fit: "cover"` when a project deliberately wants cropping.

```css
.project-gallery .ct-image-carousel-viewport {
  aspect-ratio: 4 / 3;
}

.project-gallery .ct-image-carousel-caption {
  font-size: .875rem;
  color: var(--ct-color-muted);
}
```

Wrap the control in `.project-gallery` to scope these overrides. Its root is
`ct-image-carousel`; parts are `ct-image-carousel-header`, `ct-image-carousel-count`,
`ct-image-carousel-slide`, `ct-image-carousel-viewport`, `ct-image-carousel-image`,
`ct-image-carousel-caption`, `ct-image-carousel-empty`, `ct-image-carousel-controls`,
`ct-image-carousel-previous`, `ct-image-carousel-next`, `ct-image-carousel-indicators`,
and `ct-image-carousel-indicator`. The selected button has `aria-current="true"`.
Keep the visible focus ring and `touch-action: pan-y pinch-zoom` on the viewer so
keyboard navigation, vertical scrolling, and zoom continue to work.

## Style Video

The native video element uses `.ct-video`. It shrinks to fit its container and
uses the shared surface color and panel radius. Supply intrinsic dimensions
through [`Width` and `Height`](Components.md#video). Wrap the video in
`.project-demo` to set a smaller width limit.

```css
.project-demo .ct-video {
  max-width: min(100%, 40rem);
}
```

Video uses standard CSS properties for overrides and adds no custom properties.
Leave room for the native controls and preserve visible keyboard focus.

## Style Comboboxes And Pan Zoom Views

`Combobox` uses `.ct-combobox` for layout and `.ct-combobox-field` for one
bordered input and action surface. The text input has no separate border. The
field shows the focus border and visible keyboard focus outline. The trailing
clear and toggle buttons are compact, labeled targets; `.ct-combobox-chevron`
is the decorative down/up indicator inside the toggle. The inset
`.ct-combobox-popup` holds grouped results, with
`.ct-combobox-option.is-active` marking the current option. The popup stays
inside its control, including in a dialog. Keep the field focus treatment,
action labels and hit targets, popup overflow and stacking, and selected-state
contrast when overriding it.

`PanZoomView` uses `.ct-pan-zoom-view` as the full-size viewport and
`.ct-pan-zoom-controls` for the visible Zoom in, Zoom out, and Fit buttons.
Set `ControlsVariant: "secondary"` to apply `.ct-button-secondary` to each
button. The default is `"primary"`. Give the viewport's parent a height.
Keep the viewport's `touch-action: none` so pointer pan and pinch work, and
preserve its `:focus-visible` outline for keyboard users. Canvas drawing
colors are supplied by the caller.

```css
.project-filter .ct-combobox-popup {
  max-height: 16rem;
  background: var(--ct-color-surface-raised);
}

.project-filter .ct-combobox-field {
  border-color: var(--ct-color-field-border);
}

.project-map {
  height: 22rem;
}

.project-map .ct-pan-zoom-view {
  border-color: var(--ct-color-border);
  background: var(--ct-color-surface);
}
```

Wrap each control in `.project-filter` or `.project-map` to scope the override. These selectors change appearance and dimensions without changing focus or gesture behavior. See [Combobox](Components.md#combobox) and [PanZoomView](Components.md#panzoomview) for setup.

## Style Charts

The eight chart colors use CSS `light-dark()` and the inherited `color-scheme`.
Split remains dark by default. A project light palette sets `color-scheme: light`
along with its light surface/text tokens; chart colors then use their light values.
The supplied pairs exceed 3:1 against Split's dark surface and the guide's example
light surface. Recheck contrast against any custom background. Labels, dash
patterns, keyboard values, and the full data table remain necessary non-color cues.
`Series[].Color` sets a series color; bar-only `Series[].Colors` can set a color
for each category. A `null` entry uses the series color. The selected bar color
also appears in its tooltip swatch. The right axis uses the same theme tokens as
the left axis, while `Y2.Format` controls its displayed values.
Use `Series[].PointShape` (`circle`, `square`, or `diamond`) and `PointRadius`
for marker geometry. The plot, legend and tooltip share those shapes. Geometry
is written as SVG attributes; a project does not need CSS radius rules. The
`ct-chart-point` class identifies point markers for focused visual overrides.

```css
.project-report {
  --ct-chart-1: light-dark(#126a70, #46c8cc);
}

.project-report .ct-chart-table {
  max-height: 22rem;
}
```

Keep `.ct-chart-plot` focusable, its focus outline visible, and touch page scrolling
available. Grid, both axes and the structured tooltip use existing border, muted, raised-surface
and text tokens. The solid `.ct-chart-cursor` uses `--ct-color-accent` and
tracks application state independently of the crosshair. Keep `.ct-chart`
positioned so the visually hidden `.ct-chart-status` stays within the chart
when it announces keyboard inspection.

## Style Tabs, SplitLayout, MenuBar, And Popover

Tabs use `--ct-tabs-gap` between panels in columns mode, including between
rows. When `Columns` is set, equal tracks wrap and `Span: "full"` fills a row;
without it, panels use weighted tracks, with `"full"` still taking a row.
`ShowHeadings: false`
removes the column captions while retaining named regions, without requiring
a CSS override. `--ct-tabs-padding` controls padding within tab buttons. The
selected tab has a teal underline.
SplitLayout uses `--ct-layout-gap` between columns and
`--ct-split-layout-sticky-top` to offset a sticky side. Set these on a wrapper
when one workspace needs different spacing:

```css
.project-workspace {
  --ct-tabs-gap: 1.25rem;
  --ct-layout-gap: 1.25rem;
}
```

Keep the tab list horizontally scrollable, selected and keyboard focus states
visible, and the sticky side independently scrollable when it overflows.
Popover uses the existing surface, border, text, and focus colors; set its
maximum width through the `Width` option. Its panel opens in the top layer so
scrolling cards do not clip it.
PopoverFor shares the `.ct-popover-panel` styling and opens one panel for
matching HTML or SVG triggers. Set its width through `Width` and control opening
behavior with the [`Delay` and `Touch` options](Components.md#popoverfor).
Keep keyboard focus visible on the trigger, including focusable SVG markers.
TabLinks uses `.ct-tab-links` and the tab-strip styles. Keep horizontal
scrolling available and preserve a visible distinction for the current
link and keyboard focus.
MenuBar uses the existing raised surface, border, accent and panel-radius
tokens. Its menu panels open in the top layer. Menu links have the same
appearance as commands, and `.ct-menu-item-current` adds an accent edge and
bold text to the current page. Preserve these cues, focus outlines, and the
coarse-pointer target size.

## Style Search, Tables, And Timelines

SearchPanel uses `.ct-search-field` for the input and `.ct-search-results`
for the scrollable list. Each `.ct-search-group` has a labelled heading and
`.ct-search-item` links. Keep the active row distinct and matched text bold.
`.ct-search-dialog` uses a native modal backdrop and keeps the field above
the scrolling results on narrow screens. Both controls use the existing
surface, accent, and field tokens.

Use the DataTable column options to set alignment, width, and folding
priority. `.ct-data-table-sort` styles sortable headings, and
`.ct-data-table-detail` contains the expanded values from folded columns.
Keep the heading focus indicator and horizontal scrolling available.
Browser scrolling mode measures row height, so give its base rows consistent
dimensions. Keep all columns readable in static markup before folding runs.
Set a column's `MinWidth` to let long text wrap while retaining a readable
minimum in a folding table. Keep the current row's `aria-current` treatment
distinct from activation hover and checkbox selection.

Timeline uses `.ct-timeline-play`, `.ct-timeline-bar`, `.ct-timeline-marks`,
`.ct-timeline-time`, and `.ct-timeline-speed` within `.ct-timeline`. Default
marks use `--ct-color-muted`. A `"danger"` mark is taller and uses
`--ct-color-danger`. Keep the slider flexible in width and preserve visible
focus on the playback controls.

## Style Reorderable Lists

Use `.ct-reorderable-list` to scope list styles, `.ct-reorderable-row` for a
row, `.ct-reorderable-handle` for its move button, and `.ct-reorderable-content`
for the row's content. Use `[data-moving]` for the row being moved and
`[data-placement="before"]` or `[data-placement="after"]` for the drop marker.
Keep the handle's focus indicator and 44px touch target when overriding styles.

## Style Steps

The ordered list uses `.ct-steps` with `data-look="list"` or
`data-look="cards"`. Target `.ct-steps-item` for each step, `.ct-steps-number`
for its visual number, and `.ct-steps-content` for its instructions. The
number uses `--ct-color-accent` and `--ct-color-on-accent`. Cards use
`--ct-color-surface` and `--ct-color-border`. When overriding card layout,
preserve wrapping and the single column on narrow screens. See
[Steps](Components.md#steps).

## Component Reference

`Meter` uses `.ct-meter` and `.ct-meter-fill`. Its thin track takes a faint tint
of `Tone` (or `--ct-color-accent`); warning state uses `--ct-color-warning`.
Keep the nearby numeric text visible so color and fill are not the only value cues.
`Stepper` uses `.ct-stepper` for its joined field and buttons, with disabled end
buttons and a visible field focus state. Both Stepper and Dropdown accept
`HideLabel: true` when surrounding text already identifies the field.
Use it to keep the field's accessible label, and let the Stepper field
stretch between its buttons.
`BrowseLayout` uses
`.ct-browse-layout` around `.ct-browse-search`, `.ct-browse-filters`,
`.ct-browse-list`, `.ct-browse-bar` and `.ct-browse-content`; its rows are
`.ct-browse-item`, and groups also `.ct-browse-group`. Change the row height only
through `--ct-browse-row-height`, because a long list is measured in rows. Keep the
accent edge and bold text of the open item, so color isn't its only sign.
`SettingRows` uses `.ct-setting-rows` around `.ct-setting-row` and
`.ct-setting-control`. A matching row and field label sets `data-shared-label` on
the control wrapper. The default styles visually hide the repeated label on a
direct Stepper, Dropdown or Combobox. Keep the field's native label accessible.

SegmentedControl and ToggleGroup share `.ct-choice-option`,
`.ct-choice-label`, and `.ct-choice-count`. Preserve focus, disabled and
selected or pressed states when overriding the options. Use a
`data-value` selector for a specific option with a primitive value. For
example, `.ct-segmented-control [data-value="compact"]` targets the option
whose `Value` is `"compact"`. Keep selection tied to
`aria-checked` or `aria-pressed` so the visual state follows the control.

For card media, set the shape on your element inside `.ct-card-media`,
for example with `aspect-ratio` and `object-fit`. The media wrapper clips
its top corners. Leave the card content free to grow for aligned footers
when cards are stretched to the same height.

Choose a [Dialog size](Components.md#dialog) with `Size` or set `Width` for one
instance. To change the appearance of a preset across your project, target
`data-size` on the backdrop. Leave scrolling on `.ct-dialog-content` so the
header, × button and actions remain in reach.

```css
.ct-dialog-backdrop[data-size="large"] > .ct-dialog {
  width: min(100%, 56rem);
}

.ct-dialog-header .ct-dialog-close:hover {
  color: var(--ct-color-accent);
}
```

Components add their own classes. Use these only when you need a focused override.

| Component | Class | Split treatment |
| --- | --- | --- |
| `ApplicationLayout` | `ct-application-layout` | Dark shell, raised header with accent edge; independent content scrolling on desktop. |
| `SideNavigation` | `ct-side-navigation` | Graphite rail with a left edge on the active item. Optional groups and a narrow native select. |
| `Tabs` | `ct-tabs` | Horizontal tab list with a teal selected underline when panels do not fit; columns can wrap when `Columns` is set. Column headings are optional. Preserve tab focus and horizontal scrolling. |
| `TabLinks` | `ct-tab-links` | Scrollable link strip with a visible current link. |
| `SplitLayout` | `ct-split-layout` | Two columns with an optional sticky, independently scrolling side; stacks at its own width threshold. |
| `Meter` | `ct-meter` | Thin labelled value track; warning state uses the warning token. |
| `Stepper` | `ct-stepper` | Joined numeric field with minus and plus buttons and disabled end states. |
| `Steps` | `ct-steps` | Numbered instructions in a compact list or responsive cards. |
| `Switch` | `ct-switch` | Track and thumb with a checked state and larger coarse-pointer target. |
| `SegmentedControl` | `ct-segmented-control` | Joined radio buttons by default, with a wrapping row or grid. |
| `ToggleGroup` | `ct-toggle-group` | Wrapping row of pressable buttons with optional counts. |
| `BrowseLayout` | `ct-browse-layout` | Searchable list beside its content; a wrapping row or a modal list on narrow containers. |
| `SettingRows` | `ct-setting-rows` | Rows of label, description and control that wrap when space runs out. |
| `MenuBar` | `ct-menubar` | Compact command bar with top-layer menus. Keep keyboard focus and touch targets visible. |
| `Popover` | `ct-popover` | Anchored top-layer card with focus and pointer access. Preserve its focus outline, card scrolling, and viewport fit. |
| `PopoverFor` | `ct-popover-panel` | Shared top-layer preview for matching triggers. |
| `Card` | `ct-card` | Neutral panel with optional edge-to-edge media, wrapping header actions, and a footer that stays at the bottom of a stretched card. |
| `Chart` | `ct-chart` | Responsive SVG plot, token colors, labelled legend, keyboard tooltip, and full table. |
| `CodeBlock` | `ct-code-block` | Dark source, raised toolbar, syntax colours, optional gutter, Copy and Wrap. |
| `ImageCarousel` | `ct-image-carousel` | Neutral frame, uncropped 16:9 image viewer, caption, and green selected image button. |
| `Video` | `ct-video` | Inline video with native playback controls by default. |
| `Accordion` | `ct-accordion` | Framed or plain triggers with a muted, single-line aside. |
| `DataTable` | `ct-data-table` | Sortable headings, optional folded details and wrapping text columns, with a distinct current row. |
| `ReorderableList` | `ct-reorderable-list` | Rows with move handles and a drop marker. |
| `Dropdown` | `ct-dropdown` | Label and native graphite field with visible border. |
| `Combobox` | `ct-combobox` | Search field and raised, bounded popup with green active option. |
| `SuggestingTextArea` | `ct-suggesting-text-area` | Native textarea with a bounded suggestion list and visible active option. |
| `SearchPanel` | `ct-search-panel` | Labelled field and scrollable groups of links with bold matches. |
| `SearchDialog` | `ct-search-dialog` | Modal search with scrollable results and a full-screen narrow layout. |
| `Timeline` | `ct-timeline` | One row of playback controls with a flexible seek slider and event marks. |
| `PanZoomView` | `ct-pan-zoom-view` | Transparent, focusable viewport with optional primary or secondary zoom controls. |
| `Badge` | `ct-badge` | Compact corners and tinted success, warning or danger background. |
| `Alert` | `ct-alert` | Raised surface with a status-colored left edge. |
| `Dialog` | `ct-dialog` | Native modal with a `.ct-dialog-header`, scrolling `.ct-dialog-content` and optional `.ct-dialog-actions`. |
| `PopupWindow` | `ct-popup-window` | Fixed neutral window with rounded corners and bounded height. |
| `Toast` | `ct-toast` | Raised notification with a status edge and optional action buttons. |
| `Tooltip` | `ct-tooltip` | Raised hover/focus label positioned above surrounding content. |
| `FallbackView` | `ct-fallback` | Neutral recovery panel with an accent or error edge. |

Accordion headings use `ct-accordion-heading` with inherited font size and no
extra margin. Use `Look: "plain"` for a disclosure within another surface.
Style `ct-accordion-trigger` while preserving the trigger's focus indicator
and its relationship with the panel. Disabled dropdowns use the same
reduced opacity as buttons.

Tooltip visibility is controlled by the component's `hidden` state, not a CSS
`:hover` rule. Do not override `[hidden]` or force tooltips to display; that would
undo click and Escape dismissal. Its `::before` area bridges the small pointer gap
between the trigger and hint. Keep that bridge when overriding positioning.
Hints have a viewport-bounded width and an inline margin adjustment at screen
edges; avoid overriding those margins if you want the default edge protection.

PopupWindow keeps its focus ring, bounded height, and scroll area. Alert's `Live`
option changes announcements, not its `Type` colors. Use semantic behavior options
in JavaScript and visual overrides in project CSS.

## Keep Styles In Sync

A new or changed control needs its default CSS, usage example, showcase, wiki entry,
and tests in the same change. JavaScript uses PascalCase; framework CSS classes and
properties use lower-case hyphenated names prefixed with `ct-` or `--ct-`.

The design lab in tests/browser/style-preview remains a separate exploration tool.
Only Split is shipped as the production default. Build CTFramework to regenerate
the module distribution and both bundles, then rebuild each consuming project.
