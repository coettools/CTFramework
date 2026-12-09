const { default: CT, Component, Dialog, MenuBar, Popover, Shortcuts, SplitLayout, Tabs } = await import("../../../dist/ctframework.bundle.min.js");
const html = CT.Html;
const counts = { Transitions: [] };
window.fixture = counts;

class ModalCommand extends Component {
  ComponentOnMount() {
    this._remove = Shortcuts.Register([{ Keys: "Mod+Alt+N", Label: "Modal command", Run: () => this.props.Activate() }], this.vnode.dom);
  }

  ComponentOnUnmount() {
    this._remove?.();
  }

  Render() {
    return html`<div><button id="modal-command" type="button">Modal command</button></div>`;
  }
}

class Workspace extends Component {
  constructor(props) {
    super(props);
    this.state = { Message: "Ready", Modal: false, Stacked: false, Selected: "editor" };
    this.Choose = (message) => this.SetState({ Message: message });
  }

  ComponentOnMount() {
    this._remove = Shortcuts?.Register([{ Keys: "Mod+Alt+N", Label: "New document", Run: () => this.Choose("Created with shortcut") }], this.vnode.dom);
  }

  ComponentOnUnmount() {
    this._remove?.();
  }

  Render() {
    const preview = html`<p>Damage preview</p>`;
    const entries = [{ Id: "editor", Title: "Editor", Content: html`<div class="fixture-main">Editor workspace</div>` }];
    if (this.state.Stacked) entries.unshift({ Id: "damage", Title: "Damage", Content: preview });

    return html`<section>
      <button id="origin" type="button">Return here</button>
      <div class="fixture-clip">
        ${MenuBar?.({
          Id: "workspace-menu",
          Label: "Workspace",
          Start: html`<strong>Workspace</strong>`,
          End: "Local",
          Menus: [
            {
              Id: "file",
              Label: "File",
              Items: [
                { Type: "label", Label: "Workspace commands" },
                { Id: "new", Label: "New document", Shortcut: "Mod+Alt+N", OnSelect: () => this.Choose("Created with menu") },
                { Id: "locked", Label: "Locked action", Disabled: true, OnSelect: () => this.Choose("Should not run") },
                { Type: "separator" },
                { Id: "recent", Label: "Recent", Items: [{ Id: "draft", Label: "Draft", OnSelect: () => this.Choose("Opened draft") }] },
                { Id: "empty", Label: "Archived", Items: [] },
              ],
            },
            { Id: "view", Label: "View", Items: [{ Id: "grid", Label: "Show grid", Checked: true, OnSelect: () => this.Choose("Grid selected") }] },
          ],
        })}
      </div>
      <label>Search <input id="field" /></label>
      <output id="message">${this.state.Message}</output>
      <button id="open-modal" type="button" ${CT.On("click", () => this.SetState({ Modal: true }))}>Open modal</button>
      ${Dialog({
        Open: this.state.Modal,
        OnClose: () => this.SetState({ Modal: false }),
        Content: this.state.Modal && Shortcuts ? CT.View({ Component: ModalCommand, Props: { Activate: () => this.Choose("Modal shortcut") } }) : null,
      })}
      ${Popover({ Open: "hover", Trigger: html`<button id="gear" type="button" ${CT.On("click", () => this.Choose("Gear selected"))}>Gear</button>`, Content: html`<p>Gear preview</p>` })}
      <div class="fixture-scroll">
        ${SplitLayout({
          Side: html`<p>Stats</p>`,
          Sticky: true,
          StackBelow: "0px",
          SideWidth: { Min: "4rem", Max: "6rem" },
          Main: SplitLayout({
            Key: "workspace",
            Sticky: true,
            SidePosition: "end",
            SideWidth: { Min: "4rem", Max: "6rem" },
            StackBelow: "18rem",
            OnStackChange: (stacked) => {
              counts.Transitions.push(stacked);
              const selected = !stacked && this.state.Selected === "damage" ? "editor" : this.state.Selected;
              this.SetState({ Stacked: stacked, Selected: selected });
            },
            Side: this.state.Stacked ? null : preview,
            Main: Tabs({
              Label: "Workspace panels",
              Layout: "tabs",
              Value: this.state.Selected,
              Items: entries,
              OnChange: (id) => this.SetState({ Selected: id }),
            }),
          }),
        })}
      </div>
    </section>`;
  }
}

CT(() => CT.Mount(new Workspace(), "#app"));
