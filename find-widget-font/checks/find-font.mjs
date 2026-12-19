// Starts the built VS Code's own web server with a throwaway profile and opens a file in headless Chrome. The
// Find box is opened with the keyboard (and Replace with its toggle), a search is typed with real keys, and the
// font the boxes use, their size and the Find widget's height are read back, with the match count. The workbench
// is the same code as in the desktop app.
//
//   node find-font.mjs stock   without the settings the boxes use the default 13px font, the widget keeps its
//                              usual height, and searching finds the matches  (guard)
//   node find-font.mjs size    "editor.find.fontSize": 22 and "editor.find.fontFamily": "Courier New": both boxes
//                              use that font, grow to fit it without clipping, and searching still works  (proof)
//   node find-font.mjs live    the size set while the Find box is open applies at once and the widget grows;
//                              set back to 0 it returns to 13px and its usual height  (proof)
//   node find-font.mjs editor  "editor.find.fontFamily": "editor" uses the editor's font in the boxes  (proof)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["stock", "size", "live", "editor"].includes(mode)) {
  console.error("usage: node find-font.mjs stock|size|live|editor");
  process.exit(2);
}
const app = process.cwd();
const main = path.join(app, "out/server-main.js");
if (!fs.existsSync(main)) {
  console.error("no built VS Code in " + app + " (run the build first)");
  process.exit(2);
}
const browser = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((c) => c && fs.existsSync(c));
if (!browser) {
  console.error("no Chrome/Chromium found; set CHROME");
  process.exit(2);
}

// inside the app's own ignored build folder: a short path, which the server needs for its sockets
fs.mkdirSync(path.join(app, ".build"), { recursive: true });
const dir = fs.mkdtempSync(path.join(app, ".build", "ff-"));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ff-chrome-"));
const settings = path.join(dir, "data/data/Machine/settings.json");
// the folder and the shared settings beside it: in the temporary folder, outside the app
const root = fs.mkdtempSync(path.join(os.tmpdir(), "ff-ws-"));
const work = path.join(root, "work");
fs.mkdirSync(path.dirname(settings), { recursive: true });
fs.mkdirSync(work);
fs.writeFileSync(path.join(work, "main.ts"), ["export function greet(name: string, times: number): string {", "  return name.repeat(times);", "}", "", ...Array.from({ length: 36 }, (_, i) => `const value${i + 1} = ${i + 1};`), ""].join("\n"));
const machine = path.dirname(settings);
const json = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(value, null, 2)); };
const base = {
  "workbench.startupEditor": "none", "telemetry.telemetryLevel": "off", "extensions.autoCheckUpdates": false,
  "workbench.secondarySideBar.defaultVisibility": "hidden", "chat.disableAIFeatures": true, "git.enabled": false,
  "security.workspace.trust.enabled": false,
};
if (mode === "user") {
  json(path.join(machine, "base.json"), { "window.title": "from-base ${activeEditorShort}", "workbench.statusBar.visible": false });
  json(settings, { ...base, "extends": "./base.json", "workbench.statusBar.visible": true });
} else if (mode === "folder") {
  json(settings, { ...base, "window.title": "settings-extends-check ${activeEditorShort}" });
  const shared = path.join(root, "shared");
  json(path.join(shared, "team.json"), { "extends": ["./company.json"], "files.exclude": { "**/hidden.txt": true }, "editor.detectIndentation": false, "[plaintext]": { "editor.tabSize": 7 } });
  // extends team.json back: a loop must not hang or fail
  json(path.join(shared, "company.json"), { "extends": "./team.json", "[plaintext]": { "editor.tabSize": 3 } });
  json(path.join(work, ".vscode/settings.json"), { "extends": "../../shared/team.json", "[plaintext]": { "editor.insertSpaces": false } });
} else {
  json(settings, { ...base, "window.title": "settings-extends-check ${activeEditorShort}", "editor.detectIndentation": false, "editor.tabSize": 5 });
  json(path.join(work, ".vscode/settings.json"), { "files.exclude": { "**/hidden.txt": true }, "[plaintext]": { "editor.tabSize": 6, "editor.insertSpaces": false } });
}

const MODE_SETTINGS = { stock: {}, size: { "editor.find.fontSize": 22, "editor.find.fontFamily": "Courier New, monospace" }, live: {}, editor: { "editor.find.fontFamily": "editor", "editor.fontFamily": "Courier New, monospace" } };
json(settings, { ...base, "window.title": "find-font ${activeEditorShort}", ...MODE_SETTINGS[mode] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let log = "";
const start = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: app, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  return child;
};
const server = start(process.execPath, [main, "--host", "127.0.0.1", "--port", "0", "--without-connection-token", "--accept-server-license-terms", "--disable-workspace-trust",
  "--server-data-dir", path.join(dir, "data"), "--telemetry-level", "off"], { NODE_ENV: "development", VSCODE_DEV: "1" });
// --no-sandbox: a browser cannot start its own sandbox inside the operating-system sandbox this check runs in
const chrome = start(browser, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync",
  "--window-size=1280,800", "--user-data-dir=" + profile, "--remote-debugging-port=0", "about:blank"]);
const end = async (code) => {
  for (const child of [chrome, server]) { try { child.kill("SIGKILL"); } catch {} }
  await sleep(1500);
  for (const d of [dir, profile, root]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } catch {} }
  process.exit(code);
};
const fail = (message) => { console.error("FAIL: " + message); return end(1); };
const until = async (what, seconds, f) => {
  for (let i = 0; i < seconds * 4; i++) { const v = await f().catch(() => null); if (v) return v; await sleep(250); }
  console.error(log.slice(-1500));
  await fail(what);
};

