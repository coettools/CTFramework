import CT, { Accordion, Card, Component, DataTable, Dropdown, ReorderableList, SideNavigation, Stepper, Toast } from "../../../dist/ctframework.bundle.min.js";

const html = CT.Html;
const result = document.querySelector("#result");
const host = document.querySelector("#app");
const Find = (selector) => host.querySelector(selector);
const All = (selector) => [...host.querySelectorAll(selector)];
const Wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const Settle = async () => {
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
};

let passed = 0;
const Assert = (condition, message) => {
  if (!condition) throw new Error(message);
  passed++;
};

class Fixture extends Component {
  Render() {
    return html`<div>${this.props.View(this.state)}</div>`;
  }
}

const Mount = async (View) => {
  const app = new Fixture({ View });
  CT.Mount(app, host);
  await Settle();

  return async (state) => {
    app.SetState(state);
    await Settle();
  };
};

const CheckTable = async () => {
  const activated = [];
  const sorts = [];
  const data = [2, 1, 3].map((id) => ({ Id: id, Effect: "Raises armour and evasion while moving through a group of enemies.", Source: "Boots" }));
  const columns = [
    { Key: "Id", Title: "Tier", Width: "5rem", Sortable: true, RowHeader: true },
    { Key: "Effect", MinWidth: "10rem", Render: (row) => html`<div><span>${row.Effect}</span> <button type="button">Edit</button> <a href="#app">View</a></div>` },
    { Key: "Source", Width: "16rem", Priority: 2 },
  ];
  const Update = await Mount((state) =>
    DataTable({
      Key: "tiers",
      Label: "Armour tiers",
      Data: data,
      Columns: columns,
      Narrow: "fold",
      ShowSearch: false,
      PageSize: 2,
      Pager: "auto",
      CurrentRow: 2,
      OnRowActivate: (row) => activated.push(row),
      Unsort: true,
      OnSortChange: (sort) => sorts.push(sort),
      ...state,
    }),
  );

  const box = Find(".ct-data-table-scroll");
  const [first, second] = All("tbody tr");
  const disclosure = first.querySelector("[aria-expanded]");
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const folded = box.clientWidth < 31 * rem;
  Assert(Boolean(disclosure) === folded && box.scrollWidth <= box.clientWidth + 1, "Columns should fit the table without horizontal scrolling.");
  Assert(Find("footer") && first.matches('[aria-current="true"]'), "Expected two pages and tier 2 marked current.");
  if (folded) {
    Assert(first.querySelector("span").getClientRects().length > 1, "The effect should wrap.");
    disclosure.click();
    await Settle();
    Assert(Find("dd")?.textContent === "Boots", "The folded source should open below the row.");
  }

  first.querySelector("button").click();
  first.querySelector("a").click();
  second.cells[0].click();
  first.focus();
  first.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  Assert(activated.length === 2 && activated[0] === data[1] && activated[1] === data[0], "Only cell click and row Enter should activate records.");

  await Update({ CurrentRow: 1 });
  Assert(document.activeElement === first && Find('[aria-current="true"]') === second && !first.hasAttribute("aria-current"), "Moving the marker replaced a row or lost focus.");
  await Update({ CurrentRow: 3 });
  Assert(!Find("[aria-current]"), "An off-page record left a stale marker.");
  Find("footer button:last-child").click();
  await Settle();
  Assert(Find('[aria-current="true"] th')?.textContent === "3", "The next page should show the current record.");

  await Update({ PageSize: 3 });
  Assert(!Find("footer"), "Auto pager should disappear on one page.");
  for (const [direction, order] of [
    ["ascending", "123"],
    ["descending", "321"],
    [null, "213"],
  ]) {
    Find("thead button").click();
    await Settle();
    const sort = sorts.at(-1);
    Assert(direction === null ? sort === null : sort?.Key === "Id" && sort.Direction === direction, `Unexpected sort callback for ${order}.`);
    Assert(
      All("tbody th")
        .map((cell) => cell.textContent)
        .join("") === order,
      `Expected tier order ${order}.`,
    );
  }
};

