# Data And Services

## Routes And Router

`Route(path, component)` creates a small route record. `component` can be an application view name, class, or any value your application uses to choose a view.

```js
const routes = [
  Route("/", "home"),
  Route("/settings", "settings"),
  Route("*", "not-found")
];

const router = new Router(routes);
const unsubscribe = router.Subscribe((path, route) => console.log(path, route.component));

router.Navigate("/settings");
router.Replace("/");
const activeRoute = router.Resolve();
const currentPath = router.GetCurrentPath();

unsubscribe();
router.Destroy();
```

Routes use normal URL paths such as `/settings`. Navigate and Replace update browser history without reloading the document; Back and Forward notify subscribers. Subscribe does not render the initial page, so call your page-rendering function once after subscribing.

Pages can remain JavaScript Component classes with one `index.html`. Register each path against its class using Route; Router resolves the class and notifies your application when the path changes. No separate HTML page is required.

For direct links and refresh, configure your host to serve that same `index.html` for application paths. This is a server rewrite, not another router: CTFramework still selects the page. Missing scripts and images must return 404. A JavaScript fallback cannot repair a server's missing-page response.

For an application hosted at `/guide/`, keep route records relative to that application:

```js
const router = new Router(routes, { BasePath: "/guide" });
router.Navigate("/settings"); // URL: /guide/settings
```

Static helpers:

```js
Router.NormalizePath("settings/"); // "/settings"
Router.NormalizePath("/settings?tab=profile#details"); // "/settings"
```

BasePath defaults to `/`. GetCurrentPath returns the route without that prefix, or null outside its boundary. Resolve tries literal paths first, then named-parameter routes in registration order, then the `*` fallback. It returns the original route record, or null if nothing matches and no fallback is registered.

Use exactly `*` for the fallback route path, without a leading slash, whitespace, query string, or fragment. Other spellings of this root fallback throw TypeError when routes are resolved.

Query strings and ordinary section fragments are preserved by navigation but ignored for matching. Read them using the browser's URL APIs. Pass application paths, not external URLs or fragment-only navigation. Use native anchors for ordinary section links.

### Named Parameters

Use `:Name` for one required path segment. GetParameters returns the decoded values for the resolved route, without navigating:

```js
const router = new Router([
  Route("/business/:Id", BusinessPage),
  Route("*", MissingPage)
]);
const parameters = router.GetParameters("/business/123"); // { Id: "123" }

const ShowPage = (path, route) => {
  CT.Mount(route.component, "#page", router.GetParameters(path));
};
const unsubscribe = router.Subscribe(ShowPage);
ShowPage(router.GetCurrentPath(), router.Resolve());
// BusinessPage reads this.props.Id. Clean up unsubscribe and router on unmount.
```

Omit the path to read the current route. Literal, unmatched, and fallback routes return `{}`. Names are case-sensitive identifiers, unique within each pattern. Multiple parameters are supported, such as `/teams/:TeamId/members/:MemberId`. Optional parameters and regular-expression patterns are not supported. Malformed encoding, empty values, decoded separators, and control characters do not match. Values are decoded once and remain untrusted input: validate business IDs and permissions in your API.

## Store

`Store` is a small shared state container. `SetState` merges an object; `ReplaceState` replaces it completely.

```js
const userStore = new Store({ User: null, IsLoading: false });

const unsubscribe = userStore.Subscribe((state) => {
  console.log(state.User);
});

userStore.SetState({ IsLoading: true });
userStore.SetState((state) => ({ IsLoading: !state.IsLoading }));
userStore.ReplaceState({ User: { Name: "Ada" }, IsLoading: false });
const state = userStore.GetState();
userStore.Notify();

unsubscribe();
userStore.Destroy();
```

## Keyboard Shortcuts

`Shortcuts.Register(list, scope = document.activeElement)` registers application
commands with one shared keyboard listener. Pass a mounted element as `scope`
when dialog descendants register before `showModal()` focuses them; the nearest
dialog ancestor owns that batch.
Import the named `Shortcuts` service from the built package or standalone
bundle. Register when the owning component mounts and call the returned removal
function when it unmounts:

```js
ComponentOnMount() {
  this._removeShortcuts = Shortcuts.Register([
    { Keys: "Mod+Alt+N", Label: "New document",
      Run: () => this.CreateDocument() },
    { Keys: "Mod+I", Label: "Import document",
      Run: () => this.ImportDocument() }
  ]);
}

ComponentOnUnmount() {
  this._removeShortcuts?.();
}
```

`Keys` uses modifiers `Mod` (Ctrl on Windows and Linux, Cmd on Mac), `Ctrl`,
`Alt`, or `Shift`, followed by one `KeyboardEvent.key` name such as `N`, `F10`,
`ArrowUp`, or `?`. Matching uses the logical `KeyboardEvent.key`, without a
physical-key fallback. Letters match regardless of case and layout shift. `Run`
receives the keyboard event and its default action is prevented. `InFields`
defaults to `false`, so an input, textarea, select, or editable element keeps
its normal typing behavior. `When: () => boolean` limits when an entry applies.
The latest matching registration takes priority. Shortcuts skips AltGraph,
repeated, and composing key events.

