// Checks BrowseLayout with real keys and clicks in headless Edge or Chrome. Playwright is not a dependency of CTFramework:
// PLAYWRIGHT=<folder of an installed playwright> node tests/browser/browse-layout/Check.js [--source]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { CreateTestServer } from "../../../scripts/ServeTests.js";

const { chromium } = createRequire(pathToFileURL(path.join(process.env.PLAYWRIGHT ?? ".", "index.js")))(process.env.PLAYWRIGHT ?? "playwright");
const source = process.argv.includes("--source") ? "&source" : "";
const server = CreateTestServer();
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = `http://127.0.0.1:${server.address().port}/tests/browser/browse-layout/`;
const browser = await chromium.launch({ channel: "msedge", headless: true });
let failed = 0;

const Check = async (name, { View = "database", Width = 1920, Height = 1080, Touch = false, Extra = "" }, run) => {
  const context = await browser.newContext({ viewport: { width: Width, height: Height }, hasTouch: Touch, isMobile: Touch });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("Failed to load resource")) errors.push(message.text());
  });
  page.setDefaultTimeout(5000);

  const tools = {
    page,
    field: page.locator(".ct-browse-search input"),
    Focused: () => page.evaluate(() => document.activeElement.querySelector(".ct-browse-text")?.textContent ?? document.activeElement.getAttribute("aria-label") ?? document.activeElement.type ?? document.activeElement.tagName),
    Labels: () => page.evaluate(() => [...document.querySelectorAll(".ct-browse-list .ct-browse-text")].map((text) => text.textContent)),
    Calls: () => page.evaluate(() => window.calls.splice(0)),
    Settle: () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 20))))),
    async Press(...keys) {
      for (const key of keys) {
        await page.keyboard.press(key);
        await tools.Settle();
      }
    },
    Row: (label) => page.locator(".ct-browse-label", { has: page.getByText(label, { exact: true }) }),
  };

  try {
    await page.goto(`${address}?view=${View}${Extra}${source}`);
    await page.locator(".ct-browse-layout").waitFor();
    await page.waitForTimeout(250);
    await run(tools);
    assert.deepEqual(errors, []);
    console.log(`ok - ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAILED - ${name}\n${error.stack}\n${errors.join("\n")}`);
  } finally {
    await context.close();
  }
};

await Check("the open item is scrolled into view with its groups open, and the page stays where it is", {}, async ({ page, Labels }) => {
  assert.ok((await Labels()).includes("Granite Shield 31"));
  const place = await page.evaluate(() => {
    const row = document.querySelector("[aria-current]").getBoundingClientRect();
    const list = document.querySelector(".ct-browse-list").getBoundingClientRect();

    return { inside: row.top >= list.top && row.bottom <= list.bottom + 1, page: scrollY, current: document.querySelector("[aria-current]").getAttribute("aria-current") };
  });
  assert.deepEqual(place, { inside: true, page: 0, current: "page" });
});

await Check("the list is one Tab stop between the search field, the filters and the content", { View: "database" }, async ({ page, Press, Focused }) => {
  await page.evaluate(() => document.activeElement.blur());
  const stops = [];
  for (let index = 0; index < 4; index++) {
    await Press("Tab");
    stops.push(await Focused());
  }

  assert.deepEqual(stops, ["search", "button", "Granite Shield 31", "Draft"]);
});

await Check("every key in the search field and the list does what the spec says", { View: "lazy" }, async ({ field, Press, Focused, Calls, Labels }) => {
  await field.focus();
  await Press("ArrowDown");
  assert.equal(await Focused(), "Loaded");
  await Press("ArrowRight");
  assert.deepEqual(await Labels(), ["Loaded", "One", "Heading only", "Later"]);
  assert.equal(await Focused(), "Loaded");
  await Press("ArrowRight");
  assert.equal(await Focused(), "One");
  await Press("ArrowDown", "ArrowDown");
  assert.equal(await Focused(), "Later");
  assert.deepEqual(await Calls(), [["expanded", ["loaded"]]], "Moving the focus opens nothing");
  await Press("Home");
  assert.equal(await Focused(), "Loaded");
  await Press("ArrowDown", "ArrowLeft");
  assert.equal(await Focused(), "Loaded");
  await Press("ArrowLeft");
  assert.deepEqual(await Labels(), ["Loaded", "Heading only", "Later"]);
  await Press("End");
  assert.equal(await Focused(), "Later");
  await Press("ArrowDown");
  assert.equal(await Focused(), "Later");
  await Press("Enter");
  assert.deepEqual(
    (await Calls()).filter(([name]) => name === "change"),
    [["change", "later", "later"]],
  );
  assert.equal(await Focused(), "Later", "Focus stays in the list after a choice");
  await Press("Home", "ArrowUp");
  assert.equal(await Focused(), "search");
  await Press("ArrowDown", "Escape");
  assert.equal(await Focused(), "search");
  await field.pressSequentially("two");
  await Press("ArrowDown");
  assert.equal(await Focused(), "Two", "ArrowDown goes to the first match, past its group");
  await Press("Escape", "Escape");
  assert.equal(await field.inputValue(), "");
  await field.pressSequentially("ne");
  await Press("Enter");
  assert.deepEqual(
    (await Calls()).filter(([name]) => name === "change"),
    [["change", "one", "one"]],
  );
});

