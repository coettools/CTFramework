# CTFramework Components

CTFramework components are plain JavaScript functions. Call a component with one options object inside `CT.Html`; no JSX, build plugin, or separate component package is needed. Public option names use PascalCase.

Unless otherwise shown, examples are fragments for a component's `Render`
method. Import `CT` and the named controls used in the fragment from
`@coettools/ctframework` or the [standalone bundle](Getting-Started.md#use-the-standalone-bundle)
and put `const html = CT.Html;` in module scope.

```js
const html = CT.Html;

return html`
  <main class="ct-shell">
    ${Card({
      Title: "Operations",
      Content: html`<p>Component content remains plain HTML.</p>`
    })}
  </main>
`;
```

## Chart

`Chart` draws numeric or time-based line, area, and scatter series, and
category-based bars in SVG, without another runtime library. The plot follows
its container's width.
The full data table remains available even when drawing is thinned for width.
The following complete module needs `<div id="app"></div>` in the page.
For a plain browser import, replace the package path with your built vendor URL.

```js
import CT, { Chart, Component } from "@coettools/ctframework";

const timeAxis = { Label: "Time", Format: (value) => `${value}s` };
const jobsAxis = { Label: "Jobs", Min: 0, Format: (value) => `${value} jobs` };
const series = [
  { Id: "a", Label: "Queue A", Points: [{ X: 0, Y: 2 }, { X: 1, Y: 5 }, { X: 2, Y: 3 }] },
  { Id: "b", Label: "Queue B", Points: [{ X: 0, Y: 1 }, { X: 1, Y: 4 }, { X: 2, Y: 6 }], Dashed: true }
];
const markers = [{ X: 1, Label: "Worker added" }];

class App extends Component {
  constructor(props) {
    super(props);
    this.state = { Hidden: [], Time: 0 };
  }

  ToggleSeries(id, visible) {
    this.SetState((state) => ({
      Hidden: visible ? state.Hidden.filter((value) => value !== id) : [...state.Hidden, id]
    }));
  }

  Render() {
    return Chart({
      Title: "Completed jobs",
      Height: 260,
      X: timeAxis,
      Y: jobsAxis,
      Series: series,
      Markers: markers,
      Cursor: this.state.Time,
      OnPick: (time) => this.SetState({ Time: time }),
      Hidden: this.state.Hidden,
      OnToggleSeries: (id, visible) => this.ToggleSeries(id, visible)
    });
  }
}

CT.Start({ App, Target: "#app" });
```

Bar values correspond to `Categories` in order. Negative values are supported;
positive and negative stacks accumulate separately. Use `Stacked: false` to
compare grouped bars, or `Stacked: true` to show their combined contributions.
This fragment belongs inside a component's `Render` method:

```js
return Chart({
  Title: "Jobs by queue",
  Type: "bar",
  Stacked: true,
  Categories: ["Morning", "Afternoon"],
  Y: { Label: "Jobs", Format: (value) => `${value} jobs` },
  Series: [
    { Id: "a", Label: "Queue A", Values: [12, 17] },
    { Id: "b", Label: "Queue B", Values: [8, 5] }
  ]
});
```

For `Type: "area"` or `Type: "scatter"`, use the line-series `Points` shape.
On a continuous chart, `Series[].Type` can mix `"line"`, `"area"`, and
`"scatter"` series. Set `PointRadius` to size scatter points and dots at
isolated line or area values. `PointShape` selects `"circle"`, `"square"`, or
`"diamond"` for each series; legend and tooltip swatches show the same shape.
Stacked continuous charts require every series to
be an area with aligned x coordinates. This avoids implying values
where a series supplied no measurement. `Y: null` marks missing data; gaps are
not interpolated or silently treated as zero. Formatters receive numeric values
for continuous axes and category labels for bar X values;
use numeric timestamps or `Date` values for time coordinates and an appropriate
`X.Format`. No date-string parsing or time-zone assumption is added.

Assign `Axis: "right"` to a series when it uses a different unit, and supply
`Y2` for that axis. `Y` and `Y2` have independent domains, tick values, labels,
and formatters. Each axis formatter also applies to its series in the tooltip,
table, and summary. Area stacks accumulate separately on each axis. Bars using
both axes must be grouped; a stacked bar chart cannot mix axes. For bars,
`Series[].Colors` assigns colors in category order; use `null` to keep the
series color for a category. The tooltip swatch uses the selected bar color.
Its heading identifies the selected x value or category, with a labelled value
row for each visible series. Keyboard inspection retains polite text announcements.
The table identifies right-axis series with `Y2.Label`, or with "right axis"
when that label is absent.

This fragment belongs inside a component's `Render` method and mixes three
continuous drawing styles with values on both axes:

```js
return Chart({
  Title: "Jobs and completion rate",
  Type: "line",
  X: { Label: "Hour" },
  Y: { Label: "Jobs", Min: 0, Format: (value) => `${value} jobs` },
  Y2: { Label: "Completion", Min: 0, Max: 100, Format: (value) => `${value}%` },
  Series: [
    { Id: "planned", Label: "Planned", Type: "area", Points: [{ X: 0, Y: 4 }, { X: 1, Y: 6 }] },
    { Id: "done", Label: "Done", Type: "line", Points: [{ X: 0, Y: 3 }, { X: 1, Y: null }], PointRadius: 4, PointShape: "square" },
    { Id: "rate", Label: "Completion rate", Type: "scatter", Axis: "right", Points: [{ X: 0, Y: 75 }, { X: 1, Y: 83 }], PointRadius: 5, PointShape: "diamond" }
  ]
});
```

For a single-series bar chart with category colors, pass one color or `null`
per category:

```js
return Chart({
  Title: "Jobs by shift",
  Type: "bar",
  Categories: ["Morning", "Afternoon", "Evening"],
  Series: [{
    Id: "jobs",
    Label: "Completed jobs",
    Values: [12, 17, 9],
    Colors: ["var(--ct-chart-1)", null, "var(--ct-chart-3)"]
  }]
});
```

| Option | Default | Purpose |
| --- | --- | --- |
| `Title` | Required | Accessible name and visible heading. |
| `ShowTitle` | `true` | Hide only the visible heading; retain the accessible name. |
| `Type` | `"line"` | `"line"`, `"area"`, `"bar"`, or `"scatter"`. |
| `Height` | `240` | Plot height in CSS pixels. Width follows its container. |
| `X`, `Y` | Auto | Axis object with `Label`, `Min`, `Max`, `Format`, and `Ticks`. Explicit `Min: 0` is honored. |
| `Y2` | None | Optional right axis with `Label`, `Min`, `Max`, `Format`, and `Ticks`; required by a right-axis series. |
| `Y2.Label` | `""` | Right-axis label; also identifies right-axis series in the table. |
| `Y2.Min`, `Y2.Max` | Auto | Optional numeric bounds for the right axis; `Min: 0` is honored. |
| `X.Format`, `Y.Format`, `Y2.Format` | Numeric/category text; ISO for Date X | `(value) => text`, used by ticks, tooltip, table, and summary where applicable. Date coordinates normalize to numeric timestamps before custom formatting. |
| `X.Ticks`, `Y.Ticks`, `Y2.Ticks` | About 5 | Optional explicit tick-value arrays; narrow widths reduce label density. |
| `Series` | `[]` | Unique `Id`, `Label`, optional `Color`, and either `Points` or `Values`. |
| `Series[].Type` | Chart `Type` | `"line"`, `"area"`, or `"scatter"` on continuous charts; bar charts remain bar-only. |
| `Series[].Axis` | `"left"` | `"left"` or `"right"`; right requires `Y2`. |
| `Series[].PointRadius` | `2.5` | Positive finite marker half-size in plot pixels: circle radius, or half the square/diamond width and height. |
| `Series[].PointShape` | `"circle"` | `"circle"`, `"square"`, or `"diamond"` for scatter and isolated line/area points; matches legend and tooltip swatches. |
| `Series[].Points` | Required for line/area/scatter | `{ X, Y }` coordinates. X is finite numeric/Date; Y finite numeric or null. |
| `Series[].Values` | Required for bars | Values aligned to Categories, including null for missing values. |
| `Series[].Dashed` | `false` | Additional line-style cue; series also have labelled legend entries. |
| `Series[].Color` | Chart token | Optional project CSS color. Verify contrast after overriding it. |
| `Series[].Colors` | Series color | Optional bar-only array with exactly one CSS color string or `null` per category. `null` uses the series color. |
| `Categories` | `[]` | Ordered category labels for bars. |
| `Stacked` | `false` | Stack bars/areas instead of independent areas or grouped bars. |
| `Markers` | `[]` | Line/area `{ X, Label }` vertical reference lines with text labels. |
| `Cursor` | None | App-controlled x position, as a finite number or `Date` on a continuous axis or a zero-based category index for bars. `null` or a value outside the x range hides the cursor. |
| `OnPick(x)` | None | Click, tap, or press Enter on the keyboard crosshair to request a new position. |
| `Legend` | Multiple series | Show labelled series entries; these become toggles when OnToggleSeries is supplied. |
| `Hidden` | `[]` | Parent-controlled series IDs to omit from the plot and visible-data table. |
| `OnToggleSeries` | None | `(id, visible)` requests a parent update to Hidden; does not mutate parent state. |
| `EmptyText` | `"No data"` | Message when no visible measurements remain. Legend controls remain available. |
| `Key` | None | Managed component identity in a changing sibling list. |

Hover or touch the plot to inspect the nearest supplied x/category. Focus it and
use Left/Right for the same values with polite announcements. Missing values show
a dash rather than interpolation. Select **Show as table** for the formatted
full dataset; **Hide table** closes it. Resize keeps table and keyboard state.
Hidden series can be restored through their legend buttons. There is no entry
animation, data streaming, logarithmic scale, pan, or zoom API in this control.

The solid cursor tracks application state independently of the inspection
crosshair. Reuse the same axis, series, and marker objects while updating
`Cursor` so the line can move without redrawing the series. Pointer picks return
the numeric x coordinate under the pointer on continuous
charts or the category index on bar charts. Keyboard picks use the inspected
position. Cursor updates are silent. Share that position with a
[Timeline](#timeline) to let either control seek in a replay.

Use the [chart tokens and styling](Styling.md#style-charts) for project overrides.

## Tabs

Use `Tabs` to show panels in columns when they fit and one selected panel when
they do not. `Layout: "auto"` measures the control's own width. Set `Columns`
when panels should wrap into rows. This fragment belongs inside a component's
`Render` method with `const html = CT.Html` and `Tabs` and `Card` imported from
the package:

```js
return Tabs({
  Label: "Workspace sections",
  Layout: "auto",
  Columns: 2,
  MinPanelWidth: "20rem",
  ShowHeadings: false,
  Items: [
    { Id: "overview", Title: "Overview", Content: Card({ Title: "Overview", HeadingLevel: 3, Content: html`<p>Current work.</p>` }) },
    { Id: "activity", Title: "Activity", Badge: 0, Content: Card({ Title: "Activity", HeadingLevel: 3, Content: html`<p>No recent updates.</p>` }) },
    { Id: "details", Title: "Details", Span: "full", Content: Card({ Title: "Details", HeadingLevel: 3, Content: html`<p>Project details.</p>` }) }
  ]
});
```

`Items` need unique string or finite-number `Id` values, nonempty `Title`
values, and content. `Badge` adds a short count or label, including `0`.
`Disabled` prevents tab selection. `Layout` can be `"auto"` (default),
`"tabs"`, or `"columns"`.

`Columns` is an optional positive safe integer. With it, columns mode uses that
many equal tracks (`repeat(N, minmax(0, 1fr))`); panels fill rows in `Items`
order. Numeric `Span` values are positive safe integers and occupy that many
tracks, clamped to `Columns`. `Span: "full"` fills a row. Without `Columns`,
each panel gets a weighted track; a numeric `Span` sets its track weight.
`"full"` counts as one weight while occupying all tracks and creating a row.
`MinPanelWidth` defaults to `"22rem"`. In `"auto"` mode with `Columns`,
the threshold is `Columns × MinPanelWidth + (Columns − 1) × gap`. Without
`Columns`, it remains based on the sum of panel weights and gaps.

`ShowHeadings` defaults to `true`. In columns mode, it displays each panel's
title above its content at `HeadingLevel` (default `2`, valid `1`–`6`). Set it
to `false` when content, such as `Card`, supplies its own heading; `HeadingLevel`
is then ignored. Each column panel remains a named region using its title and
badge, while tabs mode continues to name panels from their tab buttons.

Selection is internal when `Value` is omitted. To control it, pass `Value`
and update parent state in `OnChange(id)`. `OnChange` runs on user selection;
`OnLayoutChange(mode)` reports an automatic switch between `"tabs"` and
`"columns"`. Panels stay mounted while hidden and across layout switches, so
stateful `CT.View` children keep their state. The control keeps selection across
parent renders when its `Key` is stable. In tabs mode, Left/Right and Home/End
select enabled tabs; Tab moves into the panel. In columns mode, every panel is
visible in `Items` reading order, with headings when `ShowHeadings` is true.

## TabLinks

Use `TabLinks` for a row of links to related pages. Pass the current item's
`Id` as `Value`. The navigation landmark uses `Label` as its accessible
name. The current link gets `aria-current="page"`. Set `IsWithin: true` if
the current URL is a descendant of that link's page, so it gets
`aria-current="true"`. The row scrolls horizontally when the links do not
fit and brings the current link into view.

```js
return TabLinks({
  Label: "Account pages",
  Value: "history",
  Items: [
    { Id: "overview", Title: "Overview", Href: "/account" },
    { Id: "history", Title: "History", Href: "/account/history" },
    { Id: "settings", Title: "Settings", Href: "/account/settings" },
  ],
});
```

Links work without a handler. If your router needs a hook, supply
`OnNavigate(event, item)` for plain link activation and call
`event.preventDefault()` when the router handles the destination.
Modified clicks and middle clicks retain native link behavior.
Use [Tabs](#tabs) when selecting content panels at the same address.

## SplitLayout

`SplitLayout` gives a page a bounded side column and a flexible main column.
Its own width determines when the columns stack. This fragment belongs inside
the `Content` of `ApplicationLayout` or another scrolling container, with
`SplitLayout` imported and `const html = CT.Html` in scope:

```js
${SplitLayout({
  Side: html`<section><h2>Summary</h2><p>Current totals</p></section>`,
  Main: html`<section><h2>Details</h2><p>Work through the records.</p></section>`,
  Label: { Side: "Summary", Main: "Details" },
  SidePosition: "start",
  SideWidth: { Min: "18rem", Max: "24rem" },
  Sticky: true,
  StackBelow: "64rem",
  StackOrder: "side-first"
})}
```

`Side` and `Main` accept HTML or `CT.View` children. `SidePosition` defaults
to `"start"`; `StackOrder` defaults to `"side-first"`. `SideWidth` defaults
to `18rem` minimum and `24rem` maximum. `StackBelow` defaults to `"64rem"`.
`Gap` accepts a nonnegative literal CSS length such as `1rem` or `0`;
`var()` and `calc()` are not accepted as options. When omitted, the framework
layout gap token applies. `Sticky` defaults to `false`; set it to `true` to keep the
side column in view within the nearest scrolling container. A tall sticky side
column scrolls independently and becomes keyboard focusable when it overflows.
Stacking turns sticky behavior off. `Label.Side` names the side region and
`Label.Main` names the main region. The main column can host container queries.

Nested `SplitLayout` controls can keep both side columns sticky while their
shared scrolling region moves. Wide content that needs horizontal scrolling
should provide its own scroll container inside `Main`. `OnStackChange(stacked)`
receives a boolean after the first width measurement and whenever this layout
crosses `StackBelow`. It does not run again for a render with the same stacked
state. Use it to change what belongs in a side column when space runs out:

```js
${SplitLayout({
  Key: "workspace",
  Side: html`<aside>Preview</aside>`,
  Main: html`<section>Workspace</section>`,
  SidePosition: "end",
  Sticky: true,
  StackBelow: "60rem",
  OnStackChange: (stacked) => this.SetState({ PreviewAsTab: stacked })
})}
```

If that state moves a `CT.View` child between `Main` and `Side`, the child
remounts. The existing `data-stacked` attribute remains available for styling.

## MenuBar

`MenuBar` groups application commands and navigation links in a keyboard reachable bar. The
`Shortcut` on an item is display only; pass the same key string to
`Shortcuts.Register` for the action. MenuBar formats the string for display.
This fragment belongs in a
component's `Render` method with `MenuBar` imported and `html = CT.Html` in scope:

```js
${MenuBar({
  Label: "Workspace commands",
  Start: html`<strong>Workspace</strong>`,
  Menus: [
    { Id: "file", Label: "File", Items: [
      { Id: "new", Label: "New document", Shortcut: "Mod+Alt+N",
        OnSelect: () => console.log("New document") },
      { Id: "recent", Label: "Open recent", Items: [] },
      { Type: "separator" },
      { Type: "label", Label: "Workspace" },
      { Id: "overview", Label: "Overview", Href: "/overview", Current: true },
      { Id: "archive", Label: "Archive", Disabled: true,
        OnSelect: () => console.log("Archive document") }
    ] }
  ],
  End: html`<span>Ready</span>`
})}
```

`Label` names the bar. `Menus` contains `{ Id, Label, Items, Disabled? }`
records. An action item accepts `Id`, `Label`, `OnSelect`, optional `Shortcut`,
`Disabled`, `Checked`, and `Description`. An item with `Items` opens a submenu
and has no `OnSelect`; separators use `{ Type: "separator" }` and headings use
`{ Type: "label", Label }`. `Key` is an optional stable component identity and
`Id` optionally identifies the bar. `Start` and `End` place content before and
after the menus. `Checked` uses checkbox menu semantics.

Set `Href` on an item inside a menu to render a link. Use a path or an
`http:`, `https:`, or `mailto:` URL. `Current: true` marks a link to the
current page. Links also accept `Description`, `Shortcut`, and `Disabled`.
Use `Items` for a submenu and `Checked` for a toggle command. Link records
require an `Id` and `Label`, and are incompatible with `Items`, `Checked`, or
`Type`. Place individual
links directly in the bar through `Start` or `End`.

With only `Href`, normal activation follows the link. With both `Href` and
`OnSelect`, normal activation calls `OnSelect`, so a router can take over
navigation. Ctrl, Cmd, or Shift activation and middle click close the menu
and retain browser link behavior. Space activates the item, and right click opens the browser's
link menu. Disabled links stay reachable with the arrow keys.

Click or tap a menu to open it. Arrow keys navigate top-level menus and menu
items; Home, End, initial letters, Enter, Space, and Escape work within menus.
Bare F10 focuses the first top-level item from elsewhere in the application;
the bar handles this itself. Submenus open on hover, click, or ArrowRight and
flip to fit the viewport. Disabled items remain discoverable by keyboard.
Selecting an enabled action closes the menus, restores focus, then calls
`OnSelect`. An empty submenu shows a disabled “Nothing here yet” item.

## ApplicationLayout

`ApplicationLayout` is the default application shell: a fixed `Header`, optional `SideNavigation`, independently scrolling `Content`, and optional `Footer`. It fills the desktop viewport and returns to normal page scrolling on smaller screens. Pass raw HTML or CTFramework components to each region.

```js
${ApplicationLayout({
  Header: html`<div><strong>Operations</strong></div>`,
  SideNavigation: SideNavigation({
    Title: "Workspace",
    ActiveId: activeArea,
    Items: navigationItems,
    OnNavigate: (item) => this.SetState({ activeArea: item.Id })
  }),
  Content: html`<section><h1>Overview</h1><p>Only this region scrolls on desktop.</p></section>`,
  Footer: html`<small>coettools</small>`
})}
```

When `SideNavigation` is used, its collapse control reduces the layout to a compact rail automatically. Do not add fixed positioning or overflow rules in application CSS unless the project intentionally needs a different layout behavior.

## DataTable

`DataTable` provides client-side search and paging, with optional sorting,
selection, and scrolling rows. The first example goes in a component's
`Render` method with `DataTable` and `Badge` imported and `services` set to
records with unique `Id`, `Name`, and `Status` values.

```js
${DataTable({
  Data: services,
  RowKey: "Id",
  PageSize: 10,
  Columns: [
    { Key: "Name", Title: "Service" },
    {
      Key: "Status",
      Title: "Status",
      Render: (_, value) => Badge({
        Text: value,
        Type: value === "Ready" ? "success" : "warning"
      })
    }
  ]
})}
```

| Option | Default | Purpose |
| --- | --- | --- |
| `Label` | None | Accessible table name. Required with `Rows: "scroll"`. |
| `Data` | `[]` | Rows supplied by the application. |
| `RowKey` | `"Id"` | Stable row property name or `(row) => key` function. |
| `Columns` | `[]` | Column objects with `Key`, `Title`, and the optional fields described below. |
| `Sortable` | `false` | Enables sorting for columns without their own `Sortable` value. |
| `Sort`, `DefaultSort`, `OnSortChange(sort)` | None | Controlled or initial sort as `{ Key, Direction }`. With no sort, rows follow `Data` order. |
| `Unsort` | `false` | Set to `true` to return to `Data` order on the third activation of a column's sort control. |
| `Rows` | `"pages"` | Choose `"scroll"` for one continuous list. |
| `PageSize` | `10` | Number of filtered rows per page. |
| `Page`, `DefaultPage`, `OnPageChange(page)` | `1` | Controlled or initial one-based page. |
| `Pager` | `"always"` | In pages mode, use `"auto"` to hide the pager when the filtered rows fit on one page. |
| `Query`, `DefaultQuery`, `OnQueryChange(text)` | `""` | Controlled or initial search text. |
| `ShowSearch` | `true` | Set to `false` to hide the search field. `Query` still filters rows. |
| `SearchPlaceholder` | `Search records` | Search field placeholder. |
| `EmptyText` | `No matching records.` | Message shown when no rows match. |
| `Selected`, `DefaultSelected`, `OnSelectedChange(keys)` | None | Supply any of these to show selection checkboxes keyed by `RowKey`. |
| `MaxSelected` | None | Selection limit. At the limit, unchecked rows are disabled and the table explains why. |
| `RowLabel(row)` | Row header value or row key | Names the row in its selection checkbox and details button labels. |
| `CurrentRow` | None | Key of the current row. Marks it with an accent and `aria-current="true"` when visible. |
| `OnRowActivate(row)` | None | Receives the row on click or Enter on a focused row. Nested buttons and links keep their own behavior. |
| `Narrow` | `"scroll"` | Use `"fold"` to put lower-priority columns into expandable row details. |

`Value(row)` replaces direct `row[Key]` lookup. `Render(row, value)` can return
text, an HTML template, or another CTFramework component.

Every row key must be a unique non-empty string or finite number, including zero.
Column keys must also be unique. Missing or duplicate keys produce a clear error
rather than assigning an editor's state to another record. Use `RowKey: "Name"`
only when names are unique and do not change; prefer a permanent record ID.

Reordering rows or columns preserves mounted cell components. Filtering and paging
unmount rows that leave the view. Keep edits in application state, keyed by record
ID, if they must survive leaving the page.

Search uses configured column values, including `Value(row)` output. Hidden row
fields are not searched. Set `Searchable: false` to exclude a column, or supply
`SearchText(row, value)` when a renderer shows a different label:

```js
DataTable({
  Data: records,
  RowKey: (row) => row.ServiceId,
  Columns: [
    { Key: "Name", Title: "Service", Value: (row) => `Service ${row.Name}` },
    {
      Key: "Status",
      Title: "Status",
      SearchText: (_, value) => value === 1 ? "Ready" : "Offline",
      Render: (_, value) => Badge({ Text: value === 1 ? "Ready" : "Offline" })
    },
    { Key: "InternalCode", Title: "Reference", Searchable: false }
  ]
});
```

Search text must be a string, number, or boolean. Rendered HTML is never scraped
or executed to discover searchable text.

### Sort and select rows

For each sortable column, the first activation uses `FirstDirection`, then
the header switches direction. With `Unsort: true`, the third activation
restores `Data` order and calls `OnSortChange(null)`. Otherwise subsequent
activations alternate directions. Numbers and dates
sort by value. Text uses locale-aware ordering that puts “Tier 2” before
“Tier 10”. Missing values come last in either direction. Equal values retain
their order in `Data`. Row selection follows keys across sorting, filtering,
and paging.

| Column option | Default | Purpose |
| --- | --- | --- |
| `Sortable` | Table's `Sortable` | Enable or disable sorting for the column. |
| `SortValue(row, value)` | Cell value | Return a sortable number, date, or string when the displayed value needs a different sort key. |
| `FirstDirection` | `"ascending"` | Direction when sorting by this column for the first time. |
| `Align` | `"start"` | Use `"end"` for right-aligned values in a left-to-right layout, with tabular digits. |
| `RowHeader` | `false` | Give one column row-header semantics and use its value to name selection checkboxes. |
| `HideTitle` | `false` | Visually hide the column title while keeping it accessible. |
| `Priority` | `1` | With `Narrow: "fold"`, priority 1 stays visible and higher priorities fold first. |
| `Width` | Automatic | Set a positive pixel count or a CSS size such as `"8rem"`. |
| `MinWidth` | Automatic | Gives a wrapping column a minimum size such as `"10rem"`. Folding uses that width in place of the natural content width. |

This fragment belongs in a component's `Render` method. Import `DataTable`
and supply `records` with `Id`, `Name`, `Count`, and `Region` values. The
table owns its sort and selection in this example.

```js
return DataTable({
  Label: "Stock by location",
  Data: records,
  RowKey: "Id",
  Sortable: true,
  DefaultSort: { Key: "Count", Direction: "descending" },
  DefaultSelected: [],
  MaxSelected: 3,
  Columns: [
    { Key: "Name", Title: "Item", RowHeader: true },
    { Key: "Count", Title: "In stock", Align: "end", FirstDirection: "descending" },
    { Key: "Region", Title: "Region", Priority: 2 }
  ]
});
```

Pass `Sort`, `Query`, `Page`, or `Selected` and update the value from the
matching callback to control it from application state. Leave the controlled
option out and use its `Default…` counterpart to set an initial value.
Changing the sort or query through the table requests page one if needed,
calling `OnPageChange(1)` before the sort or query callback. When setting a
new sort or query in the parent, also set `Page` if you want to reset a
controlled page. The scrolling list returns to its top on a sort or query change.

### Scroll and fold long tables

Add the following options to the stock table above. Keep its `Label` and
the column priorities.

```js
return DataTable({
  Label: "Stock by location",
  Data: records,
  RowKey: "Id",
  Rows: "scroll",
  Narrow: "fold",
  ShowSearch: false,
  Sortable: true,
  Columns: [
    { Key: "Name", Title: "Item", RowHeader: true },
    { Key: "Count", Title: "In stock", Align: "end" },
    { Key: "Region", Title: "Region", Priority: 2 }
  ]
});
```

Scrolling mode keeps column headings in view and limits rendering to rows
near the viewport when there are more than 200. Base rows use a consistent
height, with long text truncated. Keep persistent cell state by row key.
Browser find-in-page sees the rows currently rendered. Use paging when base
rows need varying heights.

Folding is based on the table's own width. Open a row's details to read folded
columns as labelled values. Use the sort field above the table to sort by a
folded column. Folded details can expand within a scrolling table.

You can use `Narrow: "fold"` and `Rows: "scroll"` when prerendering into a
static DOM without layout measurements. The static table keeps its columns
unfolded, and scroll mode renders all matching rows. Folding and
viewport-based row rendering take effect in the browser.

### Mark and activate a current row

This paged example keeps the current row key in the parent. To jump to the
page containing that row, find it in the filtered, sorted data and set the
controlled `Page` yourself. Row activation, current-row indication, and
checkbox selection are independent. Keep `Data` and `Columns` stable across
renders when updating only `CurrentRow` frequently.

```js
return DataTable({
  Label: "Recent deliveries",
  Data: [
    { Id: "d1", Date: "Monday", Summary: "Two packages were delivered to the front desk." },
    { Id: "d2", Date: "Tuesday", Summary: "One package was held for pickup." },
  ],
  CurrentRow: this.state.CurrentDelivery,
  OnRowActivate: (row) => this.SetState({ CurrentDelivery: row.Id }),
  Sortable: true,
  Unsort: true,
  Pager: "auto",
  Narrow: "fold",
  Columns: [
    { Key: "Date", Title: "Day", RowHeader: true },
    { Key: "Summary", Title: "Summary", MinWidth: "10rem", Sortable: false },
  ],
});
```

## ReorderableList

Use `ReorderableList` when people choose the order of rows. Supply `Items` in
display order and update them in `OnMove`.

This entry module uses the installed package and a page with `<div id="app"></div>`.
For a plain browser module, use the [standalone bundle](Getting-Started.md#use-the-standalone-bundle).

```js
import CT, { Component, ReorderableList } from "@coettools/ctframework";

class App extends Component {
  constructor(props) {
    super(props);
    this.state = {
      Items: [
        { Id: "draft", Label: "Draft", Content: "Draft the agenda" },
        { Id: "review", Label: "Review", Content: "Review the agenda" },
        { Id: "share", Label: "Share", Content: "Share the agenda" },
      ],
    };
  }

  MoveItem(id, to) {
    this.SetState((state) => {
      const from = state.Items.findIndex((item) => item.Id === id);
      if (from < 0 || from === to) return;

      const items = [...state.Items];
      const [item] = items.splice(from, 1);
      items.splice(to, 0, item);

      return { Items: items };
    });
  }

  Render() {
    return ReorderableList({
      Key: "agenda-steps",
      Label: "Agenda steps",
      Items: this.state.Items,
      OnMove: (id, to) => this.MoveItem(id, to),
      Disabled: false,
    });
  }
}

CT.Start({ App, Target: "#app" });
```

| Option | Purpose |
| --- | --- |
| `Key` | Optional stable identity for the list component. |
| `Label` | Required nonempty string that names the list. |
| `Items` | Rows in display order. Defaults to an empty array. |
| `Items[].Id` | Stable nonempty string or finite number, unique within the list. |
| `Items[].Label` | Required nonempty string used in the handle name and move announcements. |
| `Items[].Content` | Text or a template. Templates may include buttons or fields. |
| `OnMove(id, to)` | Required callback. Receives the row's original `Id` and its final zero-based index once per completed move that changes its position. Remove the row first, then insert it at `to`. Keep `Items` as supplied to decline a move. |
| `Disabled` | Defaults to `false`. Set to `true` to prevent reordering. |

Drag from a row's handle with a mouse. On touch, press and hold the handle
briefly before dragging. Drag near an edge of the scrolling area to scroll to
rows outside the visible area. A single row has no move handle.

With a handle focused, press Space or Enter to pick up the row. Use Up or Down
to move one place, or Home or End to move to the first or last place. Press
Space or Enter to drop, or Escape to cancel. Keep row IDs stable so focus can
follow the handle when the parent changes the order. The handle is named
“Move” followed by the row label, with its position in the description.
A polite status announces pickup, movement, drop, and cancellation.
See [list styling](Styling.md#style-reorderable-lists).

## Accordion

`Accordion` groups optional content behind expandable triggers. Each item has
an `Id`, `Title`, and `Content`. Set `Multiple: true` when several sections
may remain open. Add a short `Items[].Aside` after the title to summarize the
panel while it is closed. The aside accepts text or an HTML template, truncates
to one line, and contributes to the button's accessible name.

Use unique non-empty string or finite number IDs, not array positions. Reordering
keeps each panel's state with its item. Collapsed content stays mounted and
continues to receive updates after toggling. Removed items are unmounted.
Pass `OpenIds` alone for the initially open sections. With
`OnOpenChange(ids)`, the parent owns the array and can open or close items
from elsewhere in the page. The callback receives the proposed open IDs
according to `Multiple`. Changing `OpenIds` from the parent leaves focus
where it is. To defer rendering expensive content, pass `Content: null`
until the parent is ready to supply it.

Each trigger is linked to its labelled panel with generated DOM IDs. Set
`HeadingLevel` to an integer from `2` through `6` to fit the page outline
or to `null` for an inline disclosure with no heading. The default is `3`.
Set `Look: "plain"` for a disclosure inside an existing surface. Two
accordions may reuse the same item IDs without DOM ID collisions.
When more than six items can remain open together, panels use labelled groups
instead of creating a large number of region landmarks.

Initialize `OpenSections` to `["details"]` in the parent component's state.

```js
return Accordion({
  Key: "delivery-sections",
  OpenIds: this.state.OpenSections,
  OnOpenChange: (ids) => this.SetState({ OpenSections: ids }),
  HeadingLevel: 2,
  Multiple: true,
  Items: [
    { Id: "details", Title: "Details", Aside: "Ready for pickup", Content: html`<p>Collect at the front desk.</p>` },
    { Id: "history", Title: "History", Content: html`<p>Received on Monday.</p>` },
  ],
});
```

## Dropdown

`Dropdown` renders a native select with dynamic options. Initialize
`Environment` to `"development"` in the parent for this example.

```js
${Dropdown({
  Id: "environment",
  Name: "Environment",
  Label: "Environment",
  Required: true,
  Disabled: false,
  Placeholder: null,
  Value: this.state.Environment,
  Options: [
    { Value: "development", Label: "Development" },
    { Value: "production", Label: "Production" }
  ],
  OnChange: (value) => this.SetState({ Environment: value }),
})}
```

Options can be strings or `{ Value, Label }` objects. `OnChange(value, option)` receives the selected value and source option.

`Placeholder` defaults to `"Select an option"` and labels the empty-string
option. Use a different string to change the prompt. Set `Placeholder: null`
for a select that contains only your options. An unmatched `Value` then
displays the first option, if any. With the placeholder omitted from the
list, `""` can be an explicit option value.

Selecting the placeholder calls `OnChange("", null)`. Handle that empty selection explicitly when the value is required; it does not throw or remount the select.

`Value` selects the matching option, including numeric zero. You can replace
`Options` and `Value` together. After a proposed change, the next render
reflects the parent's `Value`, including when the parent keeps its old choice.
Set `Autofocus: true` on one Dropdown in a Dialog to focus its native select when the dialog opens. The default is `false`.

Use `HideLabel: true` when the surrounding text already identifies the field.
Supply a `Label` either way. It remains available as the select's accessible name.

For example, an adjacent visible “Unit” caption can accompany
`Dropdown({ Label: "Unit", HideLabel: true, Placeholder: null, Options: ["kg", "lb"] })`.

`Name` includes the selection in native `FormData` and `GetFormValues(form)`.
`Disabled` and `Required` default to `false` and use native select behavior:
disabled controls are omitted from submission; a required placeholder is invalid.
While a placeholder is present, reserve the empty string for it. An explicit
empty value also counts as empty for native `Required` validation. Give each
option a unique value.

Keep `Value` in parent state and update it in `OnChange`. Native `form.reset()` or
a reset button restores the value supplied when the dropdown mounted, then calls
`OnChange` once so the parent stays in sync. If that option was removed, reset
selects the placeholder if present or the first option otherwise. A cancelled
reset leaves the current value in place and skips the callback.

```js
return html`<form ${CT.On("submit", (event) => {
  event.preventDefault();
  const values = GetFormValues(event.currentTarget);
  console.log(values.Environment);
})}>
  ${Dropdown({
    Name: "Environment",
    Label: "Environment",
    Required: true,
    Value: this.state.Environment,
    Options: ["development", "production"],
    OnChange: (value) => this.SetState({ Environment: value })
  })}
  <button type="submit">Submit</button>
  <button type="reset">Reset</button>
</form>`;
```

## Combobox

Use `Combobox` when a person must choose one value from a long list. The text field filters options; it does not accept a new value. Keep `Value` in parent state and update it from `OnChange(value, option)`. Strings and objects with `Value` and `Label` can be mixed in `Options`.

This complete example needs `<div id="app"></div>` in the page and module tooling that resolves the package import:

```js
import CT, { Combobox, Component, GetFormValues } from "@coettools/ctframework";

const html = CT.Html;
const places = [
  { Value: "harbor", Label: "Harbor", Group: "Coast", Description: "Ferry terminal", Keywords: ["boat", "port"] },
  { Value: "beach", Label: "Beach", Group: "Coast" },
  { Value: "ridge", Label: "Ridge", Group: "Inland", Disabled: true }
];

class App extends Component {
  constructor(props) {
    super(props);
    this.state = { Place: "harbor" };
  }

  Render() {
    return html`<form ${CT.On("submit", (event) => {
      event.preventDefault();
      console.log(GetFormValues(event.currentTarget).Place);
    })}>
      ${Combobox({
        Id: "place",
        Name: "Place",
        Label: "Place",
        Placeholder: "Search places",
        Value: this.state.Place,
        Options: places,
        Required: true,
        EmptyText: "No places match",
        OnChange: (value) => this.SetState({ Place: value })
      })}
      <button type="submit">Submit</button>
      <button type="reset">Reset</button>
    </form>`;
  }
}

CT.Start({ App, Target: "#app" });
```

| Option | Default | Purpose |
| --- | --- | --- |
| `Id` | Generated | Input ID; the visible label points to it. |
| `Name` | None | Native form field name. The selected value, never the search text, is submitted through a hidden field and available to `GetFormValues`. |
| `Label` | Required | Visible input label. |
| `Placeholder` | `"Search"` | Search field placeholder. |
| `Value` | `""` | Parent-controlled selected value. Give each option a unique non-empty value. |
| `Options` | `[]` | Strings or `{ Value, Label, Group?, Description?, Keywords?, Disabled? }`. `Keywords` can be a string or an array. |
| `OnChange` | None | Receives `(value, option)` when selection changes; clearing calls `OnChange("", null)`. |
| `Required` / `Disabled` | `false` | Required selection or disabled control. Disabled fields are omitted from form submission. |
| `EmptyText` | `"No matches"` | Popup message when filtering finds no matches. |
| `MaxVisible` | `50` | Positive cap on matching options rendered at once, rounded down. Invalid or zero values use 50. |
| `Filter` | Built-in matching | Optional `(option, query) => boolean` replacing default matching. |
| `RenderOption` | None | Optional `(option) => CT.Html` for display-only row content; interactive descendants are not accepted. |
| `Key` | None | Stable identity when the component factory is used in a changing list. |

The built-in filter matches every query word, case-insensitively, against labels and keywords and ranks word-start matches first. Filtering waits 100 ms after typing. Only the first `MaxVisible` matches are shown, followed by a count of remaining matches. Group headings follow first-seen group order and cannot be selected. A polite status announces the result count. `Description` appears below a default option label; `RenderOption` replaces that default row content.

Typing, ArrowDown, or the toggle button opens the list; focus alone does not. ArrowUp/ArrowDown move over enabled options, Home/End jump to the first/last enabled option, and Enter selects the active one. Click or tap also selects. The input retains focus while the list is open. Escape closes the list, and Tab closes it and moves focus normally. Leaving without selecting restores the selected label (or an empty input); typed text is never committed. The clear button appears for a selection and calls `OnChange("", null)`.

Replacing `Options` while open retains an active option if it still matches. If the selected value disappears, the input becomes empty without calling `OnChange`. A native form reset restores the value supplied when the component mounted and calls `OnChange` once; if that option is gone, it reports the empty value. A cancelled reset has no effect. See [combobox styling](Styling.md#style-comboboxes-and-pan-zoom-views) for scoped CSS.

Option objects need a non-empty `Label` and a non-empty string or finite numeric
`Value`. Invalid entries are skipped; the first entry wins when values stringify
identically. Replace the `Options` array when changing entries so its search index
is rebuilt. A disabled option supplied as the parent's selected value stays
selected; users cannot choose it from the list. Invalid or interactive
`RenderOption` content uses the default label and description instead.

## SuggestingTextArea

Use `SuggestingTextArea` to offer suggestions in a plain-text field.
Initialize `Note` to `""` in the parent. Type `@de` in this example to
suggest a topic within a note.

```js
const topics = [
  { Value: "deliveries", Label: "Deliveries", Description: "Shipping and pickup" },
  { Value: "hours", Label: "Hours", Description: "Opening hours" },
];

return SuggestingTextArea({
  Id: "team-note",
  Label: "Team note",
  Hint: "Type @ and the first few letters of a topic.",
  Value: this.state.Note,
  Rows: 6,
  Find: (query) => topics.filter((topic) => topic.Label.toLowerCase().startsWith(query.trim().toLowerCase())),
  Insert: (option) => `[${option.Label}]`,
  OnChange: (text) => this.SetState({ Note: text }),
});
```

| Option | Purpose |
| --- | --- |
| `Label`, `Id`, `Hint` | Supply a nonempty visible label. The optional ID identifies the field and the optional hint describes it. |
| `Rows`, `Required`, `Disabled`, `Key` | Native field height in rows (default `4`), validation and disabled state, and optional stable control identity. |
| `Value`, `OnChange(text)` | Parent-owned plain text, initially `""` if omitted. The callback receives the entire text. |
| `Trigger` | Defaults to `"@"`. With a string trigger, the query between the trigger and the caret can contain spaces and is limited to 40 characters on one line. Set `Trigger: null` to use the entire trimmed field as the query. |
| `MinQuery` | Positive integer. Defaults to `1`. In either mode, `Find` is called only when the query has at least this many characters after trimming. |
| `Find(query)` | Required synchronous function. Return an array of options in display order. Use `Value`, text `Label`, and optional `Description`. |
| `RenderOption(option)` | Optional display-only HTML template for an option. Keep its text label meaningful. |
| `Insert(option)` | Returns the replacement string. It replaces the trigger and query in trigger mode or the entire field with `Trigger: null`. Defaults to the option's label. |
| `OnInsert(option)` | Receives the chosen option before `OnChange` reports the new text. |

While suggestions are open, Up and Down move through them, Enter or Tab
inserts the active option, and Escape dismisses. Click or tap an option to
insert it and keep focus in the textarea. The caret goes after the inserted
text, with native Undo available where supported by the browser. Leaving the
field dismisses the list. Text composition with an input method prevents
suggestion selection until composition is complete. The field keeps the editing draft
when the parent echoes the input with whitespace normalization. A polite
status announces the suggestion count.

### Suggest matches for the whole field

Set `Trigger: null` when the field holds a name or other short text. This entry
module uses the installed package and a page with `<div id="app"></div>`. Type
`de` to see matches. With `MinQuery: 2`, the field waits for two characters after
trimming before it looks for matches.

```js
import CT, { Component, SuggestingTextArea } from "@coettools/ctframework";

const topics = [
  { Value: "deliveries", Label: "Deliveries" },
  { Value: "departments", Label: "Departments" },
  { Value: "hours", Label: "Hours" },
];

class App extends Component {
  constructor(props) {
    super(props);
    this.state = { Topic: "" };
  }

  Render() {
    return SuggestingTextArea({
      Label: "Topic",
      Rows: 2,
      Value: this.state.Topic,
      Trigger: null,
      MinQuery: 2,
      Find: (query) => topics.filter((topic) => topic.Label.toLowerCase().startsWith(query.toLowerCase())),
      Insert: (option) => `[${option.Label}]`,
      OnChange: (text) => this.SetState({ Topic: text }),
    });
  }
}

CT.Start({ App, Target: "#app" });
```

The list opens on a matching query with no active option. Press Down to activate
the first match or Up to activate the last. Enter and Tab keep their native
textarea behavior until you activate an option. Selecting “Deliveries” in this
example replaces the entire text with `[Deliveries]`. Escape closes the list
until the text changes. The field also accepts freely typed text.

## SearchPanel

Use `SearchPanel` to find pages or records that have their own addresses.
Supply a search function or build a local [search index](Data-And-Services.md#create-search-index).
This complete module needs `<div id="app"></div>` in the page. The sample links
assume your app serves the corresponding guide pages.

```js
import CT, { Component, CreateSearchIndex, SearchPanel } from "@coettools/ctframework";

const html = CT.Html;
const index = CreateSearchIndex([
  { Id: "forms", Label: "Form validation", Href: "/guides/forms", Group: "guides" },
  { Id: "routes", Label: "Route parameters", Href: "/guides/routes", Group: "guides" }
], { Groups: [{ Id: "guides", Label: "Guides" }] });

class App extends Component {
  Render() {
    return SearchPanel({
      Label: "Search guides",
      Placeholder: "Try route",
      Search: (query) => index.Find(query),
      Start: html`<p><a href="/guides">Browse all guides</a></p>`
    });
  }
}

CT.Start({ App, Target: "#app" });
```

| Option | Default | Purpose |
| --- | --- | --- |
| `Label` | Required | Names the search field. |
| `HideLabel` | `false` | Keeps the label available to assistive technology and hides it visually. |
| `Search(query)` | Required | Return ordered result groups or a promise of them. |
| `OnSelect(item, event)` | None | Handle a normal activation in the app. With no callback, the browser follows the link. |
| `Query`, `DefaultQuery`, `OnQueryChange(text)` | `""` | Controlled or initial query and its change callback. |
| `Placeholder` | None | Optional example query for the field. |
| `Start` | None | Content shown for an empty query, such as links to popular pages. |
| `Nothing(query)` | `"Nothing found."` | Optional function returning content for an unmatched query. |
| `Loading` | `false` | Keep the field available while search data loads. |
| `Key` | None | Stable identity in a changing sibling list. |

A result group has `{ Id, Label, Items, Total? }`. An item has
`{ Id, Label, Href, Description?, Image?, Match? }`. Item IDs are unique across
all groups. `Total` counts matches before any cap on returned items and defaults
to `Items.length`. `Image` is
decorative. `Match` contains ordered, non-overlapping `[start, end)` UTF-16
offsets into `Label`. For example, `[[5, 15]]` highlights “validation” in
“Form validation”. `Href` is a non-empty path or an `http:`, `https:`, or
`mailto:` address.

Focus stays in the field while Up and Down move through results. The first
result is active by default. Enter opens the active match, Ctrl or Cmd+Enter
opens it in a new tab, and modified clicks retain browser link behavior.
Escape clears the query, Home and End move the text cursor, and Tab leaves
the field. A pending promise keeps the previous results visible until the
latest response arrives. Enter waits for that response before opening a result.
If a search fails, the panel shows a message that asks the reader to change
the search text. The application decides whether its `Search` function uses
local data or makes a network request.

## SearchDialog

Use `SearchDialog` to offer the same search from a modal anywhere in your app.
Pass the [SearchPanel options](#searchpanel) plus `Open` (default `false`)
and `OnClose()`, which should set `Open` to `false`. The field receives focus
and selects the previous query when the dialog opens. When the dialog closes,
focus returns to the control that opened it if it is still mounted.
A normal selection requests close. Modified and middle clicks leave it open.
Escape clears the query first and closes the dialog when the query is empty.

This fragment belongs in a component's `Render` method. Import `SearchDialog`,
create `index` as in the previous example, and initialize
`SearchOpen: false` in state. Set it to `true` from a button or a shortcut
registered by the owning component.

```js
return SearchDialog({
  Open: this.state.SearchOpen,
  OnClose: () => this.SetState({ SearchOpen: false }),
  Label: "Search guides",
  Search: (query) => index.Find(query)
});
```

Below 40rem the dialog fills the screen with a close button and scrollable
results. To open it with `Mod+K`, import `Shortcuts` and add these methods to
the component that owns `SearchOpen`. `InFields: true` lets the shortcut open
from other fields. For a slash shortcut, leave `InFields` at its default so
people can type a slash. See [keyboard shortcuts](Data-And-Services.md#keyboard-shortcuts).

```js
ComponentOnMount() {
  this._removeSearchShortcut = Shortcuts.Register([
    {
      Keys: "Mod+K",
      Label: "Search guides",
      InFields: true,
      Run: () => this.SetState({ SearchOpen: true })
    }
  ]);
}

ComponentOnUnmount() {
  this._removeSearchShortcut?.();
}
```

## PanZoomView

`PanZoomView` displays a bounded world plane. Supply a non-empty `Label`, finite `Bounds: { MinX, MinY, MaxX, MaxY }` with positive width and height, and either SVG `Content` or a canvas `Draw` callback. The `Camera` uses `{ X, Y, Zoom }`: `X` and `Y` are the world point at the viewport center. Keep it in parent state through `OnCameraChange` when the parent controls it. Without `Camera`, the view initially fits the bounds. The viewport is a focusable, labelled `role="group"`.

For SVG content, `CT.Html` accepts detached SVG child roots such as `g` and `circle` and gives them the SVG namespace when inserted. This example uses secondary zoom controls and needs `<div id="app"></div>`:

```js
import CT, { Component, PanZoomView } from "@coettools/ctframework";

const html = CT.Html;

class App extends Component {
  constructor(props) {
    super(props);
    this.state = { Camera: null, Selected: "" };
    this._view = null;
    this._setView = (handle) => { this._view = handle; };
  }

  Render() {
    return html`<section>
      <button type="button" ${CT.On("click", () => this._view?.CenterOn(80, 50, 1.5))}>Find station</button>
      <div class="example-map">
        ${PanZoomView({
          Label: "Station map",
          Bounds: { MinX: 0, MinY: 0, MaxX: 200, MaxY: 100 },
          Camera: this.state.Camera,
          ControlsVariant: "secondary",
          Content: html`<g>
            <rect x="0" y="0" width="200" height="100" fill="#1b3442"></rect>
            <circle data-ct-item="station" role="button" tabindex="0" aria-label="Station"
              cx="80" cy="50" r="12" fill="#2ab0b5"></circle>
          </g>`,
          OnCameraChange: (camera) => this.SetState({ Camera: camera }),
          OnItemActivate: (itemId) => this.SetState({ Selected: itemId }),
          Ref: this._setView
        })}
      </div>
      <p>Selected: ${this.state.Selected || "None"}</p>
    </section>`;
  }
}

CT.Start({ App, Target: "#app" });
```

Set `.example-map { height: 20rem; }` in the page stylesheet. SVG elements opt in to item events with `data-ct-item="id"`. Add `tabindex="0"`, `role="button"`, and an accessible name to interactive items; Enter and Space activate the focused item. A short click or tap activates an item, while a drag does not. `OnItemHover` can provide tooltip state from pointer hover.

For canvas, the caller draws and hit-tests its own data. `Draw(context, camera, size)` receives CSS-pixel `size` and a context already cleared and scaled for the device pixel ratio. Apply the camera transform in CSS pixels yourself. Canvas pixels are hidden from assistive technology, so provide an ordinary accessible alternative list for the same actions, as in this complete example:

```js
import CT, { Component, PanZoomView } from "@coettools/ctframework";

const html = CT.Html;
const points = [{ Id: "a", Name: "North stop", X: 40, Y: 30 }, { Id: "b", Name: "South stop", X: 160, Y: 70 }];

class App extends Component {
  constructor(props) {
    super(props);
    this.state = { Camera: null, Selected: "", Redraw: 0 };
    this._view = null;
    this._setView = (handle) => { this._view = handle; };
  }

  Render() {
    return html`<section>
      <div class="example-map">
        ${PanZoomView({
          Label: "Transit diagram",
          Bounds: { MinX: 0, MinY: 0, MaxX: 200, MaxY: 100 },
          Camera: this.state.Camera,
          Draw: (context, camera, size) => {
            context.translate(size.Width / 2, size.Height / 2);
            context.scale(camera.Zoom, camera.Zoom);
            context.translate(-camera.X, -camera.Y);
            context.fillStyle = "#2ab0b5";
            for (const point of points) {
              context.beginPath();
              context.arc(point.X, point.Y, 8, 0, Math.PI * 2);
              context.fill();
            }
          },
          HitTest: (worldX, worldY) => points.find((point) => Math.hypot(point.X - worldX, point.Y - worldY) <= 8)?.Id ?? null,
          Redraw: this.state.Redraw,
          OnCameraChange: (camera) => this.SetState({ Camera: camera }),
          OnItemActivate: (itemId) => this.SetState({ Selected: itemId }),
          Ref: this._setView
        })}
      </div>
      <h2>Stops</h2>
      <ul>${points.map((point) => html`<li>
        <button type="button" ${CT.On("click", () => {
          this._view?.CenterOn(point.X, point.Y, 1.5);
          this.SetState({ Selected: point.Id });
        })}>${point.Name}</button>
      </li>`)}</ul>
      <p>Selected: ${points.find((point) => point.Id === this.state.Selected)?.Name ?? "None"}</p>
    </section>`;
  }
}

CT.Start({ App, Target: "#app" });
```

Again set `.example-map { height: 20rem; }`. When the underlying canvas data changes, pass a changed `Redraw` value to request another draw. `HitTest(worldX, worldY)` returns an item ID or `null`. The parent owns the alternative list, its labels, and its actions.

| Option | Default | Purpose |
| --- | --- | --- |
| `Label` | Required | Accessible name of the viewport. |
| `Bounds` | Required | World extent `{ MinX, MinY, MaxX, MaxY }`. |
| `Camera` | Fit to bounds initially | `{ X, Y, Zoom }`, with world center coordinates and positive zoom. |
| `MinZoom` / `MaxZoom` | Fit / `4` | Positive finite zoom limits; `MinZoom` must not exceed `MaxZoom`. |
| `Content` | None | SVG children in world coordinates; exclusive with `Draw`. |
| `Draw` | None | `(context, camera, size)` canvas drawing callback; exclusive with `Content`. |
| `HitTest` | None | `(worldX, worldY) => itemId or null` for canvas item events. |
| `Redraw` | None | Any value; changing it requests a canvas redraw. |
| `OnCameraChange` | None | `(camera)` after pan or zoom, at most once per animation frame. |
| `OnItemActivate` | None | `(itemId, event)` after a click, tap, or keyboard activation on an opted-in SVG item, or a canvas hit. |
| `OnItemHover` | None | `(itemId or null, event)` when pointer hover changes. |
| `Controls` | `true` | Show visible Zoom in, Zoom out, and Fit buttons. |
| `ControlsVariant` | `"primary"` | Set to `"secondary"` to use the secondary button style for Zoom in, Zoom out, and Fit. Applies when the controls are visible. |
| `Ref` | None | `(handle) => ...` receives `{ CenterOn(x, y, zoom?) }` on mount, then `null` on unmount. |
| `Key` | None | Stable identity when the component factory is used in a changing list. |

Drag with a mouse or one touch pointer to pan; movement below 4 px remains a click. Wheel and trackpad zoom anchor to the pointer, and two-touch pinch anchors to its midpoint. Wheel and touch gestures inside the viewport do not scroll the page. Arrow keys pan by 10% of the current view; `+`/`-` zoom at the center and `0` fits the bounds. Tab reaches SVG items when they are focusable. The view uses native pointer events and `ResizeObserver` to track its container.

The camera is clamped so each axis keeps an overlap of 20% of the smaller of the visible world footprint and the bounds. At high zoom, that means 20% of the viewport footprint, not 20% of the entire bounds. `CenterOn(x, y, zoom?)` animates for 180 ms, subject to clamping, and moves immediately when reduced motion is preferred. The root fills its container with `width: 100%`, `height: 100%`, and `min-height: 16rem`; set the container dimensions. Performance with large scenes depends on the caller's drawing work and requires profiling on target devices. See [viewport styling](Styling.md#style-comboboxes-and-pan-zoom-views).

You can call `CenterOn` directly from `Ref` while the first draw is pending.
If a queued frame predates the call, it paints the starting camera. The next
frame continues toward the target using the time elapsed since the call.

You can also call `CenterOn` before a hidden view has its first size.
The latest target becomes its initial camera when it is revealed, without an
entry animation. Omitted zoom uses the initial Camera scale, or the fit scale
calculated from its measured viewport. A later controlled Camera update replaces
that pending target. A rendering error cancels the current centering animation;
after correcting the drawing code, a resize or `Redraw` can paint again.

## SideNavigation

`SideNavigation` lists the supplied items and highlights the active one.
By default the collapse control reduces the navigation to a compact rail.
Set `Collapsible: false` to keep the navigation open and omit the control.

Ungrouped items come first, followed by `Actions`, then named groups in
first-appearance order. Each `Items[].Group` names its group. Actions are
independent controls. `Narrow: "select"` provides a labelled native
select at viewport widths of `42rem` or less, with groups as `optgroup` elements and actions
alongside it. Selecting an item by either presentation calls
`OnNavigate(item)`. The active button exposes `aria-current="page"`. Set
`IsWithin: true` when it indicates the current section of one page, giving
the active button `aria-current="true"`.

```js
${SideNavigation({
  Title: "Handbook sections",
  ActiveId: this.state.Section,
  Collapsible: false,
  Narrow: "select",
  Items: [
    { Id: "overview", Label: "Overview" },
    { Id: "policies", Label: "Policies", Group: "Resources" },
    { Id: "contacts", Label: "Contacts", Group: "Resources" },
  ],
  Actions: html`<a class="ct-button ct-button-secondary" href="/handbook/print">Print handbook</a>`,
  OnNavigate: (item) => this.SetState({ Section: item.Id }),
})}
```

Initialize `Section` to `"overview"` in the parent.

## Popover

Use `Popover` for structured details beside a focusable trigger. Unlike a
short `Tooltip` hint, its content can contain multiple lines and controls.
This fragment belongs inside a component's `Render` method with `Popover`
imported and `const html = CT.Html` in scope:

```js
return html`<section>
  ${Popover({
    Label: "Record details",
    Trigger: html`<button type="button">Inspect record</button>`,
    Content: html`<div><h3>Record details</h3><p>Three updates are ready.</p></div>`,
    Open: "hover",
    Placement: "right",
    Width: "22rem"
  })}
  <p>The record summary remains available on this page.</p>
</section>`;
```

`Label` defaults to `"Details"` and supplies its name and short hover description.
Use a specific label when several popovers appear together. `Trigger` must render one focusable control as its
root. `Content` accepts HTML or a `CT.View` child and mounts only while open.
`Open` defaults to `"hover"`: pointer hover opens after a short delay, focus
opens it for keyboard users, and touch activation opens it. Moving the pointer
into the card keeps it open. Clicking a hover trigger with a pointer does not
pin the card open after the pointer leaves; keyboard focus keeps it open.
`"click"` opens on activation and moves focus
into a nonmodal dialog. Escape and outside interaction close either mode;
click mode also closes on a second activation. `Placement` defaults to
`"top"` and can be `"right"`, `"bottom"`, or `"left"`; the card flips or
shifts to stay in view. `Width` sets a maximum width; the default is `22rem`.
`OnOpenChange(open)`
reports visibility changes. `Key` provides stable identity in a changing list.
Keep a separate path to any information needed without hover.
Popover uses the browser's native Popover API. On touch, a link trigger previews
its card on the first tap and follows the link on the next tap.

`CT.On` also accepts `pointerenter`, `pointerleave`, `pointerover`,
`pointerout`, `mouseenter`, and `mouseleave` for app-owned pointer behavior.

## PopoverFor

Mount `PopoverFor` once to share a preview among matching HTML or SVG triggers,
including elements added later. `Selector` is a CSS selector matched against
the document. Use a specific selector when several preview providers share a
page. `Content(trigger)` receives the matching element, even when the pointer
enters one of its descendants. Return a template or return `null` to skip that
preview.

This `Render` fragment uses `PopoverFor` from CTFramework and
`const html = CT.Html`. Substitute your own glossary routes. A tap follows
the link directly.

```js
return html`<section>
  <p>See the <a href="/glossary/archive" data-glossary-preview="archive">archive</a>
    or check your <a href="/glossary/quota" data-glossary-preview="quota">quota</a>.</p>
  ${PopoverFor({
    Selector: "a[data-glossary-preview]",
    Open: "hover",
    Delay: 300,
    Touch: "follow",
    Placement: "top",
    Width: "22rem",
    Content: (link) => {
      if (link.dataset.glossaryPreview === "archive") {
        return html`<p>Archived records are kept for future reference.</p>`;
      }

      if (link.dataset.glossaryPreview === "quota") {
        return html`<p>Your quota is the maximum storage available to you.</p>`;
      }

      return null;
    },
  })}
</section>`;
```

With the default `Open: "hover"`, the pointer can move from the trigger
into the preview. Escape, page scrolling, and outside clicks dismiss it.
The open card has `role="tooltip"` and describes the trigger through
`aria-describedby`.

| Option | Default | Purpose |
| --- | --- | --- |
| `Delay` | `150` | Milliseconds the pointer must stay over a trigger to open the first preview in hover mode. Use a finite, nonnegative number. Zero opens immediately. |
| `Touch` | `"preview"` | In hover mode, the first tap previews a link and the next follows it. Use `"follow"` to let a tap perform its normal action without opening the preview. |

Leaving a trigger before the delay ends cancels the opening without calling
`Content`. Moving to another matching trigger while a preview is open switches
it immediately. Keyboard focus also opens a preview immediately. Keep the
destination useful on its own.

`Placement` and `Width` use the [Popover](#popover) defaults. For activation with
interactive content, use `Open: "click"` with a button trigger and a
`Label` for the focused nonmodal dialog. `OnOpenChange(open)` reports
visibility changes.

### Preview SVG Markers

Match the SVG marker directly. The preview is positioned from the marker's
bounding box, and in hover mode the marker gets `aria-describedby` while the
preview is open. Give the marker a name and `tabindex="0"` so keyboard users
can also open the preview by focusing it.

```js
import CT, { PopoverFor } from "@coettools/ctframework";

const html = CT.Html;

export const StationMap = () => html`<section>
  <svg viewBox="0 0 160 80" width="160" height="80" role="group" aria-label="Station map">
    <g data-station="library" tabindex="0" role="img" aria-label="Library station">
      <circle cx="80" cy="40" r="12" fill="currentColor"></circle>
    </g>
  </svg>
  ${PopoverFor({
    Selector: "[data-station=library]",
    Open: "hover",
    Content: () => html`<p>Library station has step-free access.</p>`,
  })}
</section>`;
```

Call `StationMap()` in a component's `Render` method. The same selector works
with markers passed as SVG `Content` to [PanZoomView](#panzoomview). Mount
`PopoverFor` beside the viewport.

## Tooltip

`Tooltip` adds a short hint on hover or keyboard focus. `Content` should contain one
target control. `Position` is `top` by default and also supports `right`.

```js
${Tooltip({
  Text: "Save the current changes",
  Position: "top",
  Content: html`<button type="button">Save</button>`
})}
```

The hint is associated with the first enabled control through `aria-describedby`;
existing description IDs are preserved. Text-only content gets a focusable wrapper.
Escape or clicking the target dismisses the hint until a new hover or focus entry.
Moving the pointer over the hint keeps it visible. Keep tooltip text short and put
links, buttons, and essential instructions in ordinary page content instead.
The default hint width and position adjust to remain inside the viewport edges.

`ShowOnFocus` defaults to `true`. Set it to `false` for a deliberate hover-only
hint, as SideNavigation does. Provide a visible or accessible label independently:

```js
Tooltip({
  Text: "Expand",
  ShowOnFocus: false,
  Content: html`<button type="button" aria-label="Expand navigation">+</button>`
});
```

## Card

```js
${Card({
  Title: "System health",
  HeadingLevel: 3,
  Actions: html`<a href="#system-health-details">Details</a>`,
  Content: html`<p id="system-health-details">All services are available.</p>`,
  Footer: html`<small>Current status</small>`
})}
```

`Card` accepts `Title`, `Content`, and optional `Footer`. `Title` is an `h2`
by default. Set `HeadingLevel` to an integer from `1` through `6` to place the
title at the right level in your page's heading order. `Actions` places content
at the end of the header beside the title, wrapping below it when space is
limited. The heading keeps the same visual style at every level. Give action
buttons their own event handlers; `Card` does not perform their actions.

`Media` adds an edge-to-edge area above the heading, with rounded upper
corners and a divider. Supply your own image, video, canvas, or other content.
Cards stretched to the same height in a grid or flex row grow their content
area so their footers line up.

```js
return Card({
  Media: html`<img src="/images/studio.webp" alt="A sunlit studio with two worktables" width="960" height="540" />`,
  Title: "Community studio",
  HeadingLevel: 3,
  Content: html`<p>Worktables are available for small projects.</p>`,
  Footer: html`<a class="ct-button" href="/studio">View studio hours</a>`,
});
```

## CodeBlock

Use `CodeBlock` for source examples, configuration, or logs. It preserves indentation,
adds basic syntax colours, and keeps long lines inside its own scroll area. No runtime
dependency or remote service is used. The wiki and showcase use this same control.

```js
import { CodeBlock } from "./vendor/ctframework.bundle.min.js";

const source = [
  "const Add = (left, right) => {",
  "  return left + right;",
  "};"
].join("\n");

CodeBlock({
  Title: "Helpers.js",
  Language: "javascript",
  Code: source
});
```

Return the result from a component's `Render` or interpolate it inside `CT.Html`.
Mount the containing component with `CT.Mount`. Use a separate live component
beside it when an example needs a preview.
`Code` is always text: HTML and scripts are never executed.

| Option | Default | Purpose |
| --- | --- | --- |
| `Code` | `""` | Source string. Preserve your newlines and indentation here. |
| `Title` | `""` | Optional filename or caption, also used as the scroll region's accessible name. |
| `Language` | `"javascript"` | `javascript`, `csharp`, `html`, `css`, `json`, or `text`. C# also accepts `c#` and `cs`. Unknown languages use plain text. |
| `LineNumbers` | `true` | Show a gutter; line numbers are excluded from the copied source. |
| `Wrap` | `false` | Initial wrapping state. The reader can toggle Wrap without changing the source. |
| `Copy` | `true` | Show Copy. It copies the original string, including indentation and line endings. |

The keyboard-focusable code region supports horizontal scrolling. Copy uses the
browser Clipboard API, normally available on HTTPS or localhost. If copying is
unavailable or denied, an inline message explains how to copy manually. `Copied`
appears only after the browser confirms success.

```js
CodeBlock({
  Title: "Response.json",
  Language: "json",
  Code: JSON.stringify(response, null, 2),
  Wrap: true,
  LineNumbers: false,
  Copy: false
});
```

This is a code display, not an editor or automatic formatter. Supply formatted
source; it does not rewrite your code. Highlighting is intentionally lightweight,
not a full language parser: JavaScript template strings use one string colour.
Inputs above 100,000 characters use plain text to limit highlighting work. For large
logs, display a useful excerpt rather than rendering an entire file.

### C# Examples

Set `Language: "csharp"` to display C# source with the same Copy, Wrap, and line-number
controls. The caption reads C#. For example:

```js
CodeBlock({
  Title: "Greeting.cs",
  Language: "csharp",
  Code: [
    "namespace coettools.Examples",
    "{",
    "\tpublic static class Greeting",
    "\t{",
    "\t\tpublic static string Create(string name)",
    "\t\t{",
    '\t\t\treturn $"Hello, {name}!";',
    "\t\t}",
    "\t}",
    "}",
    ""
  ].join("\r\n")
});
```

C# highlighting covers keywords, built-in type keywords, comments, numbers,
directives, method calls, and character, regular, verbatim, interpolated, and raw
strings. These [C# string forms](https://learn.microsoft.com/en-us/dotnet/csharp/programming-guide/strings/)
remain source text; CTFramework does not compile or run them. Use `String.raw` when
writing a JavaScript template string that contains C# backslash escapes.
The display normalizes CRLF to LF; Copy preserves the source's line endings and tabs.

Highlighting is lexical, not semantic: contextual keywords are coloured wherever
they occur, and custom types are not inferred. Interpolated string contents use one
string colour; nested C# expressions with their own quotes are not fully parsed.
Unfinished strings remain readable while editing an example.

See [Styling](Styling.md#style-code-examples) for syntax colours and scoped overrides.

## ImageCarousel

`ImageCarousel` displays one image at a time with a caption, previous/next buttons,
and numbered slide selectors. Navigation is manual: there is no autoplay, timer,
animation, or external dependency.

```js
import { ImageCarousel } from "./vendor/ctframework.bundle.min.js";

ImageCarousel({
  Label: "Project gallery",
  Images: [
    {
      Src: "./images/ridge.jpg",
      Alt: "Blue mountain ridges beneath a pale moon",
      Caption: "Northern ridge"
    },
    {
      Src: "./images/coast.jpg",
      Alt: "Rose-coloured peaks above the coast at dusk",
      Caption: "Coastal dusk"
    }
  ],
  OnChange: (index, image) => console.log(index, image.Caption)
});
```

Return the view from `Render` or interpolate it inside `CT.Html`, like the other
controls. Relative `Src` URLs resolve against the document URL, not the JavaScript
module. Include the referenced image files in the project's deployment output.

| Option | Default | Purpose |
| --- | --- | --- |
| `Images` | `[]` | Objects with a non-empty `Src`, descriptive `Alt`, and optional `Caption`. Invalid or empty sources are ignored. |
| `Label` | `"Image gallery"` | Visible title and accessible name. Give each gallery a meaningful label. |
| `InitialIndex` | `0` | Zero-based starting position, clamped to the available images. Read only at construction. |
| `Loop` | `true` | Wrap previous/next navigation. Set `false` to disable the respective button at each end. |
| `Fit` | `"contain"` | Show the full image. `"cover"` fills the frame with cropping; other values use contain. |
| `Labels` | `{}` | Optional translated strings: `Carousel`, `Slide`, `Viewer`, `Previous`, `Next`, `Choose`, `NoImages`, `UnavailableImage`, `ImageUnavailable`, `ZeroImages`, `EmptyGallery`; callbacks `Count(number, total)` and `ShowImage(number)`. Missing labels retain English defaults. |
| `Indicators` | `true` | Show numbered image selectors. Set `false` for a large gallery to reduce tab stops. |
| `OnChange` | None | Receives `(index, image)` after user navigation changes the selected position. |

The index refers to the valid images after filtering. Replacing `Images` keeps the
current position when possible and clamps it when the list shrinks. Updating the
parent does not reset the selection. `OnChange` does not run during initial render,
data replacement, or selecting the already active image.

An empty gallery displays "No images to display." A single image has no navigation
controls. Failed loads display "Image unavailable." without blocking the remaining
slides; leaving that slide and returning tries its source again.

### Keyboard And Touch

Tab to the viewer and use Left/Right to navigate or Home/End to jump to the first or
last image. Buttons retain normal Tab, Enter, and Space behavior. Navigation keeps
focus in place and announces the new position. Horizontal swipes and mouse drags
of at least 40px also navigate; vertical gestures remain available for page scrolling.

Use meaningful `Alt` text. Use `Alt: ""` only when an image is intentionally
decorative. Captions are plain text, not HTML. Only the current image is in the DOM;
this control does not preload or download the entire gallery. Its accessible
structure follows the [WAI carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/).

The default frame is 16:9. See [carousel styling](Styling.md#style-image-galleries)
for changing its ratio and appearance without modifying the framework.

## Video

Use `Video` to play a clip inline with native browser controls. This standalone
entry module needs `<div id="app"></div>` and the silent 640×360 orbit animation
and its poster served at `/media/Orbit.webm` and `/media/OrbitPoster.png`.

```js
import CT, { Component, Video } from "@coettools/ctframework";

const html = CT.Html;

class App extends Component {
  Render() {
    return html`<main>
      ${Video({
        Key: "orbit",
        Label: "Geometric shapes orbiting a central point",
        Sources: [{ Src: "/media/Orbit.webm", Type: "video/webm" }],
        Poster: "/media/OrbitPoster.png",
        Width: 640,
        Height: 360,
        PlayInView: true,
      })}
    </main>`;
  }
}

CT.Start({ App, Target: "#app" });
```

| Option | Default | Purpose |
| --- | --- | --- |
| `Key` | None | Stable identity for a video in a changing list of views. |
| `Label` | Required | Non-empty accessible name for the clip. |
| `Sources` | Required | One or more source objects with a non-empty `Src` (URL) and `Type` (media type), in order of preference. |
| `Poster` | None | Image URL shown before playback. |
| `Width`, `Height` | None | Intrinsic clip dimensions as positive whole numbers in pixels. Supply both to reserve space before the clip loads. |
| `Muted` | `true` | Start muted. |
| `Loop` | `true` | Restart from the beginning when the clip ends. |
| `Controls` | `true` | Show the browser's native playback controls. |
| `Preload` | `"none"` | Browser loading hint. Use `"none"`, `"metadata"`, or `"auto"`. |
| `PlayInView` | `false` | Enable automatic playback for muted video when at least half of the element is visible. Playback pauses below that threshold. |

Automatic playback stays off when the viewer prefers reduced motion. Scrolling
away and back does not override a manual pause. If the browser blocks automatic
playback, the viewer can still press Play with controls enabled. Keep `Controls`
enabled so viewers can play and pause the clip themselves.

Static rendering produces the video element and its sources. Visibility is
observed only in the browser, and observation ends when the component unmounts.
See [video styling](Styling.md#style-video) for sizing and other CSS overrides.

## Alert

`Alert` communicates a status inside the normal page flow.

```js
${Alert({
  Title: "Saved",
  Message: "Your changes are available to the team.",
  Type: "success"
})}
```

`Type` can be `info`, `success`, `warning`, or `danger`.

Non-urgent types use `role="status"` with polite announcements. `danger` uses
`role="alert"` with assertive announcements. Override this independently of color
with `Live: "polite"`, `"assertive"`, or `"off"`. Use `off` for static content that
does not need a live announcement; it removes the live-region role.

```js
Alert({ Type: "warning", Message: "Your session is about to expire.", Live: "assertive" });
Alert({ Type: "info", Message: "Example configuration", Live: "off" });
```

## Badge

`Badge` is a compact label, especially useful in a `DataTable` cell.

```js
${Badge({ Text: "In review", Type: "warning" })}
```

`Type` can be `default`, `info`, `success`, `warning`, or `danger`.

## Meter

Use `Meter` for a bounded quantity, such as a budget used. Show the actual number
beside it; the bar has no visible text. `Label` gives the meter its accessible name.
The following fragment assumes `Meter` is imported and `html` is `CT.Html`:

```js
return html`<div>
  <span>Storage used: 7 of 10 GB</span>
  ${Meter({ Label: "Storage used", Value: 7, Max: 10 })}
</div>`;
```

`Min` defaults to `0`, `Max` to `1`, and `Tone` to the accent color. `Tone` accepts
a CSS color. Optional `Low`, `High`, and `Optimum` set a preferred range. The fill
uses the warning color outside that range or when `Value` exceeds `Min` or `Max`.
The fill and `aria-valuenow` are clamped to the range, while `aria-valuetext`
reports the actual out-of-range value. For example, `Value: 12, Max: 10`
visually fills the bar and announces that 12 is above the maximum of 10. The
nearby number should also show 12. `Min`, `Max`, and `Value` must be finite numbers
and `Max` must exceed `Min`; thresholds must be within the range, with `Low` no
greater than `High`. Do not use a part-filled meter to depict a share when users
would read that as a depleted current value.

## Stepper

`Stepper` edits a bounded number. Keep `Value` in the owning component's state and
update it from `OnChange`. The example below is a `Render` fragment with `Stepper`
imported:

```js
return Stepper({
  Key: "text-size",
  Label: "Text size",
  Value: this.state.TextSize,
  Min: 90,
  Max: 125,
  Step: 5,
  LargeStep: 10,
  Format: (value) => `${value}%`,
  Description: "Adjust the size of interface text.",
  OnChange: (value) => this.SetState({ TextSize: value })
});
```

The field is the control's single Tab stop. Its minus and plus buttons change by
`Step` and are disabled at the respective limits; holding a button repeats the
step. Up and Down change by `Step`, Page Up and Page Down by `LargeStep`, and Home
and End go to `Min` and `Max`. `Step` defaults to `1`; `LargeStep` defaults to ten
times `Step`. `Min` defaults to `0`, `Max` to `100`, and `Value` to `Min`.
`Id` may set the field's DOM id; otherwise one is generated. `Format` supplies
the spoken `aria-valuetext` and defaults to a
string form of the number. Typing commits on Enter or when the field loses focus,
not on each keystroke. A nonnumber restores the current value. Numeric edits are
clamped and snapped to `Step` before `OnChange`. `Disabled` makes the control
unavailable.

`HideLabel: true` visually hides the label while retaining the field's
accessible name. It also stretches the control to fill its container. Use
it when surrounding text such as a column heading already identifies the
field. Keep the label specific to the field, for example
`Stepper({ Label: "Quantity for notebooks", HideLabel: true, Value: 2, Min: 0, Max: 10 })`
under a visible “Quantity” heading.

## Steps

Use `Steps` to present instructions in order. The component renders an
ordered list and hides the decorative numbers from assistive technology.

This example needs `<div id="app"></div>`. Omit `Look` to show the same
instructions in a compact list with numbers alongside the text.

```js
import CT, { Component, Steps } from "@coettools/ctframework";

const html = CT.Html;

class App extends Component {
  Render() {
    return Steps({
      Key: "export-steps",
      Label: "Export a report",
      Look: "cards",
      Items: [
        { Id: "open", Content: "Open the report you want to export." },
        { Id: "format", Content: html`<p>Choose <strong>CSV</strong> as the file format.</p>` },
        { Id: "save", Content: "Save the exported file." },
      ],
    });
  }
}

CT.Start({ App, Target: "#app" });
```

| Option | Default | Purpose |
| --- | --- | --- |
| `Key` | None | Stable identity for a Steps component in a changing list of views. |
| `Label` | None | Non-empty accessible name for the ordered list. |
| `Look` | `"list"` | Use `"cards"` for panels with the number above the content. Cards wrap into fewer columns as space narrows and stack in one column on phones. |
| `Items` | `[]` | Array of `{ Id, Content }` objects in display order. Use a unique, stable `Id` that is a non-empty string or finite number. `Content` accepts text, a template, or a component view. |

See [Steps styling](Styling.md#style-steps) for the layout hooks.

## Switch

Use `Switch` for an on/off setting that takes effect immediately. It
renders a button with `role="switch"` and `aria-checked`. Click, Space or
Enter calls `OnChange(checked)` with the requested boolean. Keep `Checked`
in the parent and update it when the change is accepted.

```js
return html`<div>
  <span id="email-updates-label">Email updates</span>
  ${Switch({
    Id: "email-updates",
    LabelId: "email-updates-label",
    Checked: this.state.EmailUpdates,
    OnChange: (checked) => this.SetState({ EmailUpdates: checked }),
  })}
</div>`;
```

Provide `LabelId` for an existing visible label or `Label` for an
accessible name. `LabelId` takes precedence when both are present.
`Checked` and `Disabled` default to `false`. `Disabled: true` prevents
activation and removes the button from the tab order. Use `Id` to give the
button a DOM ID.

## SegmentedControl

Use `SegmentedControl` to pick one value from a short set of visible
options. This example uses a boolean to set the display density. Initialize
`Compact` to `false` in the parent.

```js
return SegmentedControl({
  Label: "Display density",
  Value: this.state.Compact,
  Options: [
    { Value: false, Label: "Comfortable" },
    { Value: true, Label: "Compact", Title: "Fit more rows on screen" },
  ],
  OnChange: (value) => this.SetState({ Compact: value }),
});
```

Supply `Label` or `LabelId` to name the radio group. `LabelId` takes
precedence when both are present. Options use unique
`Value` entries compared with strict equality, text or template `Label`,
and optional `Title`, `Count`, and `Disabled`. `Title` supplies a
native hover hint and `Count` adds muted text after the label.
`OnChange(value)` requests a different enabled value. The parent controls
which radio is checked through `Value`. A group-wide `Disabled` option
disables all radios.

The group has one Tab stop when an option is enabled. Arrow keys move and
select with wraparound, skipping disabled options. Home and End choose the
first and last enabled options. The default `Layout: "row"` wraps short
choices. Use `Layout: "grid"` for equal cells such as image choices.
The default `Look: "separate"` leaves space between buttons. Set
`Look: "joined"` to group them in a single strip.
Optional `Actions` render alongside the radio group.
For styling, primitive string, number, boolean, and bigint values are
available as `data-value` on the option buttons.

## ToggleGroup

Use `ToggleGroup` when several visible options can be on at once. Each
option is a button with `aria-pressed` and its own Tab stop. Click, Space
or Enter requests a toggle. Initialize `Topics` to `[]` in the parent.

```js
return ToggleGroup({
  Label: "Filter by topic",
  Values: this.state.Topics,
  Max: 2,
  Options: [
    { Value: "design", Label: "Design", Count: 12 },
    { Value: "writing", Label: "Writing", Count: 7 },
    { Value: "research", Label: "Research", Count: 3 },
  ],
  OnChange: (values) => this.SetState({ Topics: values }),
});
```

Name the group with `Label` or `LabelId` and keep the pressed choices in
`Values`. `OnChange(values)` returns the new array in `Options` order.
When both naming options are present, `LabelId` takes precedence.
Options can have text or template labels, a `Title`, and an optional
`Count` after the label. A positive integer `Max` limits how many can be
pressed. At the limit, the group announces why other options are disabled.
A pressed choice can still be turned off at the limit or when its option
has `Disabled: true`. Setting `Disabled: true` on the group disables all
buttons. Options wrap as space runs out.

## Timeline

`Timeline` provides a controlled playback button, a seek slider, and optional
speed choices and event marks. Update `Value` from your playback clock and
write the callback values back to application state. The timer stays in
the application so other views can follow the same position.

This fragment belongs in a component's `Render` method with `Timeline`
imported and state initialized with `Time: 0`, `Playing: false`, and
`Speed: 1`. While `Playing` is true, advance `Time` by elapsed time
multiplied by `Speed`. Stop at `End`.

```js
return Timeline({
  Label: "Recording playback",
  Value: this.state.Time,
  End: 12,
  Playing: this.state.Playing,
  Speed: this.state.Speed,
  Speeds: [0.5, 1, 2],
  Step: 0.1,
  LargeStep: 1,
  Marks: [{ Time: 8, Label: "Worker restarted", Tone: "danger" }],
  Format: (seconds) => `${seconds.toFixed(1)} s`,
  OnSeek: (time) => this.SetState({ Time: time }),
  OnPlay: (playing) => this.SetState({ Playing: playing }),
  OnSpeed: (speed) => this.SetState({ Speed: speed })
});
```

| Option | Default | Purpose |
| --- | --- | --- |
| `Label` | Required | Accessible name for the playback controls and slider. |
| `Value` | `0` | Current position, bounded to zero through `End`. |
| `End` | Required | Finite nonnegative end position. |
| `Playing` | `false` | Whether playback is running. |
| `Speed` | `1` if offered, otherwise the first choice | Current speed. When choices are shown, use one of the given values. |
| `Speeds` | `[]` | Positive finite speed choices. An empty array hides the speed control. |
| `Step`, `LargeStep` | `0.1`, `1` | Positive seek increments for arrow keys and Page Up/Down. |
| `Marks` | `[]` | `{ Time, Label, Tone? }` entries. Use `Tone: "danger"` to emphasize an event. Marks outside the timeline are omitted. |
| `Format(time)` | `String` | Formats the position, duration, slider value text, and mark descriptions. |
| `OnSeek(time)` | None | Requests a new position when the slider is dragged or operated with the keyboard. |
| `OnPlay(playing)` | None | Requests play or pause. |
| `OnSpeed(speed)` | None | Requests a new playback speed. |
| `Key` | None | Stable identity in a changing sibling list. |

Home and End seek to either end of the slider. Seeking during playback calls
`OnPlay(false)` before `OnSeek(time)`. At the end, **Play again** calls
`OnSeek(0)` before `OnPlay(true)`. Marks give extra context through their tooltips and the slider's
description. To let a chart and the slider seek the same recording, pass
the position as [Chart](#chart)'s `Cursor` and update it in `OnPick`.

## BrowseLayout

`BrowseLayout` is a searchable list on one side and the chosen thing on the other:
guides, a game database, mail, or settings. This is the shortest useful form, with
`BrowseLayout` imported and `const html = CT.Html` in scope:

```js
${BrowseLayout({
  Label: "Guides",
  Items: [
    { Id: "start", Label: "Getting started" },
    { Id: "tree", Label: "Passive tree" }
  ],
  Content: ({ Value }) => html`<p>Guide: ${Value}</p>`
})}
```

Groups, addresses and items that load later use the same list. This fragment assumes
a parent with `router`, `LoadGroup` and `this.state.Base`:

```js
${BrowseLayout({
  Key: "bases",
  Label: "Item bases",
  SearchLabel: "Find a base",
  Items: [
    {
      Id: "boots",
      Label: "Boots",
      Href: "/items/boots",
      Count: 191,
      Items: [{ Id: "drakeskin-boots", Label: "Drakeskin Boots", Detail: "80", Href: "/items/boots/drakeskin-boots" }]
    },
    { Id: "helmets", Label: "Helmets", Href: "/items/helmets", Count: 258 }
  ],
  Value: this.state.Base,
  OnChange: (id, item) => router.Navigate(item.Href),
  OnExpand: (id) => LoadGroup(id),
  Content: BasePage(this.state.Base)
})}
```

| Option | Default | Meaning |
| --- | --- | --- |
| `Label` | Required | Name of the list, for screen readers and the narrow bar. |
| `Items` | `[]` | The list. Pass the same array while nothing in it changed; a new array is read again. |
| `Content` | Required | A view, or `({ Value, Query }) => view`. |
| `Value`, `DefaultValue` | First item | The open item. `null` means nothing is chosen. An `Id` that isn't in `Items` yet is kept. |
| `OnChange(id, item)` | None | Another item was chosen. |
| `Query`, `DefaultQuery`, `OnQueryChange(text)` | `""` | Search text. |
| `ShowSearch` | `true` | `false` leaves out the search field. |
| `SearchLabel` | `"Search"` | Visible label of the search field. |
| `EmptyLabel` | `"No matches."` | Shown and announced when nothing matches. |
| `Matches` | Built in | `(query) => Id[]`, best first, for an app with its own search. |
| `ClearOnChange` | `false` | Choosing an item clears the search. |
| `Filters` | None | A view between the search field and the list. |
| `Expanded`, `DefaultExpanded` | The groups around the open item | `Id`s of the open groups. |
| `OnExpandedChange(ids)` | None | Someone opened or closed a group outside a search. |
| `OnExpand(id)` | None | A group without its `Items` was opened. Load them and pass new `Items`. |
| `SideWidth` | `{ Min: "14rem", Max: "20rem" }` | Width of the list, as in `SplitLayout`. |
| `StackBelow` | `"48rem"` | Own width below which the narrow form is used. |
| `Narrow` | `"auto"` | `"row"`, `"panel"` or `"auto"`. |
| `Ref` | None | `(handle) => ...` receives `{ FocusSearch(), FocusContent() }` on mount, then `null` on unmount. |

Pass `Value`, `Query` or `Expanded` to control it from the parent; leave it out and the
control keeps its own state, starting from the `Default` option.

### Items

`{ Id, Label, Items?, Selectable?, Href?, Detail?, Image?, Count?, Keywords?, Disabled? }`

`Id` must be unique in the whole tree. `Items` or `Count` makes an item a group, and a
group can hold groups; the default styling indents three levels. A group can also be a
page: its label opens it and the arrow beside it opens and closes the group. Set
`Selectable: false` for a heading that only opens and closes. `Count` can be given
before the items are loaded. `Detail` is a short text at the end of the row and
takes the place of `Count`. `Image` is decorative.

`Href` renders a real link. With `OnChange`, a normal click stays in the app, and a
click with Ctrl, Cmd, Shift or the middle button is left to the browser. Without
`OnChange` the browser follows the link. Use a non-empty path or an
`http:`, `https:`, or `mailto:` address.

### Search

Every word must be in the label, the `Keywords` or the names of the groups above, in
any order: "boots drake" finds Drakeskin Boots. Groups with matches open by themselves
and return to how they were when the search is cleared. With `Matches` the list is
flat, in the order you return, and each row names its group.

### Keyboard

The list is one Tab stop. Up, Down, Home and End move through it without opening
anything. Right opens a group and then enters it; Left closes it or goes to the group
above. Enter opens the item. Escape, or Up from the first row, goes back to the search
field. There, Down goes to the first match, Enter opens the best match, and Escape
clears the search.

### Long lists and narrow screens

When more than 200 rows are open, only the rows near the visible part are in the page.
The browser's find-in-page sees those rows only. Every row has the height
`--ct-browse-row-height`, and a name that doesn't fit is shown in full on hover and
keyboard focus.

The list stays in view and scrolls by itself within the nearest scrolling container.
Choosing another item puts the content back at its top. Below `StackBelow`, `"row"`
shows the items as a wrapping row above the content, and `"panel"` shows the content
first with a bar that opens the list in a modal window. `"auto"` uses the row for up
to 8 items without groups. Escape closes the window. So does the Back button
where the browser supports that for modal dialogs, such as Chrome on Android;
elsewhere Back leaves the page.

| Need | Use |
| --- | --- |
| A handful of app pages, collapsible | `SideNavigation` |
| Commands | `MenuBar` |
| Search across pages | `SearchPanel` or `SearchDialog` |
| Pick one value in a form | `Combobox` |
| Switch between views of the same thing | `Tabs` |
| Two columns, nothing to choose | `SplitLayout` |
| Find one of many and look at it | `BrowseLayout` |

## SettingRows

`SettingRows` draws settings as rows of label, description and control. Use it alone
in a small dialog, or with `BrowseLayout` for a settings window. `SettingItems`
turns the same sections into the list. This example assumes a parent component with
`TextSize: 100` in state, and imports `BrowseLayout`, `SettingItems`, `SettingRows`
and `Stepper`:

```js
const sections = [
  {
    Id: "appearance",
    Title: "Appearance",
    Items: [
      {
        Id: "text-size",
        Label: "Text size",
        Description: "Adjust the size of interface text.",
        Keywords: ["font", "zoom"],
        Control: Stepper({
          Label: "Text size",
          Value: this.state.TextSize,
          Min: 90,
          Max: 125,
          Step: 5,
          Format: (value) => `${value}%`,
          OnChange: (value) => this.SetState({ TextSize: value })
        })
      }
    ]
  }
];

return BrowseLayout({
  Key: "settings",
  Label: "Settings sections",
  SearchLabel: "Search settings",
  Items: SettingItems(sections),
  ClearOnChange: true,
  Content: ({ Value, Query }) => SettingRows({ Sections: sections, Value, Query })
});
```

`Sections` have `Id`, `Title`, optional `Description`, and `Items`. Each item has
`Id`, `Label`, optional `Description` and `Keywords`, and a `Control` view.
`Value` is the `Id` of the section to show and defaults to the first one. With a
`Query`, every matching row is shown under its section title. The words may be in the
row's label, description or keywords, or in the section title. When only
the rows of a section together contain all the words, each row with one of them is
shown. `EmptyLabel` defaults to `"No matching settings."`. Rows that aren't shown
stay mounted, so a half-typed value survives a search.

Give a `Stepper`, `Dropdown` or `Combobox` the same `Label` as its row when they
describe the same setting. Pass it directly as `Control`. The row shows the label
once and the field keeps its accessible name. Use different labels when the
control needs more detail, such as a “Limits” row with a “Maximum” field.

## Dialog

The parent controls `Open`. Use a small dialog for a confirmation and a larger
one for a form. The title and actions stay visible as the content scrolls.

```js
${Dialog({
  Open: this.state.IsDialogOpen,
  Title: "Delete record",
  Size: "small",
  Content: html`<p>This cannot be undone.</p>`,
  OnClose: () => this.SetState({ IsDialogOpen: false }),
  Actions: [
    { Label: "Cancel", ClassName: "ct-button-secondary", OnClick: () => this.SetState({ IsDialogOpen: false }) },
    { Label: "Delete", OnClick: deleteRecord }
  ]
})}
```

`Dialog` uses the browser's native modal top layer. Opening moves focus inside, Tab and Shift+Tab stay among its controls, and the background is inert. Escape, Close, and a backdrop click request `OnClose`; the parent must set `Open: false`. Closing restores focus to the opener when it still exists. Content is mounted only while open and cleaned up on close or unmount.

| Size | Default width | Typical use |
| --- | --- | --- |
| `"small"` | 26rem | Confirmation |
| `"medium"` (default) | 38rem | Short form |
| `"large"` | 64rem | Settings or a table |
| `"fullscreen"` | Entire viewport | Workspace |

The first three sizes shrink to fit the screen. Set `Width` to a CSS length or
percentage to override their width. Combining `Width` with `"fullscreen"` throws
a `TypeError`. To translate the × button, set both `CloseLabel` (hover hint,
default `"Close"`) and `CloseAriaLabel` (accessible name, default `"Close dialog"`).

`Actions` is an array of `{ Label, ClassName?, Disabled?, OnClick }`
objects. `Disabled: true` disables an action without removing its label or
changing `OnClick`. For example, keep Apply disabled until a form has changes:

```js
Dialog({
  Open: this.state.IsSettingsOpen,
  Title: "Settings",
  Width: "52rem",
  Content: BrowseLayout({ /* settings options */ }),
  OnClose: () => this.SetState({ IsSettingsOpen: false }),
  Actions: [{
    Label: "Apply",
    Disabled: !this.state.HasChanges,
    OnClick: () => this.ApplySettings()
  }]
});
```

Keep related popup/notification previews inside `Content` if they must remain
usable above an open modal. Elements outside a native modal cannot be brought
above it using `z-index` alone.

## PopupWindow

```js
${PopupWindow({
  Open: this.state.IsWindowOpen,
  Position: "bottom-right",
  Title: "Build output",
  Content: html`<p class="ct-muted">Build completed.</p>`,
  OnClose: () => this.SetState({ IsWindowOpen: false })
})}
```

`PopupWindow` is non-blocking and accepts `top-left`, `top-right`, `bottom-left`, or `bottom-right` for `Position`.

It is an interactive non-modal window. Opening focuses its Close button once;
ordinary parent updates do not move focus. Tab can leave the window, and the rest
of the page stays usable. Escape while focus is inside requests `OnClose`; set
`Open: false` there. Closing returns focus to the opener if focus was still inside
the window. If the user already moved elsewhere, that focus is left alone.
Content unmounts when closed. Inside a Dialog, its Escape closes only the popup.
Use `Card` for passive output that should not receive opening focus.

## Toast

Render a stable `Toast` with `Visible: false` before it is needed so its
polite status region is present when the message is added. Keep the notice
in parent state. This fragment assumes `this.state.Notice` starts at
`null` and a parent `UndoRemoval()` method restores the removed entry.

```js
return Toast({
  Key: "notice",
  Visible: Boolean(this.state.Notice),
  Message: this.state.Notice,
  Actions: [{ Label: "Undo", OnClick: () => this.UndoRemoval() }],
  Duration: 8000,
  OnClose: () => this.SetState({ Notice: null }),
});
```

`Toast` displays in the bottom-right. Optional `Title` and `Type` add a
heading and treatment. `Actions` is an array of `{ Label, OnClick }`
buttons before Close. Action handlers decide whether to dismiss the toast.
Focus stays where it is when a toast appears. Make important actions
available elsewhere, such as Undo in a toolbar.

A positive `Duration` in milliseconds enables automatic dismissal. The
timer restarts when `Message` changes and pauses while the pointer is over
the toast or focus is inside it. Without a duration the toast stays until
dismissed. Close and expiration both call `OnClose()` and dismiss the
toast. Clear the notice in parent state there. A later `false` to `true`
transition of `Visible` can show the same message again.

## FallbackView

Use `FallbackView` when a route or expected resource is not available. CTFramework automatically shows a related error view when a component throws unexpectedly.

`Router` uses normal paths such as `/utilities`. Configure a real HTML entry or an explicit rewrite for each application page so direct links and refresh work. Keep missing assets as 404 responses. The framework's fallback renders client errors; it cannot replace a server's missing-page response. See [routing and hosting](Data-And-Services.md#routes-and-router).

```js
${FallbackView({
  Title: "Page not found",
  Message: "The requested page is not part of this application.",
  ActionLabel: "Return to dashboard",
  OnAction: () => router.Navigate("/")
})}
```
