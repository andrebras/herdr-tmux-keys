// Prefix mode in Herdr. A global keys.json binding opens this mod as an invisible popup when
// the prefix is pressed (`"ctrl-b": "mod.open:tmux-keys"`). The popup takes the keyboard,
// shows a quiet "[prefix]" hint centred above the status bar, runs the next key's action and
// closes; Esc closes it, as Herdr closes any popup. Closing a pane or a tab first asks a y/n
// question in the hint. Keys in keys.json's `mod:tmux-keys` section reach it as
// `tmux-keys.<action>` through nextCommand(), ahead of tmux's defaults; the keys.json that comes with tmux keys binds the prefix pressed
// again to send-prefix, which sends the prefix to the focused terminal. When something else
// takes the keyboard, such as another mod's popup, prefix mode closes.
// The logic lives in mode.js, steps.js and actions.js; this file only talks to Herdr.

import { View } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import {
  checking,
  closeOverlay,
  focused,
  keys,
  nextCommand,
  notify,
  panes,
  props,
  run,
  settings,
  spaces,
  theme,
} from "herdr";
import { parseAction } from "./actions.js";
import { eventKey, prefixKeys } from "./keys.js";
import { confirms, defaultAction, press, REPEAT_MS, unsupportedNotice } from "./mode.js";
import { cellSize, plan, rememberTab } from "./steps.js";

/**
 * @typedef {import("./actions.js").Action} Action
 * @typedef {import("./mode.js").Phase} Phase
 * @typedef {import("gpui-kit").Context | import("gpui-kit").AsyncContext} AnyContext
 * @typedef {import("gpui-kit").Color} Color
 */

const TABS_KEY = "tmux-keys.tabs";

/** The prefix send-prefix sends when keys.json binds none Herdr lists: tmux's own. */
const DEFAULT_PREFIX = "ctrl-b";

/** How often prefix mode checks that it still has the keyboard, in milliseconds. */
const FOCUS_CHECK_MS = 100;

/** The tab history kept between prefix presses (each press opens a new copy of this view). */
function readTabs() {
  try {
    const saved = JSON.parse(localStorage.getItem(TABS_KEY) ?? "null");
    if (saved && typeof saved === "object") return { current: saved.current ?? null, previous: saved.previous ?? null };
  } catch {
    // No storage, or something else in it: start a new history.
  }
  return { current: null, previous: null };
}

/** @param {import("./steps.js").TabHistory} tabs */
function writeTabs(tabs) {
  try {
    localStorage.setItem(TABS_KEY, JSON.stringify(tabs));
  } catch {
    // Without storage, last-window only knows the tabs of this press.
  }
}

export default class TmuxKeys extends View {
  /** @type {import("gpui-kit").FocusHandle} */
  handle;
  /** @type {Phase} */
  phase = "prefix";
  /** Counts presses, so an old repeat timer knows a newer press came. */
  generation = 0;
  closed = false;
  /** @type {import("./steps.js").TabHistory} */
  tabs = { current: null, previous: null };
  /** The y/n question shown while the phase is "confirm". */
  question = "";
  /** The commands a y answer runs, with the pane or tab id taken when the key was pressed. */
  /** @type {import("./steps.js").Step[]} */
  pending = [];
  /** Whether the popup has had the keyboard yet, so a check before it renders can't close it. */
  hadFocus = false;
  /** The prefix keys bound in keys.json, in its spelling: send-prefix sends the first. */
  /** @type {string[]} */
  prefixes = [];

  init(/** @type {unknown} */ _props, /** @type {import("gpui-kit").Context} */ cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.tabs = rememberTab(readTabs(), focused()?.tab ?? null);
    writeTabs(this.tabs);
    this.prefixes = prefixKeys(keys());
    if (checking()) return; // `herdr-app check` runs init; the command loop would never end
    // gpui-kit has no event for a plain element losing the keyboard, so check it while open:
    // when another popup takes it, the hint would otherwise stay behind that popup.
    cx.timer.every(FOCUS_CHECK_MS, () => {
      if (this.handle.is_focused()) this.hadFocus = true;
      else if (this.hadFocus) this.close();
    });
    cx.spawn(async (cx) => {
      for (;;) {
        const text = await nextCommand();
        const action = parseAction(text);
        if ("name" in action) this.press(action, cx);
        else {
          notify({ title: "tmux keys", body: `keys.json: ${action.error}.`, level: "error" });
          this.close();
        }
      }
    });
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    closeOverlay(props().overlay);
  }