await Check("a heading only opens and closes; a group is loaded when it is opened", { View: "lazy" }, async ({ page, Row, Settle, Calls, Labels }) => {
  await Row("Heading only").click();
  await Settle();
  assert.deepEqual(await Labels(), ["Loaded", "Heading only", "Two", "Later"]);
  await page.locator(".ct-browse-toggle").last().click();
  await Settle();
  assert.deepEqual(await Calls(), [
    ["expanded", ["heading"]],
    ["expanded", ["heading", "later"]],
    ["expand", "later"],
  ]);
  assert.equal(await page.locator("[aria-busy=true]").count(), 1);
  await page.evaluate(() => window.example.SetState({ Loaded: true }));
  await Settle();
  assert.deepEqual(await Labels(), ["Loaded", "Heading only", "Two", "Later", "Three", "Four"]);
  assert.equal(await page.locator("[aria-busy=true]").count(), 0);
});

await Check("links stay in the app on a click and open a new tab with Ctrl or the middle button", { View: "overview" }, async ({ page, Row, Calls, Settle }) => {
  const before = page.url();
  await Row("Weapons").click();
  await Settle();
  assert.deepEqual(await Calls(), [["change", "kind-1", "kind-1"]]);
  assert.equal(page.url(), before);
  for (const options of [{ modifiers: ["Control"] }, { button: "middle" }]) {
    const opened = page.context().waitForEvent("page");
    await Row("Armour").click(options);
    assert.match((await opened).url(), /item=kind-0/);
  }

  assert.deepEqual(await Calls(), []);
  assert.equal(await page.locator("h1").textContent(), "kind-1");
});

await Check("without OnChange a link is an ordinary link", { View: "links" }, async ({ page, Row }) => {
  await Row("Flasks").click();
  await page.waitForURL(/item=kind-3/);
});

await Check("null shows the overview with nothing marked as open", { View: "overview" }, async ({ page }) => {
  assert.equal(await page.locator("h1").textContent(), "Overview");
  assert.equal(await page.locator("[aria-current]").count(), 0);
  assert.equal(await page.locator(".ct-browse-content").getAttribute("aria-label"), "Entries");
});

await Check("a search opens the groups with matches and restores the list when cleared", {}, async ({ page, field, Labels, Press, Settle }) => {
  const before = await page.evaluate(() => [document.querySelector(".ct-browse-list").scrollTop, [...document.querySelectorAll(".ct-browse-list .ct-browse-text")].map((text) => text.textContent)]);
  await field.pressSequentially("boots drake flasks");
  await Settle();
  assert.deepEqual((await Labels()).slice(0, 3), ["Flasks", "Boots of Flasks", "Drakeskin Boots 4 with a name that goes on for longer than the column is wide"]);
  await page.waitForTimeout(700);
  assert.equal(await page.locator(".ct-browse-status").textContent(), "3 matches");
  await Press("Escape");
  await page.waitForTimeout(100);
  const after = await page.evaluate(() => [document.querySelector(".ct-browse-list").scrollTop, [...document.querySelectorAll(".ct-browse-list .ct-browse-text")].map((text) => text.textContent)]);
  assert.equal(after[0], before[0]);
  await field.pressSequentially("nothing like this");
  await Settle();
  assert.equal(await page.locator(".ct-browse-empty").textContent(), "No matches.");
});

