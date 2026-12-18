# CTFramework Guide

This is the practical entry point for CTFramework. The guides show the public API with both package imports and relative standalone-bundle imports. Package-name imports need module tooling; a plain browser module uses the relative bundle path described in [Getting Started](Getting-Started.md#use-the-standalone-bundle).

## Start Here

1. [Getting Started](Getting-Started.md) - install, mount an app, write the first component.
2. [HTML And DOM](Html-And-Dom.md) - `CT.Html`, events, attributes, and every `$()`-style selection method.
3. [Components](Components.md) - one section and example for each included UI component.
4. [Component Lifecycle](Component-Guide.md) - state, props, lifecycle methods, updates, and errors.
5. [Data And Services](Data-And-Services.md) - routes, stores, shortcuts, search indexing, HTTP, forms, GUIDs, and validation.
6. [Styling](Styling.md) - CTFramework defaults and clean project overrides.
7. [API Reference](Api.md) - concise complete method index.

## Rules That Make CTFramework Predictable

- Use `const html = CT.Html;` once per module, then use `html\`...\`` for views.
- A template must have one root element. Detached SVG child roots such as `g` and `circle` can be passed to SVG component slots.
- Put `CT.On(...)` and `CT.Attr(...)` inside an element's start tag.
- Use native `class` in static HTML. For a dynamic class, `CT.Attr("className", value)` maps to the HTML `class` attribute.
- Use `SetState` for component state; do not manually redraw a mounted component.
- Import the built package through your module tooling, or the standalone bundle in a plain browser. Application code should not import internal framework `src` files. See [Getting Started](Getting-Started.md).
- Use PascalCase for classes, public methods, and named helpers. Keep option names as documented: component options use PascalCase, while `HttpClient` accepts `baseUrl` and `headers`. Browser-native properties retain their native form, such as `className`.

## Complete Import

```js
import CT, {
  Accordion, Alert, ApplicationLayout, Badge, BrowseLayout, Card, Chart, CodeBlock, Combobox, Component, CreateSearchIndex, DataTable, Dialog, Dropdown,
  FallbackView, GetFormValues, Guid, HttpClient, ImageCarousel, MaxLength, MenuBar, Meter, PanZoomView, Popover, PopupWindow,
  PopoverFor, ReorderableList, SegmentedControl, SuggestingTextArea, Switch, TabLinks, ToggleGroup,
  Required, Route, Router, SearchDialog, SearchPanel, SettingItems, SettingRows, Shortcuts, SideNavigation, SplitLayout, Stepper, Steps, Store, Tabs, Timeline, Toast, Tooltip, Video
} from "@coettools/ctframework";
```

Try the [online guide](https://framework.coettools.com/) for interactive examples, or run the showcase in `tests/browser/showcase/` from this repository. Examples remain separate from the production runtime.

For searchable single selection, see [Combobox](Components.md#combobox). For a bounded SVG or canvas viewport with primary or secondary controls, see [PanZoomView](Components.md#panzoomview). Their CSS hooks are in the [component reference](Styling.md#component-reference).

Use [Chart](Components.md#chart) for line, area, scatter, and grouped or stacked
bar data, with keyboard inspection and a full formatted data table. Share
a playback position between [Timeline](Components.md#timeline) and Chart
through the chart's `Cursor` and `OnPick` options.

Use [DataTable](Components.md#datatable) for records with optional sorting,
selection, continuous scrolling, or details that fold on narrow containers.
Scrolling and folding tables also support [static rendering](Components.md#scroll-and-fold-long-tables).
Use [ReorderableList](Components.md#reorderablelist) for rows with an order
people can change by dragging or using the keyboard.

Use [SearchPanel](Components.md#searchpanel) or [SearchDialog](Components.md#searchdialog)
to find pages, with [CreateSearchIndex](Data-And-Services.md#create-search-index)
for local ranking.

Use [Tabs](Components.md#tabs) to switch between panels when they cannot fit
side by side. Use [SplitLayout](Components.md#splitlayout) for a side column
that can stay visible while the main content scrolls.

Use [Popover](Components.md#popover) for structured details that open from a
focusable trigger on hover, focus, touch, or click. Use
[PopoverFor](Components.md#popoverfor) for a shared preview on matching HTML or
SVG elements, with a configurable hover delay and touch behavior.

Bind [`load` and `error`](Html-And-Dom.md#handle-image-loads-and-errors)
with `CT.On` to handle image results in your template, including cached images.
Use [ImageCarousel](Components.md#imagecarousel) for manually browsed image
galleries and [Video](Components.md#video) for inline clips with native controls
and optional in-view playback.

Use [MenuBar](Components.md#menubar) to group commands and navigation links.
Bind command keys with [Shortcuts](Data-And-Services.md#keyboard-shortcuts).

Use [Meter](Components.md#meter) for a labelled bounded value,
[Stepper](Components.md#stepper) for a bounded numeric editor, and
[BrowseLayout](Components.md#browselayout) to find one of many items and look at it.
With [SettingRows](Components.md#settingrows) it makes a settings window.

Use [Steps](Components.md#steps) for ordered instructions in a list or
responsive cards.