const CheckAccordion = async () => {
  const aside = "Current settings for the selected character and all equipped items. ".repeat(4).trim();
  let requested;
  const Update = await Mount(({ OpenIds = ["a"] }) =>
    Accordion({
      Key: "sections",
      Multiple: true,
      HeadingLevel: 2,
      OpenIds,
      OnOpenChange: (ids) => {
        requested = ids;
      },
      Items: [
        { Id: "a", Title: "Items", Content: "Boots" },
        { Id: "b", Title: "Stats", Aside: aside, Content: "Armour" },
      ],
    }),
  );

  const [items, stats] = All("h2 button");
  const summary = stats.querySelector(".ct-accordion-aside");
  const panel = document.getElementById(stats.getAttribute("aria-controls"));
  Assert(summary.textContent === aside && summary.scrollWidth > summary.clientWidth && getComputedStyle(summary).textOverflow === "ellipsis", "Long summary should stay inside the trigger and truncate.");
  stats.click();
  await Settle();
  Assert(requested.join() === "a,b" && panel.hidden, "Opening should wait for the parent and retain the first item.");
  items.focus();
  await Update({ OpenIds: requested });
  Assert(!panel.hidden && document.activeElement === items && items.getAttribute("aria-expanded") === "true", "Opening a second panel changed focus or closed the first.");
  stats.click();
  await Settle();
  Assert(requested.join() === "a" && !panel.hidden, "Closing should wait for the parent.");
  await Update({ OpenIds: requested });
  Assert(panel.isConnected && panel.hidden && panel.textContent.includes("Armour"), "The closed panel should stay mounted.");
};

const CheckCards = async () => {
  const variants = ["", "ct-button-secondary", "ct-button-success"];
  await Mount(
    () =>
      html`<section>
        <div class="cards">
          ${variants.map((variant, index) =>
            Card({
              Media: html`<canvas width="160" height="64" aria-hidden="true"></canvas>`,
              Title: ["Plan", "Test", "Read"][index],
              Content: html`<p>${"One more step. ".repeat(1 + index * 4)}</p>`,
              Footer: html`<a href="#app" ${CT.Attr("className", `ct-button ${variant}`)}>Open</a>`,
            }),
          )}
        </div>
        ${variants.map((variant) => html`<button type="button" ${CT.Attr("className", variant)}>Open</button>`)}
      </section>`,
  );

  const footers = All("footer");
  const buttons = All("button");
  Assert(footers.length === 3 && footers[0].offsetHeight > 0, "Expected three card footers.");
  const bounds = footers[0].getBoundingClientRect();
  for (const [index, footer] of footers.entries()) {
    const card = footer.parentElement;
    const canvas = card.querySelector(":scope > .ct-card-media:first-child > canvas");
    const rect = footer.getBoundingClientRect();
    Assert(canvas?.clientWidth === card.clientWidth && canvas.clientHeight > 0, "Media should fill the top of each card.");
    Assert(Math.abs(rect.top - bounds.top) < 1 && rect.height === bounds.height, "Card footers should line up and have equal heights.");

    const link = footer.querySelector("a.ct-button[href]:not([role])");
    const style = getComputedStyle(link);
    const native = getComputedStyle(buttons[index]);
    Assert(style.height === native.height && style.padding === native.padding && style.color === native.color && style.textDecorationLine === "none", "Link should match its button and have no underline.");
  }
};

