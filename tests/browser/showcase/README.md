# Showcase Checks

Run `npm run check`, then `npm run test:browser`. Open
http://127.0.0.1:4170/tests/browser/showcase/.

The showcase uses CTFramework's Router with a BasePath. Pages share one index.html;
the test server serves that entry for the registered showcase paths and supplies
its base URL so relative assets also load on nested parameter routes.

1. Select Counter, Notes, DOM, Utilities, and Components. URLs must use normal
   paths under /tests/browser/showcase/, without a hash prefix.
2. Open /tests/browser/showcase/components directly and refresh. The same page,
   its modules, and default styles must load. Test Back and Forward between pages.
3. Type Archive into the component table search. Every character must remain and
   the Archive row must appear. Change Environment and keep using the same control.
4. On Notes, type a complete note and add it. Navigate to Counter, increment, then
   use Back and Forward. The shared store retains notes until a full refresh.
5. Missing scripts or unknown showcase paths must return 404, not the entry HTML.
6. In Utilities, click Open Faial route. GetParameters must show Name: Faial.
   Refresh the nested URL, then use Back/Forward; the value must follow the path.
7. On Components, widen the Tabs example enough to show Overview and Notes side
   by side, with Chart and Diagram each on a full row below. The column panels
   must have no extra Tabs heading; each region still needs an accessible name.
   Increase the Overview counter, open the chart table, and pan the diagram.
   Use the width button and tab controls to switch repeatedly between modes.
   The counter, chart table and camera position must persist. Repeat at 390px
   with touch and check keyboard tab order and horizontal overflow.
8. Open File and View in MenuBar by pointer and keyboard. Check the empty
   Open recent submenu and checked Summary item. Press bare F10 from elsewhere
   to focus the bar. Activate New document by menu and Mod+Alt+N, and Import
   by Mod+I; each updates the status. Navigate away and back to check that
   shortcuts register once and are removed when the menu unmounts.
9. Scroll the nested SplitLayout: both side columns should remain in view.
   Narrow until the inner status changes to stacked; widen until it returns to
   columns. Click the hover Popover trigger, move the pointer away, and check
   the card closes. Keyboard focus should keep the hover card open.
10. Compare the 7-of-10 and 12-of-10 Meter bars. The second is visually full
    and warning-colored, while its nearby and spoken values still report 12.
    Check the default accent and warning tones in dark and light palettes.
11. Edit the standalone Stepper by buttons, Up/Down, Page Up/Down, Home/End,
    typed text on Enter or blur, and a held button. Invalid text restores the
    current value; values snap to Step and end buttons disable. At 390px,
    check the joined control, touch targets, and single Tab stop.
12. Search the on-page settings (BrowseLayout with SettingRows) for font and mail:
    only sections with a match stay in the list. Choose each section and check
    that search clears. Repeat in the 52rem Settings dialog at desktop
    and 390px, where the section list should wrap above the rows as one Tab stop. Change Text size,
    check Apply becomes available, and confirm dialog focus and dismissal.
    Check the small confirmation dialog and its disabled Confirm action. The × button should show a Close hint on hover.

## Table, search and replay examples

- In File, compare the New document command with the Component guide link. Check the address with the context menu, then open it with Space.
- Find Project 17 by typing and pressing Enter immediately. Open Search records, move between groups with the arrows, then use Escape to clear the field and Escape again to close it.
- Choose a service on each page, then sort by Service. Both choices should stay checked. Scroll the project list, narrow it and open the details for a project. The headings should stay visible.
- Play the job replay, change its speed and seek with Page Up. Playback should pause and the line should stay aligned with the slider. Use the chart arrows and Enter to choose another time.

## Controls on the Components page

Use the section IDs below on /tests/browser/showcase/components. Compare desktop
and 390px touch layouts. Repeat changes with the keyboard and check focus.

- In **Showcase pages**, follow the six TabLinks, including Faial route. Try
  Back and a modified click. The current link should stay in view on a phone.
- At `#system-areas`, choose an area in Monitoring. Check the narrow select
  and the separate Settings action. Press Show toast twice. The second request
  gets eight seconds, paused by hover or focus. Review opens the same dialog
  as Review deployment, which remains available after the toast closes.
- At `#job-log`, open both filters and close each independently. Pick three
  teams, remove one, and change the elapsed time comparison and minutes.
  The two fields should have accessible names without repeated visible labels.
  Reset filters and choose Done to hide the pager. All restores two pages.
  The original deployment table keeps its pager even with one search result.
  Activate rows across pages and check that Pin leaves the current row alone.
  Sort Task three times to restore job order. Task text wraps on a phone.
- At `#review-queue`, check that the `.ct-reorderable-list` has eight rows.
  Flag Links, focus **Move Links**, then press Space, End and Enter. Links
  should finish last with focus on its handle and Unflag still available.
  Each handle is named `Move <Label>`. Try the arrows and Home after picking
  up a row. Escape should restore the order. Check the position announcements.
  Drag by the handle with a mouse. At 390px, swipe past a handle to scroll,
  then hold it briefly and drag. Flag and Unflag should never start a move.
  The example passes stable string IDs to `ReorderableList`. Its
  `OnMove(id, to)` handler removes the row by ID and inserts it at the final
  zero-based index, so the last position is `7`.
- At `#project-notes`, preview the first and last of 50 links by hover and focus.
  Escape dismisses the preview. A single tap follows the link.
  Use Skip to the note to bypass the links. Open Note preview, type
  `@project 1` in `#project-note`, and insert a suggestion. Toggle Show last
  insertion and check the preview changes after a close and reopen. Try a
  trailing blank line and keep typing.
- In **Project name** (`#project-name`), type `p` and then `r`. With
  `Trigger: null` and `MinQuery: 2`, suggestions start at the second
  character of the trimmed field. No option should be active yet. Enter
  should add a line break and Tab should leave the field without inserting.
  Type ` pr ` and press Down then Enter. The whole field should become
  `[Project 1]`. Try a tap, then dismiss another search with Escape.
  Suggestions should stay closed until the text changes. A new project
  name should stay as typed.
- At `#settings-example`, choose Notifications. Email summary enables the
  joined frequency choices. Check the same values in the Settings dialog.
- At `#landscape-cards`, compare each SVG download link with its Preview
  button at the default size and with `ct-button-large`. Check height, padding,
  color and focus for the primary, secondary and success pairs. At 390px,
  check for single-line labels and touch targets at least 44px tall.
  Preview opens the picture grid. Arrow keys should change the large picture.
- At `#usage-snippets`, open the corresponding excerpts and try Copy and Wrap.

In Components, check that Publish a project keeps the numbered order when the
cards stack on a phone. Try a broken image and restore it. The status should
change once per attempt. Zoom the resource diagram with the secondary buttons
and use Fit. Hover a project for 300 ms, move to the next link and check that
its preview appears immediately. A tap should follow the link directly.

Focus a resource diagram node with Tab or hover it to see the position.
Escape should close the preview without moving keyboard focus. The orbit
video starts muted when half visible and pauses below that threshold. Pause
it manually and scroll away and back. It should stay paused. With reduced
motion enabled, check that the poster stays visible until you press Play.
