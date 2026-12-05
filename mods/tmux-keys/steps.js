// What an action does in Herdr: the app commands to run, in order, or a short notice saying
// why it can't yet. Closing a pane or a tab asks a y/n question first, as tmux does. Knows nothing about Herdr's API (main.js runs the commands), so node can
// test it.

/**
 * @typedef {import("./actions.js").Action} Action
 * An app command and its arguments, as `run(name, args)` takes them.
 * @typedef {[name: string, args: Record<string, unknown>]} Step
 * The panes of the focused tab, in Herdr's order, the focused pane and tab, how many tabs its
 * space shows (tab.select counts only tabs that aren't settled), and the last tab (null: none).
 * `cell` is a terminal cell's size in pixels, an estimate from the font size, since Herdr
 * resizes panes in pixels and tmux in cells. `terminal` is the focused terminal (null: none,
 * such as a mod's pane), and `prefix` the prefix key in keys.json's spelling.
 * @typedef {{ panes: string[], focused: string | null, tab: string | null, tabs: number,
 *   lastTab: string | null, cell: { width: number, height: number }, terminal: string | null,
 *   prefix: string }} Where
 * The tab that was focused at the last two prefix presses, as tab ids.
 * @typedef {{ current: string | null, previous: string | null }} TabHistory
 * The commands to run, and the question to ask before running them (none: run them now), or a
 * notice saying why the action can't be done yet.
 * @typedef {{ steps: Step[], ask?: string } | { notice: string }} Plan
 */

/**
 * The commands for an action.
 * @param {Action} action
 * @param {Where} where
 * @returns {Plan}
 */
export function plan(action, where) {
  const [arg] = action.args;
  switch (action.name) {
    case "split-window":
      return { steps: [["pane.split", { direction: arg }]] };
    case "select-pane":
      if (arg === "next" || arg === "previous") {
        const pane = cycle(where, arg === "next" ? 1 : -1);
        return { steps: pane ? [["pane.focus", { pane }]] : [] };
      }
      if (arg === "last") break;
      return { steps: [["pane.go", { direction: arg }]] };
    case "resize-pane": {
      const cells = Number(action.args[1] ?? 1);
      const size = arg === "left" || arg === "right" ? where.cell.width : where.cell.height;
      return { steps: [["pane.resize", { direction: arg, px: Math.max(1, Math.round(cells * size)) }]] };
    }
    case "zoom-pane":
      return { steps: [["pane.zoom", {}]] };
    case "kill-pane":
      // Always the pane's id: without one, pane.close run from prefix mode's popup would close
      // the popup instead. With no pane focused (a layout's terminal block), there is none.
      return where.focused
        ? { steps: [["pane.close", { pane: where.focused }]], ask: "close this pane? (y/n)" }
        : { steps: [] };
    case "new-window":
      return { steps: [["tab.new", {}]] };
    case "last-window":
      return { steps: where.lastTab ? [["tab.select", { id: where.lastTab }]] : [] };
    case "next-window":
      return { steps: [["tab.next", {}]] };
    case "previous-window":
      return { steps: [["tab.prev", {}]] };
    case "kill-window":
      // Always the tab's id, for the same reason as kill-pane.
      return where.tab ? { steps: [["tab.close", { id: where.tab }]], ask: "close this tab? (y/n)" } : { steps: [] };
    case "select-window":
      // tmux does nothing for a window that isn't there; Herdr would show an error.
      return { steps: Number(arg) <= where.tabs ? [["tab.select", { index: Number(arg) }]] : [] };
    case "choose-tree":
      // Herdr's own "Go to…" picker lists tabs and spaces (tmux's windows and sessions)
      // together, so w and s both open it.
      return { steps: [["mod.open", { name: "picker" }]] };
    case "send-prefix":
      // Always the terminal's id, as for kill-pane: prefix mode's popup has the keyboard.
      return where.terminal
        ? { steps: [["terminal.send_key", { keys: where.prefix, terminal: where.terminal }]] }
        : { steps: [] };
    case "none":
      return { steps: [] };
  }
  return { notice: `tmux keys doesn't do ${[action.name, ...action.args].join(" ")} yet.` };
}

/**
 * The pane `by` places from the focused one, wrapping as tmux's `select-pane -t :.+` does;
 * null when the tab has one pane or none is focused.
 * @param {Where} where
 * @param {number} by
 * @returns {string | null}
 */
function cycle({ panes, focused }, by) {
  const at = focused === null ? -1 : panes.indexOf(focused);
  if (at < 0 || panes.length < 2) return null;
  return panes[(at + by + panes.length) % panes.length];
}

/**
 * The tab history after a prefix press in `tab`. Herdr doesn't tell mods which tab was focused
 * before, so tmux keys remembers the tab at each prefix press: the last tab is the one focused
 * at an earlier press, until another tab is.
 * @param {TabHistory} history
 * @param {string | null} tab the tab focused now
 * @returns {TabHistory}
 */
export function rememberTab(history, tab) {
  if (tab === null || tab === history.current) return history;
  return { current: tab, previous: history.current };
}

/**
 * A terminal cell's size in pixels for a font size, close to what monospace fonts use: about
 * 0.6 of the size wide and 1.2 of it tall.
 * @param {number} fontSize
 * @returns {{ width: number, height: number }}
 */
export function cellSize(fontSize) {
  return { width: fontSize * 0.6, height: fontSize * 1.2 };
}
