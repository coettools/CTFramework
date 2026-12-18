# CTFramework API

This is the compact public API index. For copy-ready individual examples, use the [CTFramework Guide](Guide.md). Component-specific options are in [Components.md](Components.md), and default CSS and overrides are in [Styling.md](Styling.md).

The package-name import below needs module tooling that resolves `@coettools/ctframework`. In a plain browser module, import the built standalone bundle by a relative path instead; see [Getting Started](Getting-Started.md#use-the-standalone-bundle).

```js
import CT, {
  Accordion,
  Alert,
  ApplicationLayout,
  Badge,
  BrowseLayout,
  Card,
  Chart,
  CodeBlock,
  Combobox,
  Component,
  CreateSearchIndex,
  DataTable,
  Dialog,
  Dropdown,
  FallbackView,
  GetFormValues,
  Guid,
  HttpClient,
  ImageCarousel,
  MenuBar,
  MaxLength,
  Meter,
  PanZoomView,
  Popover,
  PopoverFor,
  ReorderableList,
  SegmentedControl,
  SuggestingTextArea,
  Switch,
  TabLinks,
  ToggleGroup,
  PopupWindow,
  Required,
  Route,
  Router,
  SearchDialog,
  SearchPanel,
  SettingItems,
  SettingRows,
  SideNavigation,
  Shortcuts,
  SplitLayout,
  Stepper,
  Steps,
  Store,
  Tabs,
  Timeline,
  Toast,
  Tooltip,
  Video
} from "@coettools/ctframework";
```

## CT

`CT` is the default export. It provides document readiness, direct DOM selection, templates, event markers, dynamic attributes, and mounting.

| API | Purpose |
| --- | --- |
| `CT(callback)` | Runs `callback` once the document is ready. |
| `CT(selector, scope?)` | Returns a chainable DOM selection. |
| `CT.Ready(callback)` | Explicit form of `CT(callback)`. |
| `CT.Start({ App, Target?, Props? })` | Waits for the document, mounts an application class, and handles startup failures. Returns a promise of the root/fallback DOM node, or null when no fallback can be displayed. Target defaults to #app. |
| `CT.View({ Component, Props?, Key? })` | Describes a managed child component for a template or layout. Pass the component class, not an instance. Key identifies the child in a changing list. |
| `CT.CreateSelection(target, scope?)` | Explicit selection helper; accepts a selector, DOM node, or iterable of nodes. |
| `CT.Html` | Tagged template function for component markup. One root element is required; detached SVG child roots such as `g` and `circle` receive the SVG namespace. |
| `CT.On(eventType, handler)` | Adds a supported event marker inside an HTML start tag. Includes pointer enter and leave events, `focus` and `blur` through `focusin` and `focusout`, and non-bubbling `load` and `error`. An image result that arrives before binding is replayed once. See [the event list and image example](Html-And-Dom.md#events-cton). |
| `CT.Attr(name, value)` | Adds a dynamic attribute or property marker inside an HTML start tag. Do not quote a marker inside an attribute value. |
| `CT.Mount(component, target, props?)` | Renders a `Component` subclass or instance into an element or selector. Return CT views from the component's `Render` method. |
| `CT.Unmount(target)` | Removes a mounted component and runs its unmount lifecycle. |

```js
const html = CT.Html;

return html`
  <button
    ${CT.Attr("className", isReady ? "ready" : "waiting")}
    ${CT.On("click", Save)}
  >Save</button>
`;
```

Selections provide `Get`, `Each`, `Find`, `On`, `Attr`, `Data`, `Css`, `Html`, `Text`, `AddClass`, `RemoveClass`, `ToggleClass`, `HasClass`, and `Remove`.

## Component

Extend `Component` for stateful UI. `constructor` and `Render` are the normal places for component setup and markup. `SetState` changes state immediately and schedules affected DOM updates for an animation frame. Object updates merge at the top level; a callback receives a shallow copy of current state as its first argument and current props as its second. A callback returning `null` or `undefined` cancels that update.

| Method | Purpose |
| --- | --- |
| `SetState(newState)` | Merges an object or applies a state callback; returns `undefined`. |
| `ForceUpdate()` | Schedules a component render without changing state. |
| `ShouldComponentUpdate(nextProps, nextState)` | Return `false` to skip an update. |
| `Render()` | Required. Returns CT markup. |
| `ComponentOnMount()` | Runs after the component enters the DOM. |
| `ComponentOnUpdate(previousProps, previousState)` | Runs after an update. |
| `ComponentOnUnmount()` | Runs before removal. |
| `ComponentOnCatch(error, info)` | Receives the full failure before CTFramework shows a generic fallback without the raw error message. |

Use one root element in every `CT.Html` template. Dynamic content may be nested anywhere inside that root, including table cells. Use `CT.On` and `CT.Attr` only in start tags; an event marker in content is invalid. A bare `class` attribute uses native HTML spelling, while `CT.Attr("className", value)` maps to that same attribute.

CTFramework updates dynamic slots in place. An unchanged `value` or `checked` binding does not overwrite an edit on an unrelated update; a changed bound value is applied. Record edits in state through `input` or `change` handlers when state should remain the source of truth. See [HTML And DOM](Html-And-Dom.md#dynamic-attributes-ctattr).

## Router And Route

`Route(path, component)` creates a route entry. `Router` manages the current route and browser navigation.

```js
const router = new Router([
  Route("/", "home"),
  Route("/utilities", "utilities"),
  Route("*", "not-found")
]);

router.Subscribe((currentPath, route) => {
  console.log(currentPath, route);
});

router.Navigate("/utilities");
```

`Router` uses normal URL paths and browser history. Pages remain JavaScript classes: one `index.html` can load the whole application. Configure the host to serve that entry for application paths; CTFramework resolves the page class. Missing assets must still return 404. Use BasePath only when hosting the application in a subfolder:

```js
const router = new Router(routes, { BasePath: "/guide" });
router.Navigate("/utilities"); // /guide/utilities
```

| Method | Purpose |
| --- | --- |
| `Navigate(path)` | Adds a browser history entry and notifies subscribers. |
| `Replace(path)` | Replaces the current browser history entry. |
| `Resolve(path?)` | Returns the original route record: literal first, named parameters next, the exact `*` fallback last. Returns null without a match or fallback. Alternate root fallback spellings throw TypeError. |
| `GetParameters(path?)` | Returns decoded named values such as `{ Id: "123" }` for `/business/:Id`; otherwise `{}`. |
| `Subscribe(listener)` | Registers a listener and returns an unsubscribe function. |
| `Notify()` | Notifies subscribers using the stored current path and resolved route, without navigating. |
| `Destroy()` | Removes browser listeners and subscriptions. |
| `GetCurrentPath()` | Returns the normalized route without BasePath, or null outside that base. |
| `Router.NormalizePath(path)` | Returns the normalized pathname; ignores query strings and fragments for matching. |

BasePath defaults to `/`. Navigation preserves query strings and ordinary section fragments, rejects external/fragment-only destinations, and notifies on Back/Forward. See [Data And Services](Data-And-Services.md) for hosting and initial rendering.

## Store

`Store` is a small shared-state container.

```js
const store = new Store({ count: 0 });

const unsubscribe = store.Subscribe((state) => console.log(state.count));
store.SetState((state) => ({ count: state.count + 1 }));
unsubscribe();
```

| Method | Purpose |
| --- | --- |
| `GetState()` | Returns the current state object. |
| `SetState(newState)` | Merges an object or applies a callback result. |
| `ReplaceState(newState)` | Replaces the complete state object. |
| `Subscribe(listener)` | Registers a listener and returns an unsubscribe function. |
| `Notify()` | Notifies current subscribers with the latest state. |
| `Destroy()` | Removes all listeners. |

## Shortcuts

`Shortcuts.Register(list, scope = document.activeElement)` installs commands and
returns a removal function. The optional `scope` is a mounted element; its
nearest native dialog ancestor owns the batch even if it registers before the
dialog receives focus. Entries use `Keys`, `Label`, `Run(event)`, optional
`InFields` (default `false`), and optional `When()`. Later matching entries win.
Logical `KeyboardEvent.key` names are used; AltGraph, repeated, and composing
events are ignored. An open modal suppresses outside registrations, and its
own registrations only run there.

`Shortcuts.Format(keys)` returns platform display text. `Shortcuts.List()`
returns registered `{ Keys, Label, Text }` entries for a help view. Register in
`ComponentOnMount` and remove in `ComponentOnUnmount`; see
[Keyboard Shortcuts](Data-And-Services.md#keyboard-shortcuts). `MenuBar` owns bare
F10 activation itself.

## HttpClient

`HttpClient` is a thin wrapper around `fetch` with JSON and header handling.

```js
const httpClient = new HttpClient({
  baseUrl: "/api",
  headers: { Authorization: "Bearer token" }
});
const response = await httpClient.Get("/status");
const status = await response.json();
```

| Method | Purpose |
| --- | --- |
| `Request(path, options?)` | Sends a custom fetch request. |
| `Get(path, options?)` | Sends a GET request. |
| `Post(path, body, options?)` | Sends a POST request. |
| `Put(path, body, options?)` | Sends a PUT request. |
| `Patch(path, body, options?)` | Sends a PATCH request. |
| `Delete(path, options?)` | Sends a DELETE request. |

The constructor accepts `baseUrl` and `headers`. Pass a request options object as the final argument when needed. `FormData` bodies remain unchanged; plain object bodies are serialized as JSON.

## Utilities

| API | Purpose |
| --- | --- |
| `CreateSearchIndex(entries, options?)` | Builds a local index with a `Find(query)` method. See [ranking and result groups](Data-And-Services.md#create-search-index). |
| `GetFormValues(form)` | Returns a plain object from a form’s named fields. |
| `Guid()` | Returns a version-4 GUID. |
| `Required(value)` | Returns `true` when a value is not null, undefined, empty, or whitespace. |
| `MaxLength(value, length)` | Returns `true` when a value does not exceed `length`. |

```js
const values = GetFormValues(event.target);

if (!Required(values.name) || !MaxLength(values.name, 80)) {
  return;
}

const requestId = Guid();
```

## Components

`ApplicationLayout`, `Accordion`, `Alert`, `Badge`, `BrowseLayout`, `Card`, `Chart`, `CodeBlock`, `Combobox`, `DataTable`, `Dialog`, `Dropdown`, `FallbackView`, `ImageCarousel`, `MenuBar`, `Meter`, `PanZoomView`, `Popover`, `PopoverFor`, `ReorderableList`, `SegmentedControl`, `SuggestingTextArea`, `Switch`, `TabLinks`, `ToggleGroup`, `PopupWindow`, `SearchDialog`, `SearchPanel`, `SettingRows`, `SideNavigation`, `SplitLayout`, `Stepper`, `Steps`, `Tabs`, `Timeline`, `Toast`, `Tooltip`, and `Video` are documented in [Components.md](Components.md).