const web = await until("the VS Code server did not start", 60, async () => /Extension host agent listening on (\d+)/.exec(log)?.[1]);
const port = await until("the browser did not start", 60, async () => /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(log)?.[1]);
const page = await until("no browser page", 30, async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result ?? {}); waiting.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
const file = "vscode-remote://127.0.0.1:" + web + path.join(work, "main.ts");
await send("Page.enable");
await send("Page.navigate", { url: `http://127.0.0.1:${web}/?folder=${encodeURIComponent(work)}&payload=${encodeURIComponent(JSON.stringify([["openFile", file]]))}` });
await send("DOM.enable");
await send("CSS.enable");
const box = (selector) => js(`(() => { const e = ${selector}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);
const mouse = async (type, x, y, button = "left", clickCount = 1) => send("Input.dispatchMouseEvent", { type, x, y, button, buttons: type === "mouseReleased" ? 0 : (button === "middle" ? 4 : 1), clickCount });
const click = async (b, { button = "left", count = 1 } = {}) => {
  const x = b.x + b.w / 2, y = b.y + b.h / 2;
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  for (let c = 1; c <= count; c++) { await mouse("mousePressed", x, y, button, c); await mouse("mouseReleased", x, y, button, c); }
};

const title = () => js("document.title");
const key = async (k, code, kc, modifiers = 0) => { await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: kc, modifiers }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: kc, modifiers }); };
const quickInput = () => js(`(() => { const q = document.querySelector(".quick-input-widget"); return !!q && q.checkVisibility(); })()`);
const widget = () => js(`(() => { const w = document.querySelector(".monaco-editor .find-widget.visible"); if (!w || !w.checkVisibility()) return null; const box = (sel) => { const i = w.querySelector(sel + " .monaco-inputbox textarea, " + sel + " .monaco-inputbox input"); if (!i || !i.checkVisibility()) return null; const s = getComputedStyle(i); return { size: s.fontSize, family: s.fontFamily, h: i.getBoundingClientRect().height, clipped: i.scrollHeight > i.clientHeight + 1 }; }; return { h: w.getBoundingClientRect().height, find: box(".find-part"), replace: box(".replace-part"), count: w.querySelector(".matchesCount")?.textContent }; })()`);
const palette = async (text) => { await key("F1", "F1", 112); await until("no command palette", 10, quickInput); await sleep(300); await send("Input.insertText", { text }); await sleep(700); await key("Enter", "Enter", 13); await sleep(700); };

await until("the editor did not open", 90, async () => (await title())?.includes("main.ts"));
await sleep(1500);
await click(await box(`document.querySelector(".monaco-editor .view-lines")`));
await palette("Replace");
const opened = await until("Replace did not open the Find widget with both boxes", 10, async () => { const w = await widget(); return w?.find && w.replace ? w : null; });
await send("Input.insertText", { text: "value1" });
const found = await until("searching did not count the matches", 10, async () => { const w = await widget(); return w && /of/.test(w.count ?? "") ? w : null; });

if (mode === "stock") {
  for (const b of [found.find, found.replace]) if (b.size !== "13px" || b.clipped) await fail("a box does not use the default 13px font, or clips its text: " + JSON.stringify(found));
  if (found.h > 70) await fail(`the widget (${found.h}px) is taller than usual`);
  console.log(`OK stock: both boxes use ${found.find.size}, the widget is ${Math.round(found.h)}px tall, and searching "value1" finds ${found.count}`);
  await end(0);
}

if (mode === "size") {
  for (const [name, b] of [["Find", found.find], ["Replace", found.replace]]) {
    if (b.size !== "22px" || !/Courier New/.test(b.family)) await fail(`the ${name} box does not use 22px Courier New: ${JSON.stringify(b)}`);
    if (b.clipped || b.h < 24) await fail(`the ${name} box does not fit 22px text: ${JSON.stringify(b)}`);
  }
  if (found.h < 70) await fail(`the widget (${found.h}px) did not grow for the larger boxes`);
  console.log(`OK size: Find and Replace use ${found.find.size} ${found.find.family}, the boxes are ${Math.round(found.find.h)}px and ${Math.round(found.replace.h)}px tall without clipping, the widget grew to ${Math.round(found.h)}px, and searching "value1" finds ${found.count}`);
  await end(0);
}

if (mode === "editor") {
  const editorFamily = await js(`getComputedStyle(document.querySelector(".monaco-editor .view-lines")).fontFamily`);
  if (!/Courier New/.test(editorFamily)) await fail("the editor font did not apply: " + editorFamily);
  if (!/^"Courier New"/.test(found.find.family) || !/^"Courier New"/.test(found.replace.family) || found.find.size !== "13px") await fail(`the boxes do not use the editor's font (${editorFamily}): ${JSON.stringify(found)}`);
  console.log(`OK editor: Find and Replace use the editor's font, ${editorFamily}, and searching "value1" finds ${found.count}`);
  await end(0);
}

// live
const before = found;
json(settings, { ...base, "window.title": "find-font ${activeEditorShort}", "editor.find.fontSize": 20 });
const bigger = await until("the size set while Find is open did not apply", 20, async () => { const w = await widget(); return w?.find?.size === "20px" && w.replace?.size === "20px" && w.h > before.h + 4 && !w.find.clipped ? w : null; });
json(settings, { ...base, "window.title": "find-font ${activeEditorShort}", "editor.find.fontSize": 0 });
const back = await until("set back to 0, the boxes did not return to 13px and the usual height", 20, async () => { const w = await widget(); return w?.find?.size === "13px" && Math.abs(w.h - before.h) < 2 ? w : null; });
console.log(`OK live: with Find open, size 20 applied at once and the widget grew from ${Math.round(before.h)}px to ${Math.round(bigger.h)}px; back to 0 it is 13px and ${Math.round(back.h)}px again`);
await end(0);