const CheckNavigation = async () => {
  const items = [
    { Id: 1, Label: "Boots", Group: "Gear" },
    { Id: 2, Label: "Overview" },
    { Id: 3, Label: "Run", Group: "Tests" },
    { Id: 4, Label: "Gloves", Group: "Gear" },
  ];
  let destination;
  let added = 0;
  const Update = await Mount(({ ActiveId = 2 }) =>
    SideNavigation({
      Title: "Chapters",
      ActiveId,
      Items: items,
      IsWithin: true,
      Collapsible: false,
      Narrow: "select",
      Actions: html`<button type="button" id="add" ${CT.On("click", () => added++)}>Add</button>`,
      OnNavigate: (item) => {
        destination = item;
      },
    }),
  );

  const select = Find("nav select");
  const action = Find("#add");
  const narrow = matchMedia("(max-width: 42rem)").matches;
  const buttons = All("nav button");
  Assert(!Find(".ct-side-navigation-toggle") && buttons.map((button) => button.textContent.trim()).join() === "Overview,Add,Boots,Gloves,Run", "Unexpected toggle, action or group order.");
  Assert(select.offsetWidth > 0 === narrow && buttons.filter((button) => button.offsetWidth).length === (narrow ? 1 : 5), "Wrong navigation mode for the viewport.");
  Assert(action.offsetWidth && !action.hasAttribute("aria-current") && buttons[0].matches('[aria-current="true"]'), "Expected a visible, independent action and current overview.");
  action.click();
  Assert(added === 1 && !destination, "The action should run once without navigating.");

  if (narrow) {
    Assert(
      select.getAttribute("aria-label") === "Chapters" &&
        select.value === "2" &&
        All("optgroup")
          .map((group) => group.label)
          .join() === "Gear,Tests",
      "Missing select label, current option or groups.",
    );
    select.value = "4";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  } else {
    Assert(
      All("nav p")
        .map((heading) => heading.textContent)
        .join() === "Gear,Tests",
      "Expected plain group headings in first-seen order.",
    );
    buttons[3].click();
  }

  Assert(destination === items[3], "Navigation should return the original grouped item.");
  await Update({ ActiveId: destination.Id });
  Assert(Find('[aria-current="true"]').textContent.trim() === "Gloves" && Find("nav select").value === "4", "The active chapter did not follow the parent.");
};

const CheckLabels = async () => {
  await Mount(
    () =>
      html`<section>
        ${Stepper({ Label: "Minimum level", Value: 10, Min: 1, Max: 20, HideLabel: true })} ${Dropdown({ Label: "Level rule", Options: ["At least", "At most"], Value: "At least", Placeholder: null, HideLabel: true })}
      </section>`,
  );

  for (const [field, caption, text] of [
    [Find('[role="spinbutton"]'), Find(".ct-stepper-label"), "Minimum level"],
    [Find("select"), Find(".ct-dropdown-label"), "Level rule"],
  ]) {
    Assert(field.labels[0].contains(caption) && caption.textContent === text && !caption.closest('[aria-hidden="true"]'), `Missing associated label for ${text}.`);
    Assert(caption.offsetWidth === 1 && caption.offsetHeight === 1 && getComputedStyle(caption).clipPath !== "none", `${text} should be visually hidden.`);
  }

  Assert(Find(".ct-stepper-control").offsetWidth === host.clientWidth, "Stepper should fill its available width.");
  Assert(Find("select").options.length === 2, "Dropdown should omit the placeholder.");
};

