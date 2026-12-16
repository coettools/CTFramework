# BrowseLayout checks

After building CTFramework, run `npm run test:browser` and open a view. Add `&source` to test the source modules.

- [5,000 items in three levels](http://127.0.0.1:4170/tests/browser/browse-layout/), and the same list [with every group open](http://127.0.0.1:4170/tests/browser/browse-layout/?all)
- [A short flat list](http://127.0.0.1:4170/tests/browser/browse-layout/?view=flat)
- [Headings, and a group that is loaded when it opens](http://127.0.0.1:4170/tests/browser/browse-layout/?view=lazy)
- [Nothing chosen](http://127.0.0.1:4170/tests/browser/browse-layout/?view=overview)
- [Plain links without OnChange](http://127.0.0.1:4170/tests/browser/browse-layout/?view=links)
- [The app's own search through Matches](http://127.0.0.1:4170/tests/browser/browse-layout/?view=matches)

`Check.js` runs the same views with real keys, clicks and touches in headless Edge. It needs an installed Playwright, which isn't a dependency of CTFramework:

```bash
PLAYWRIGHT=path/to/node_modules/playwright node tests/browser/browse-layout/Check.js --source
```

## By hand

1. Use only the keyboard. Tab goes from the search field to the filter, the list and the content; the list is one stop. Arrow keys move through the rows without opening them, Right and Left open and close groups, Enter opens a row, and Escape goes back to the search field.
2. Search for `boots drake`. Groups with a match open. Clear the search: the groups and the scroll position are as they were.
3. Open every group, focus a row, scroll far away with the wheel and press an arrow key. The focus goes on from that row.
4. At 390px the content comes first. The bar opens the list at full height. Escape, Close and choosing a row all close it and return to the bar. On an Android phone the Back button closes it too.
5. Set the text size to 200%, then zoom to 400%. Rows stay readable and nothing is cut off without an ellipsis.
6. With a screen reader: the list is a navigation region with nested lists, groups say whether they're open, the open row is the current page, and the number of matches is read once after typing stops. Choosing a row does not read the whole page.
