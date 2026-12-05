import { test } from "node:test";
import assert from "node:assert/strict";
import { confirms, defaultAction, press, REPEAT_MS, unsupportedNotice } from "../mods/tmux-keys/mode.js";
import { eventKey } from "../mods/tmux-keys/keys.js";
import { cellSize, plan, rememberTab } from "../mods/tmux-keys/steps.js";

const act = (name, ...args) => ({ name, args });
const where = {
  panes: ["p1", "p2", "p3"],
  focused: "p3",
  tab: "t2",
  tabs: 10,
  lastTab: "t1",
  cell: { width: 8, height: 16 },
  terminal: "t7",
  prefix: "ctrl-a",
};

test("a key press finds tmux's default action", () => {
  assert.deepEqual(defaultAction("%"), act("split-window", "right"));
  assert.deepEqual(defaultAction("0"), act("select-window", "10"));
  assert.equal(defaultAction("a"), null);
  assert.equal(defaultAction("toString"), null);
  assert.equal(defaultAction(null), null);
});

test("after the prefix, a key runs once, and an arrow keeps the mode open", () => {
  assert.equal(REPEAT_MS, 500);
  assert.deepEqual(press("prefix", act("split-window", "down")), {
    action: act("split-window", "down"),
    repeat: false,
    pass: false,
  });
  assert.deepEqual(press("prefix", act("select-pane", "left")), {
    action: act("select-pane", "left"),
    repeat: true,
    pass: false,
  });
  assert.deepEqual(press("prefix", null), { action: null, repeat: false, pass: false });
});

test("during a repeat, only a repeatable key runs; others go back to the pane", () => {
  assert.equal(press("repeat", act("resize-pane", "up")).repeat, true);
  assert.deepEqual(press("repeat", act("split-window", "down")), { action: null, repeat: false, pass: true });
  assert.deepEqual(press("repeat", null), { action: null, repeat: false, pass: true });
});

test("actions become Herdr commands", () => {
  assert.deepEqual(plan(act("split-window", "right"), where), { steps: [["pane.split", { direction: "right" }]] });
  assert.deepEqual(plan(act("select-pane", "up"), where), { steps: [["pane.go", { direction: "up" }]] });
  assert.deepEqual(plan(act("select-window", "10"), where), { steps: [["tab.select", { index: 10 }]] });
  assert.deepEqual(plan(act("zoom-pane"), where), { steps: [["pane.zoom", {}]] });
  assert.deepEqual(plan(act("none"), where), { steps: [] });
  assert.deepEqual(plan(act("choose-tree", "windows"), where), { steps: [["mod.open", { name: "picker" }]] });
  assert.deepEqual(plan(act("choose-tree", "sessions"), where), { steps: [["mod.open", { name: "picker" }]] });
});

test("a tab number that isn't there does nothing, as in tmux", () => {
  assert.deepEqual(plan(act("select-window", "3"), { ...where, tabs: 2 }), { steps: [] });
});

test("next and previous pane wrap around the tab", () => {
  assert.deepEqual(plan(act("select-pane", "next"), where), { steps: [["pane.focus", { pane: "p1" }]] });
  assert.deepEqual(plan(act("select-pane", "previous"), where), { steps: [["pane.focus", { pane: "p2" }]] });
  assert.deepEqual(
    plan(act("select-pane", "next"), {
      panes: ["p1"],
      focused: "p1",
      tab: "t1",
      tabs: 1,
      lastTab: null,
      cell: { width: 8, height: 16 },
      terminal: "t1",
      prefix: "ctrl-b",
    }),
    {
      steps: [],
    },
  );
});

