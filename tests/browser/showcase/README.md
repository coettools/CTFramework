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
