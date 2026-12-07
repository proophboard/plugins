# AI Agent Terminal

Embeds a terminal running an AI CLI agent (kiro-cli, Claude Code, ...) into a prooph board plugin block.
You type directly in the agent's own input, so arrow keys, ESC, `/commands` and approval prompts all work natively.

The plugin tracks your board selection (`pb.selection`, elements, slices, lanes, also in SideBySide).
Click **Paste selection** (or `Ctrl+Shift+K` while focus is outside the terminal) to paste:

```
prooph board selection: {"chapterId":"...","slices":["..."],"elements":["...","..."]}
```

The text lands in the agent's input without Enter. Add your question and send it yourself.
The paste contains ids only (plus `lanes`, `cells` and `sideBySide` when selected), to keep the agent's context small.
The agent loads names, types and details itself via the prooph board MCP.

## Run the terminal

Requires [ttyd](https://github.com/tsl0922/ttyd) and tmux 2.9+ (`window-size`). tmux is needed so the
iframe and the plugin's WebSocket share one agent session.

Create `agent-attach.sh`:

```sh
#!/bin/sh
# The plugin's hidden WebSocket connects with ?arg=input. It only types into the
# session and reports a 1x1 size, which `window-size largest` ignores.
if [ "$1" = "input" ]; then
  exec tmux attach -t agent
else
  exec tmux new -A -s agent kiro-cli
fi
```

Add to `~/.tmux.conf` (a `tmux set -g` on the command line is lost if no tmux server is running yet):

```
set -g window-size largest
```

Then start ttyd:

```sh
ttyd -W -a -i lo -p 7681 sh ./agent-attach.sh
```

- `-W` allows writing (stdin) from the browser.
- `-a` lets the plugin pass `?arg=input` to the script.
- `-i lo` binds to loopback only. Anyone who can reach the port can type into your shell, never expose it.
- Open the terminal (iframe) first. The `input` client attaches to the existing session `agent` and retries until it exists.

Optional, thin scrollbar in the terminal: the terminal page is served by ttyd, so plugin styles can't reach it.
Generate a patched index once (with ttyd running) and pass it via `-I`:

```sh
curl -s http://localhost:7681/ | sed 's#</head>#<style>.xterm-viewport{scrollbar-width:thin;scrollbar-color:rgba(128,128,128,.4) transparent}.xterm-viewport::-webkit-scrollbar{width:6px;height:6px}.xterm-viewport::-webkit-scrollbar-track{background:transparent}.xterm-viewport::-webkit-scrollbar-thumb{background:rgba(128,128,128,.4);border-radius:3px}.xterm-viewport::-webkit-scrollbar-thumb:hover{background:rgba(128,128,128,.6)}</style></head>#' > ttyd-index.html
ttyd -W -a -i lo -p 7681 -I ./ttyd-index.html sh ./agent-attach.sh
```

Regenerate the file after upgrading ttyd.

For other harnesses, swap `kiro-cli` in the script for `claude`, `codex`, etc.
The paste is plain text sent as bracketed paste, so it works with any terminal agent that supports it.

## Install in prooph board

Needs the prooph-plugin skill/API version with `pb.selection` (v1.2.x).

1. Click **Copy Plugin** on this page. Then either paste it directly into a ` ```plugin ` block, or (recommended) create a snippet: Workspace > HTML editor > Manage Snippets, slug e.g. `agent-terminal`, content = the copied code.
2. Put the plugin where it stays open while you work (e.g. a custom sidebar), or in any markdown field:

````
```plugin
<!-- @import agent-terminal -->
```
````

3. Click the gear icon in the plugin to change host:port (default `localhost:7681`).

## Known limitations (untested)

- The plugin sandbox / browser may block `http://localhost` iframes or `ws://localhost` connections
  (CSP, mixed content; Safari is stricter). Test in the HTML editor (Ctrl+E) first.
- The shortcut only fires when focus is in the plugin document. Key events inside the terminal iframe
  never reach the plugin, so use the button while typing in the terminal.
- Not every TUI honors bracketed paste. If the paste submits early or is garbled, report it and we switch to plain text.
- No ttyd auth/`-O` origin check support (the sandboxed iframe has origin `null`). Rely on `-i lo`.
- The second WebSocket client reports a 1x1 size, which `window-size largest` ignores, so it can't shrink the visible terminal.
- At most 50 items per list are pasted.