await Check("Matches gives a flat list with each row's group", { View: "matches" }, async ({ page, field, Labels, Settle }) => {
  await field.pressSequentially("x");
  await Settle();
  assert.deepEqual(await Labels(), ["Drakeskin Mantle 4 with a name that goes on for longer than the column is wide", "Skills", "Iron Boots 1"]);
  assert.deepEqual(await page.locator(".ct-browse-parent").allTextContents(), ["Mantle of Weapons", "Boots of Armour"]);
  assert.equal(await page.locator(".ct-browse-toggle").count(), 0);
});

await Check("a long list draws few rows, and the focused row survives a scroll", { Extra: "&all" }, async ({ page, field, Press, Focused, Settle }) => {
  await field.focus();
  await Press("ArrowDown", "ArrowDown", "ArrowDown");
  assert.equal(await Focused(), "Iron Boots 1");
  for (const top of [60000, 120000]) {
    await page.evaluate((value) => (document.querySelector(".ct-browse-list").scrollTop = value), top);
    await Settle();
    assert.equal(await Focused(), "Iron Boots 1");
    assert.ok((await page.locator(".ct-browse-item").count()) < 80);
    const gap = await page.evaluate(() => {
      const list = document.querySelector(".ct-browse-list").getBoundingClientRect();

      return [0.02, 0.5, 0.98].filter((part) => !document.elementFromPoint(list.left + 100, list.top + list.height * part)?.closest(".ct-browse-row")).length;
    });
    assert.equal(gap, 0, "Rows fill the visible part");
  }

  await Press("ArrowDown");
  assert.equal(await Focused(), "Oak Boots 2");
  await Press("End");
  assert.match(await Focused(), /^Plated|^Hollow|^Ivory|Belt 50/);
  assert.equal(await page.locator(":focus").evaluate((row) => row.closest("li").getAttribute("aria-posinset")), "50");
  const total = await page.evaluate(() => {
    const list = document.querySelector(".ct-browse-list");

    return Math.round(list.querySelector("ul").getBoundingClientRect().height / list.querySelector(".ct-browse-row").getBoundingClientRect().height);
  });
  assert.equal(total, 5110);
});

await Check("a new choice puts the content at its top and leaves the list", {}, async ({ page, Row, Settle }) => {
  await page.evaluate(() => scrollTo(0, 900));
  await Settle();
  const before = await page.evaluate(() => document.querySelector(".ct-browse-list").scrollTop);
  await Row("Ivory Shield 30").click();
  await Settle();
  const after = await page.evaluate(() => [document.querySelector(".ct-browse-list").scrollTop, document.querySelector("h1").textContent, document.querySelector(".ct-browse-content").getBoundingClientRect().top >= 0]);
  assert.deepEqual(after, [before, "item-3-4-29", true]);
});

await Check("a name cut short is shown in full on hover and on keyboard focus", { View: "database", Extra: "&item=item-0-0-4" }, async ({ page, Press, Settle }) => {
  const tip = page.locator(".ct-browse-tip:popover-open");
  await page.locator(".ct-browse-label", { hasText: "Drakeskin Boots 4 with" }).hover();
  await Settle();
  assert.match(await tip.textContent(), /than the column is wide$/);
  await page.mouse.move(900, 500);
  await Settle();
  assert.equal(await tip.count(), 0);
  await page.evaluate(() => document.activeElement.blur());
  await Press("Tab", "Tab", "Tab", "ArrowUp");
  assert.match(await tip.textContent(), /^Drakeskin Boots 4/);
  await Press("ArrowDown");
  assert.equal(await tip.count(), 0);
});

await Check("narrow: the content comes first, the bar opens the list, and choosing closes it", { Width: 390, Height: 844, Touch: true }, async ({ page, Row, Focused, Settle, Press }) => {
  const bar = page.locator(".ct-browse-bar");
  assert.equal((await bar.textContent()).trim(), "Shield of Flasks: Granite Shield 31");
  assert.equal(await bar.getAttribute("aria-label"), "Item bases, Shield of Flasks: Granite Shield 31");
  assert.equal(await page.locator(".ct-browse-list").isVisible(), false);
  await bar.tap();
  await Settle();
  await page.waitForTimeout(100);
  assert.equal(await Focused(), "Granite Shield 31");
  const size = await page.evaluate(() => {
    const panel = document.querySelector(".ct-browse-panel").getBoundingClientRect();
    const rows = [...document.querySelectorAll(".ct-browse-row")].map((row) => row.getBoundingClientRect().height);

    return [panel.width, panel.height, Math.min(...rows), document.documentElement.scrollWidth];
  });
  assert.deepEqual(size, [390, 844, 44, 390]);
  assert.equal(await Row("Granite Shield 31").isVisible(), true);
  await Row("Ivory Shield 30").tap();
  await Settle();
  assert.equal(await page.locator(".ct-browse-panel").evaluate((panel) => panel.open), false);
  assert.equal(await page.locator("h1").textContent(), "item-3-4-29");
  assert.equal(await page.evaluate(() => document.activeElement.className), "ct-browse-bar");
  await bar.tap();
  await Settle();
  await Press("Escape", "Escape");
  assert.equal(await page.locator(".ct-browse-panel").evaluate((panel) => panel.open), false);
  assert.equal(await bar.getAttribute("aria-expanded"), "false");
  assert.equal(await page.evaluate(() => document.activeElement.className), "ct-browse-bar");
});