const CheckToast = async () => {
  const duration = 400;
  let undone = 0;
  let closed = 0;
  const Update = await Mount(
    ({ Message }) =>
      html`<section>
        <button type="button" id="remove">Remove</button>
        ${Toast({
          Key: "notice",
          Visible: Boolean(Message),
          Message,
          Duration: duration,
          Actions: [{ Label: "Undo", OnClick: () => undone++ }],
          OnClose: () => closed++,
        })}
      </section>`,
  );

  const origin = Find("#remove");
  const status = Find('[role="status"][aria-live="polite"]');
  Assert(status && !status.textContent.trim(), "A polite status region should exist before the first message.");
  origin.focus();
  await Update({ Message: "Chapter removed" });
  Assert(document.activeElement === origin && status.textContent.includes("Chapter removed"), "Showing a toast stole focus or replaced the status region.");
  await Wait(duration * 0.6);
  await Update({ Message: "Step removed" });
  await Wait(duration * 0.6);
  Assert(!closed && status.textContent.includes("Step removed"), "The previous timer dismissed the replacement message.");

  const toast = Find(".ct-toast");
  const [undo, close] = All(".ct-toast button");
  Assert(undo.textContent === "Undo" && close.getAttribute("aria-label") === "Close notification" && toast.scrollWidth <= toast.clientWidth, "Expected Undo before Close with both buttons fitting.");
  toast.dispatchEvent(new PointerEvent("pointerenter"));
  await Wait(duration + 50);
  Assert(!closed, "The timer ran while hovered.");
  undo.focus();
  undo.click();
  toast.dispatchEvent(new PointerEvent("pointerleave"));
  await Wait(duration + 50);
  Assert(undone === 1 && !closed && document.activeElement === undo, "Undo or the focused timer dismissed the toast.");
  origin.focus();
  await Wait(duration + 50);
  await Settle();
  Assert(closed === 1 && status.isConnected && !status.textContent.trim() && !Find(".ct-toast"), "The resumed timer should close once and leave an empty live region.");
};

const CheckOrder = async () => {
  const items = ["Tea", "Coffee", "Water"].map((Label, Id) => ({ Id, Label, Content: html`<input ${CT.Attr("aria-label", Label)} />` }));
  const moves = [];
  const Update = await Mount(({ Items = items, Disabled }) =>
    SideNavigation({
      Collapsible: false,
      Actions: Card({
        Content: ReorderableList({ Label: "Drinks", Items, Disabled, OnMove: (id, to) => moves.push([id, to]) }),
      }),
    }),
  );
  const handle = Find(".ct-reorderable-handle");
  const input = Find("input");
  input.value = "Draft";
  const Key = (key) => handle.dispatchEvent(new KeyboardEvent("keydown", { key, cancelable: true, bubbles: true }));
  handle.focus();
  Key(" ");
  Key("End");
  Key("Escape");
  Assert(!moves.length && !Find("[data-placement]"), "Cancel should remove the destination without a callback.");
  Key("Enter");
  Key("ArrowDown");
  Key(" ");
  await Settle();
  Assert(JSON.stringify(moves) === "[[0,1]]", "Expected a single request with the row ID and final index.");
  Assert(handle === Find(".ct-reorderable-handle") && document.activeElement === handle, "Refused request changed order or focus.");
  Assert(Find(".ct-reorderable-status").textContent.includes("stayed"), "Refused move announced as accepted.");
  await Update({ Items: [items[1], items[0], items[2]] });
  Assert(All("input")[1] === input && input.value === "Draft", "Moved editor lost its draft.");
  await Update({ Disabled: true });
  Assert(All(".ct-reorderable-handle").every((button) => button.disabled) && !input.disabled, "Disabled list must only lock reordering.");
  await Update({ Items: [items[0]] });
  Assert(!Find(".ct-reorderable-handle") && input.isConnected, "Single row lost its editor or kept a handle.");
};

const checks = { DataTable: CheckTable, Accordion: CheckAccordion, Card: CheckCards, SideNavigation: CheckNavigation, HideLabel: CheckLabels, Toast: CheckToast, ReorderableList: CheckOrder };

try {
  for (const [name, Check] of Object.entries(checks)) {
    result.textContent = `${name} at ${innerWidth}px.`;
    await Check();
    Assert(document.documentElement.scrollWidth <= document.documentElement.clientWidth, "The page overflows horizontally.");
  }

  result.textContent = `PASS — ${passed} assertions at ${innerWidth}px. ${Object.keys(checks).join(", ")}.`;
} finally {
  CT.Unmount(host);
}
