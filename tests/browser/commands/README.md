# Command menus and nested layouts

Run the framework build and browser test server. Open
`/tests/browser/commands/` at desktop width and at 390px.

- Press F10 on load and from **Return here**. Focus moves to File. Open it
  with Down, find Recent by typing R, and open the submenu with Right.
  Escape returns to Recent. Reopen it and select Draft. The status changes
  to **Opened draft**, and focus returns to the original control.
- Open File on a phone, tap Recent, then tap Draft. The submenu fits the
  viewport and its items are at least 40px tall. Moving from File to View on
  a desktop switches the open menu. An outside click dismisses it.
- Press the displayed new-document shortcut from **Return here**, inside
  **Search**, and inside the modal. Expect the page action, normal input
  behavior, and the dialog action respectively.
- Click **Gear**, then move the pointer away. Its preview closes and the
  button keeps focus. Tab into the button and confirm that keyboard focus
  keeps the preview visible.
- Scroll the workspace at desktop width. Both Stats and Damage preview stay
  visible. At a narrow width, select the Damage tab, then widen the workspace.
  The preview returns to the side and Editor becomes the selected tab.
