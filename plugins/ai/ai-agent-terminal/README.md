# AI Agent Terminal

Embeds a terminal running an AI CLI agent (kiro-cli, Claude Code, ...) into a prooph board plugin block.
You type directly in the agent's own input, so arrow keys, ESC, `/commands` and approval prompts all work natively.

The plugin tracks your board selection (`pb.selection`, elements, slices, lanes, also in SideBySide).
Click **Paste selection** (or `Ctrl+Shift+K` while focus is outside the terminal) to paste:

```
my selection on prooph board: {"workspaceId":"...","openChapterId":"...","selection":{"slices":[...],"elements":[{"id":"...","type":"command","name":"..."}]}}
```

The text lands in the agent's input without Enter. Add your question and send it yourself.
The paste contains ids, names, types and slice status, not full details. The agent can load the rest via the prooph board MCP.

## Run the terminal

Requires [ttyd](https://github.com/tsl0922/ttyd) and tmux. tmux is needed so the iframe and the
plugin's WebSocket share one agent session.

```sh
tmux set -g window-size latest
ttyd -W -i lo -p 7681 tmux new -A -s agent kiro-cli
```

- `-W` allows writing (stdin) from the browser.
- `-i lo` binds to loopback only. Anyone who can reach the port can type into your shell, never expose it.
- `tmux new -A -s agent <cmd>` attaches to session `agent` or creates it running `<cmd>`.

Other harnesses, same pattern, just swap the command:

```sh
ttyd -W -i lo -p 7681 tmux new -A -s agent claude
ttyd -W -i lo -p 7681 tmux new -A -s agent codex
```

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
- The second WebSocket client can influence tmux window size, hence `window-size latest`.
- At most 50 items per list are pasted.