test("actions not built yet say so", () => {
  assert.match(plan(act("swap-pane", "next"), where).notice, /doesn't do swap-pane next yet/);
  assert.match(plan(act("select-pane", "last"), where).notice, /select-pane last/);
});

test("last window goes to the tab of an earlier prefix press", () => {
  assert.deepEqual(plan(act("last-window"), where), { steps: [["tab.select", { id: "t1" }]] });
  assert.deepEqual(plan(act("last-window"), { ...where, lastTab: null }), { steps: [] });
  let h = { current: null, previous: null };
  h = rememberTab(h, "t1");
  assert.deepEqual(h, { current: "t1", previous: null });
  h = rememberTab(h, "t1");
  assert.deepEqual(h, { current: "t1", previous: null });
  h = rememberTab(h, "t2");
  assert.deepEqual(h, { current: "t2", previous: "t1" });
  assert.deepEqual(rememberTab(h, null), h);
});

test("resize moves the border by tmux's cells, in pixels", () => {
  assert.deepEqual(plan(act("resize-pane", "left"), where), { steps: [["pane.resize", { direction: "left", px: 8 }]] });
  assert.deepEqual(plan(act("resize-pane", "left", "5"), where), {
    steps: [["pane.resize", { direction: "left", px: 40 }]],
  });
  assert.deepEqual(plan(act("resize-pane", "down", "5"), where), {
    steps: [["pane.resize", { direction: "down", px: 80 }]],
  });
  assert.deepEqual(cellSize(10), { width: 6, height: 12 });
});

test("closing a pane or a tab asks first, and names it by id, never the popup", () => {
  assert.deepEqual(plan(act("kill-pane"), where), {
    steps: [["pane.close", { pane: "p3" }]],
    ask: "close this pane? (y/n)",
  });
  assert.deepEqual(plan(act("kill-window"), where), {
    steps: [["tab.close", { id: "t2" }]],
    ask: "close this tab? (y/n)",
  });
});

test("with no pane or tab focused, there is nothing to close", () => {
  assert.deepEqual(plan(act("kill-pane"), { ...where, focused: null }), { steps: [] });
  assert.deepEqual(plan(act("kill-window"), { ...where, tab: null }), { steps: [] });
});

test("only y answers yes; any other key, or a keys.json action, cancels", () => {
  assert.equal(confirms("y"), true);
  assert.equal(confirms("Y"), true);
  assert.equal(confirms("n"), false);
  assert.equal(confirms("Escape"), false);
  assert.equal(confirms("x"), false);
  assert.equal(confirms(null), false);
  assert.deepEqual(press("confirm", act("kill-pane")), { action: null, repeat: false, pass: false });
  assert.deepEqual(press("confirm", act("last-window")), { action: null, repeat: false, pass: false });
  assert.deepEqual(press("confirm", null), { action: null, repeat: false, pass: false });
});

test("a tmux key Herdr can't do says why", () => {
  assert.equal(unsupportedNotice("Space"), "tmux's Space key: Herdr has no preset layouts yet.");
  assert.equal(unsupportedNotice("t"), "tmux's t key: Herdr has no clock mode.");
  assert.equal(unsupportedNotice("a"), null);
  assert.equal(unsupportedNotice("%"), null);
  assert.equal(unsupportedNotice("toString"), null);
  assert.equal(unsupportedNotice(null), null);
});

test("a key press reaches the reason under tmux's name for the key", () => {
  const NO = { shift: false, control: false, alt: false, platform: false };
  const key = (k, mods = {}, key_char) => eventKey({ key: k, key_char, modifiers: { ...NO, ...mods } });
  assert.match(unsupportedNotice(key("space", {}, " ")), /preset layouts/);
  assert.match(unsupportedNotice(key("1", { alt: true })), /preset layouts/);
  assert.match(unsupportedNotice(key("delete")), /no other clients/);
});

test("after the prefix, a key Herdr can't do shows its reason and closes the mode", () => {
  const notice = "tmux's Space key: Herdr has no preset layouts yet.";
  assert.deepEqual(press("prefix", null, notice), { action: null, repeat: false, pass: false, notice });
  assert.deepEqual(press("prefix", null, null), { action: null, repeat: false, pass: false });
});

test("the prefix pressed again sends the prefix, whatever key it is", () => {
  assert.deepEqual(defaultAction("C-a", ["ctrl-a"]), act("send-prefix"));
  assert.deepEqual(defaultAction("C-Space", ["ctrl-a", "ctrl-space"]), act("send-prefix"));
  // tmux's own prefix key still sends the prefix, as tmux's C-b binding does.
  assert.deepEqual(defaultAction("C-b", ["ctrl-a"]), act("send-prefix"));
  assert.deepEqual(defaultAction("C-b"), act("send-prefix"));
  assert.equal(defaultAction("C-a"), null);
  assert.equal(defaultAction(null, ["ctrl-a"]), null);
});

test("a prefix that is also a tmux key sends the prefix instead", () => {
  // C-o rotates panes in tmux, which Herdr can't do; as the prefix it sends itself.
  assert.deepEqual(defaultAction("C-o", ["ctrl-o"]), act("send-prefix"));
  assert.deepEqual(defaultAction("c", ["c"]), act("send-prefix"));
  assert.deepEqual(defaultAction("c", ["ctrl-a"]), act("new-window"));
});

test("send-prefix sends the prefix to the focused terminal, by id", () => {
  assert.deepEqual(plan(act("send-prefix"), where), {
    steps: [["terminal.send_key", { keys: "ctrl-a", terminal: "t7" }]],
  });
  assert.deepEqual(press("prefix", act("send-prefix")), { action: act("send-prefix"), repeat: false, pass: false });
});

test("with no terminal focused, such as a mod's pane, send-prefix sends nothing", () => {
  assert.deepEqual(plan(act("send-prefix"), { ...where, terminal: null }), { steps: [] });
});

test("during a repeat or a y/n question, a key Herdr can't do shows nothing", () => {
  const notice = "tmux's Space key: Herdr has no preset layouts yet.";
  assert.deepEqual(press("repeat", null, notice), { action: null, repeat: false, pass: true });
  assert.deepEqual(press("confirm", null, notice), { action: null, repeat: false, pass: false });
});