  /**
   * One key press in prefix mode, with the action it runs (null: the key isn't bound).
   * @param {Action | null} action
   * @param {AnyContext} cx
   * @param {string | null} [notice] why Herdr can't do the key, for a key with no action
   */
  press(action, cx, notice = null) {
    if (this.closed) return;
    const outcome = press(this.phase, action, notice);
    const result = outcome.action
      ? plan(outcome.action, this.where())
      : outcome.notice
        ? { notice: outcome.notice }
        : null;
    if (result && "ask" in result && result.ask) {
      this.phase = "confirm";
      this.question = result.ask;
      this.pending = result.steps;
      cx.notify();
      return;
    }
    // The next pull request gives outcome.pass keys to the program, as tmux does.
    if (!outcome.repeat) this.close();
    if (result) this.perform(result);
    if (!outcome.repeat) return;
    this.phase = "repeat";
    const generation = ++this.generation;
    cx.timer.after(REPEAT_MS, () => {
      if (this.generation === generation) this.close();
    });
    cx.notify();
  }

  /**
   * The answer to the y/n question: y runs the waiting commands; any other key cancels them.
   * Either way prefix mode closes.
   * @param {string | null} key the canonical tmux key
   */
  answer(key) {
    if (this.closed) return;
    this.close();
    if (confirms(key)) this.perform({ steps: this.pending });
  }

  /**
   * Where the action runs: the focused tab, its panes, and what the plan needs to know.
   * @returns {import("./steps.js").Where}
   */
  where() {
    const where = focused();
    return {
      panes: panes()
        .filter((p) => p.tab === where?.tab)
        .map((p) => p.pane),
      focused: where?.pane ?? null,
      tab: where?.tab ?? null,
      tabs:
        spaces()
          .find((s) => s.id === where?.space)
          ?.tabs.filter((t) => !t.settled).length ?? 0,
      lastTab: spaces().some((s) => s.tabs.some((t) => t.id === this.tabs.previous)) ? this.tabs.previous : null,
      cell: cellSize(Number(settings().font_size) || 14),
      terminal: where?.terminal ?? null,
      prefix: this.prefixes[0] ?? DEFAULT_PREFIX,
    };
  }

  /** @param {import("./steps.js").Plan} result */
  perform(result) {
    if ("notice" in result) notify({ title: "tmux keys", body: result.notice, level: "info", timeout: 4000 });
    else for (const [name, args] of result.steps) run(name, args);
  }

  render() {
    const t = theme();
    // A window-sized, see-through popup, so the hint can sit anywhere in the window. Herdr insets
    // popups by 8px; -8 undoes it. Closing the popup takes the hint away with prefix mode.
    const size = window.viewport_size();
    const confirm = this.phase === "confirm";
    return v_flex()
      .id("tmux-keys")
      .relative()
      .left(-8)
      .top(-8)
      .w(size.width)
      .h(size.height)
      .track_focus(this.handle)
      .on_key_down((e, cx) => {
        cx.stop_propagation();
        const key = eventKey(e);
        if (this.phase === "confirm") this.answer(key);
        else this.press(defaultAction(key), cx, unsupportedNotice(key));
      })
      .on_mouse_down("left", () => this.close())
      .child(
        // Centred above Herdr's status bar (28px), away from the notices in the bottom-right
        // corner, on a small card so nothing behind it shows through.
        // The close question is bigger and in the theme's "blocked" color, since it waits for an
        // answer and is easy to miss at the hint's size.
        h_flex()
          .absolute()
          .left(0)
          .right(0)
          .bottom(40)
          .justify_center()
          .child(
            h_flex()
              .h(confirm ? 36 : 24)
              .px(confirm ? 14 : 8)
              .items_center()
              .rounded(6)
              .border(confirm ? 2 : 1)
              .border_color(/** @type {Color} */ (confirm ? t.blocked : t.border))
              .bg(/** @type {Color} */ (t.popover))
              .text_color(/** @type {Color} */ (confirm ? t.foreground : t.muted))
              .text_size(confirm ? 15 : 11.8)
              .child(confirm ? this.question : this.phase === "repeat" ? "[repeat]" : "[prefix]"),
          ),
      );
  }
}