```js
const text = Shortcuts.Format("Mod+I");
const entries = Shortcuts.List(); // { Keys, Label, Text } for each entry
```

`Format` supplies platform display text for menu labels. `List` returns each
registered command's `Keys`, `Label`, and formatted `Text`. A shortcut
registered while focus is inside a native modal dialog belongs to that dialog.
Pass a mounted element inside the dialog as `scope` when registering before it
receives focus. While a modal is open, only its own shortcuts can run. MenuBar
registers F10 automatically. Readable development builds warn about combinations
the browser may reserve.

## Create Search Index

Use the named `CreateSearchIndex(entries, options?)` export to search local
data. Build the index when the entries are available and recreate it when
they change. Pass `(query) => index.Find(query)` to
[SearchPanel](Components.md#searchpanel) or [SearchDialog](Components.md#searchdialog).

```js
import { CreateSearchIndex } from "@coettools/ctframework";

const index = CreateSearchIndex([
  {
    Id: "movement",
    Label: "Movement speed",
    Href: "/guides/movement",
    Group: "guides",
    Keywords: ["running", "walking"],
    Text: "Movement changes when you switch terrain."
  }
], {
  Groups: [{ Id: "guides", Label: "Guides" }],
  Synonyms: { ms: "movement speed" },
  MaxPerGroup: 5
});

const groups = index.Find("ms");
```

Entries require `Id`, `Label`, `Href`, and `Group`. IDs are unique across the
index. Optional `Keywords` takes a string or an array of strings, `Text`
adds searchable content, and a finite `Boost` adjusts ordering within a
match rank. `Description` and `Image` can appear in the result row.

| Option | Default | Purpose |
| --- | --- | --- |
| `Groups` | `[]` | `{ Id, Label }` records naming groups and setting their tie order. Other group IDs are used as labels. |
| `Synonyms` | `{}` | Whole-word replacements tried alongside the original query. |
| `MaxPerGroup` | `5` | Positive integer cap on the items returned per group. |

`Find(query)` returns `{ Id, Label, Total, Items }` groups starting with the
group that has the best-ranked result. `Total` counts matches before the cap.
Matching ignores case and accents. Results rank by exact label, label prefix,
label word prefixes, label or keyword substring, then body text. If there are
no matches in the first four ranks, typo matches can follow text matches. Typo
matching allows one edit for words with four to seven letters and two edits for
longer words, including a swap of adjacent letters.

## HttpClient

`HttpClient` is a thin `fetch` wrapper. Plain object request bodies become JSON and receive `Content-Type: application/json`; `FormData`, `Blob`, `URLSearchParams`, and binary bodies are left intact.

Arrays also become JSON. This happens even when you supply a content type yourself; your explicit header is preserved. For a non-JSON encoding, provide an already encoded string or native fetch body. Typed arrays, `DataView`, buffers, and streams are passed through without JSON conversion.

Headers accept plain objects, native `Headers`, or `[name, value]` pairs. Request headers override client defaults case-insensitively:

```js
await httpClient.Post("/users", { Name: "Ada" }, {
  headers: new Headers({ "content-type": "application/json" })
});
```

```js
const httpClient = new HttpClient({
  baseUrl: "/api",
  headers: { Authorization: "Bearer token" }
});

const statusResponse = await httpClient.Get("/status");
const status = await statusResponse.json();

await httpClient.Post("/users", { Name: "Ada" });
await httpClient.Put("/users/42", { Name: "Grace" });
await httpClient.Patch("/users/42", { IsActive: true });
await httpClient.Delete("/users/42");

await httpClient.Request("/reports", {
  method: "GET",
  headers: { Accept: "text/csv" }
});
```

Pass standard fetch options as the final method argument:

```js
await httpClient.Post("/users", { Name: "Ada" }, { signal: abortController.signal });
```

## Form Values

`GetFormValues(formElement)` returns a plain object from named form controls. Repeated fields become arrays.

All field names are own properties, including `constructor` and `__proto__`. Files stay `File` objects; use `FormData` directly when uploading a form.

```js
const HandleSubmit = (event) => {
  event.preventDefault();
  const values = GetFormValues(event.currentTarget);
  console.log(values.Name, values.Roles);
};

const view = html`
  <form ${CT.On("submit", HandleSubmit)}>
    <input name="Name">
    <label><input type="checkbox" name="Roles" value="Admin"> Admin</label>
    <label><input type="checkbox" name="Roles" value="Editor"> Editor</label>
    <button>Save</button>
  </form>
`;
```

## Guid And Validation

`Guid()` creates a version-4 UUID using the browser's cryptographic random source (`randomUUID`, or `getRandomValues` where needed). It requires Web Crypto and never falls back to `Math.random`. Use it for identifiers, not as a replacement for authentication or server-side authorization.

```js
const id = Guid();

const IsValidName = (name) => {
  return Required(name) && MaxLength(name, 80);
};

if (!IsValidName(values.Name)) {
  console.log("A name is required and cannot exceed 80 characters.");
}
```

`Required(value)` rejects null, undefined, empty strings, and whitespace. `MaxLength(value, length)` returns `true` when the supplied value has at most `length` characters.
