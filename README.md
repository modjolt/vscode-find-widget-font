# VS Code, with a font size and font for the Find box

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by Microsoft or the VS Code project.

![VS Code with the find widget font mod: the Find and Replace boxes show value1 and total1 in a large monospace font, the editor's own, with the match count 1 of 11 and the buttons lined up beside them](images/find-widget-font.png)

The text you type into the Find and Replace boxes of [VS Code](https://github.com/microsoft/vscode) **1.151.0** is small and in the interface font, whatever size your code is. Two settings change it:

```json
"editor.find.fontSize": 20,
"editor.find.fontFamily": "editor"
```

[200 people asked for this](https://github.com/microsoft/vscode/issues/101064), in a request open since June 2020 (counted on 2026-12-19).

**Get it.** Code - OSS 1.151.0 with this mod, next to your VS Code (your settings and extensions are not touched). On Linux x64:

```bash
curl -fsSL https://github.com/modjolt/vscode-find-widget-font/releases/download/v1/code-oss-find-widget-font-linux-x64.tar.gz | tar xz && ./VSCode-linux-x64/code-oss
```

[All downloads](https://github.com/modjolt/vscode-find-widget-font/releases/latest): Linux x64, macOS (Intel; on Apple silicon it runs through Rosetta 2) and Windows x64. It is Code - OSS, not Microsoft's build: no Microsoft branding, telemetry or extension marketplace.

**Asked for in** [vscode #101064](https://github.com/microsoft/vscode/issues/101064).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me microsoft/vscode with this exact mod: https://github.com/modjolt/vscode-find-widget-font/tree/2fc214a17fd2c09f63b25d54407615696a064789/find-widget-font and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the VS Code version the mod names. VS Code needs Node.js 24.22.3 and pnpm (corepack enable) on PATH before the install. After the install and before the import, run pnpm run build-fast once in that copy: it builds plain VS Code with VS Code's own command, outside ModJolt's isolation, and without it the import fails, because a first build writes files the isolation refuses. Then set the build command with modjolt config build 'mkdir -p .build/bin && corepack enable --install-directory .build/bin pnpm && PATH="$PWD/.build/bin:$PATH" node build/next/build-fast.ts'. Ask me to approve in a terminal where node -v prints v24.22.3. If the approval says the build folder could not be brought up to date, run pnpm run build-fast once more, with that Node.js, before the import. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `2fc214a17fd2c09f63b25d54407615696a064789`.

## What it does and does not do

**The settings.** `editor.find.fontSize` is the size in pixels of the text in the Find and Replace boxes; `0`, the default, keeps the usual 13. `editor.find.fontFamily` is a font such as `Consolas, monospace`, or `editor` for the editor's own font (`editor.fontFamily`); empty, the default, keeps the usual one. Both apply at once, also while the Find box is open.

**The boxes grow.** With a larger size the boxes get taller to fit the text, and the Find widget with them, so nothing is cut off. The buttons beside the boxes stay where they are.

**Limits.** It changes the text you type, not the labels and buttons around it (the match count, the option toggles). It is the editor's Find box: the Search view in the side bar is not changed. It is a change to the source, so it works in a VS Code you build yourself (Code - OSS), not in the one downloaded from Microsoft. Code - OSS does not come set up for Microsoft's extension marketplace.

**Without ModJolt.** It is an ordinary patch. With Node.js 24.22.3 and pnpm:

```bash
git clone --depth 1 -b 1.151.0 https://github.com/microsoft/vscode.git vscode-find-widget-font-app
cd vscode-find-widget-font-app
curl -fsSL https://raw.githubusercontent.com/modjolt/vscode-find-widget-font/main/find-widget-font/patch.diff | git apply
pnpm install --frozen-lockfile
pnpm run build-fast
./scripts/code.sh
```

**Until now** the only way, shared in the request, was to change the style from the developer tools each session.

**Tests.** The checks start VS Code's own server, open a file in Chrome, open Find and Replace from the Command Palette and type a search with real keys, then read the font, the size of each box and the height of the widget, with the match count. With size 22 and Courier New, both boxes use it, grow to fit it without clipping, and the search still finds its matches. Set to 20 while the box is open, the font changes at once and the widget grows; set back to 0 it returns to 13px and its usual height. With `editor`, the boxes use the editor's font. A guard checks that without the settings the boxes use 13px and the widget keeps its usual height. VS Code's type check and its linter (oxlint) pass, and the ten other VS Code mods' checks still pass with this one.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-19, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-19. Code: VS Code 1.151.0, mod tree `2fc214a17fd2c09f63b25d54407615696a064789`. Evidence: `find-widget-font/images/find-widget-font.png` in that tree. Checks: `size`, `live`, `editor` and `stock-find`. |
| Linux | The app can run on Linux. | Not recorded. |

Checked with Node.js 24. Node.js 24.22.3 and pnpm. VS Code is large: about 5 GB on disk, and about 5 minutes to install and build on the Mac it was tested on. The download at the top needs neither Node.js nor ModJolt.

## Licence

Independent mod, not endorsed by Microsoft or the VS Code project; the code change follows VS Code's MIT licence ([UPSTREAM-LICENSE](find-widget-font/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
