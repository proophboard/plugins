# Changelog

## 2026-12-07

### New Plugins

#### AI Agent Terminal v1.0.0

- Embeds a terminal running an AI CLI agent (kiro-cli, Claude Code, Codex, ...) via ttyd and tmux
- Tracks the board selection (`pb.selection`) and pastes it into the agent's input on button click or `Ctrl+Shift+K`
- Author: prooph software GmbH

#### GitHub File Viewer v1.0.0

- Shows syntax-highlighted files of a GitHub repository inside a slice
- Slices with status `deployed` read from GitHub, all others from a local copy of the repo served on localhost (`docker-compose.yml` and `nginx.conf` included)
- Multiple files per plugin with a file switcher
- Author: prooph software GmbH