await Check("turning between wide and narrow keeps the search, the filters and one list", {}, async ({ page, field, Settle }) => {
  await page.locator(".filter").click();
  await page.locator(".filter").click();
  await field.fill("drake");
  for (const width of [600, 1400, 600, 1400]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(150);
    assert.equal(await page.locator(".ct-browse-list").count(), 1);
    assert.equal(await page.locator(".filter").count(), 1);
    assert.equal(await page.locator(".filter").textContent(), "Filter used 2");
    assert.equal(await field.inputValue(), "drake");
    assert.equal(await page.locator(".ct-browse-panel").count(), width === 600 ? 1 : 0);
  }

  await page.setViewportSize({ width: 600, height: 900 });
  await page.waitForTimeout(150);
  await page.locator(".ct-browse-bar").click();
  await page.locator(".filter").click();
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.waitForTimeout(150);
  assert.equal(await page.locator(".filter").textContent(), "Filter used 3");
  assert.equal(await page.evaluate(() => Boolean(document.activeElement.closest(".ct-browse-side"))), true);
  await Settle();
});

await Check("narrow: a short flat list is a row of buttons", { View: "flat", Width: 390, Height: 844 }, async ({ page, field, Press, Focused, Row, Calls }) => {
  const tops = await page.locator(".ct-browse-label").evaluateAll((rows) => rows.map((row) => Math.round(row.getBoundingClientRect().top)));
  assert.equal(tops[0], tops[1]);
  assert.equal(await page.locator(".ct-browse-bar").isVisible(), false);
  await field.focus();
  await Press("ArrowDown", "ArrowRight");
  assert.equal(await Focused(), "Passive tree");
  await Press("Enter", "ArrowRight", "Enter");
  assert.deepEqual(await Calls(), [["change", "tree", "tree"]], "A disabled item opens nothing");
  assert.equal(await Row("Passive tree").getAttribute("aria-current"), "true");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
});

await Check("FocusSearch and FocusContent work, also from the narrow form", { Width: 390, Height: 844 }, async ({ page, Focused, Settle }) => {
  await page.evaluate(() => window.handle.FocusContent());
  assert.equal(await Focused(), "Granite Shield 31");
  await page.evaluate(() => window.handle.FocusSearch());
  await Settle();
  assert.equal(await Focused(), "search");
});

for (const [name, options, size] of [
  ["200% text", {}, "200%"],
  ["400% zoom of a 1280px window", { Width: 320, Height: 256 }, "100%"],
]) {
  await Check(`${name} uses the narrow form where it has to, with nothing cut off`, options, async ({ page, Settle }) => {
    await page.evaluate((value) => (document.documentElement.style.fontSize = value), size);
    await page.waitForTimeout(200);
    const bar = page.locator(".ct-browse-bar");
    if (size === "100%") {
      await bar.click();
      await Settle();
      const list = await page.locator(".ct-browse-list").boundingBox();
      assert.ok(list.height >= 60, `${list.height}px for the list`);
    } else {
      const heights = await page.evaluate(() => [...document.querySelectorAll(".ct-browse-text")].slice(0, 5).map((text) => text.scrollHeight <= text.closest(".ct-browse-row").clientHeight));
      assert.ok(heights.every(Boolean));
      assert.ok(await page.locator("[aria-current]").isVisible());
      await page.setViewportSize({ width: 1400, height: 900 });
      await page.waitForTimeout(200);
      assert.equal(await bar.isVisible(), true);
    }

    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  });
}

await browser.close();
server.close();
if (failed) {
  console.error(`${failed} failed`);
  process.exitCode = 1;
} else console.log("BrowseLayout checks passed.");
