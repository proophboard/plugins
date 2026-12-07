# GitHub File Viewer

Shows files of a GitHub repository, with syntax highlighting, directly inside a prooph board slice. Useful to link a slice to the code that implements it.

The source depends on the **slice status**:

| Slice status | Source |
|---|---|
| `deployed` | The file is loaded from GitHub (`raw.githubusercontent.com`) |
| anything else | The file is loaded from a **local copy** of the repository, served on `localhost` |

This way a slice that is still in progress shows your work in progress, and switches to the GitHub version once it is deployed.

## Install in prooph board

1. Click **Copy Plugin** on this page.
2. Paste it into a ` ```plugin ` block, e.g. in the details of a slice (or into a snippet and use `<!-- @import github-file-viewer -->`).
3. Open **Settings** in the plugin and configure the repository, branch, local port and one or more file paths.

## Serve the local copy

Copy `docker-compose.yml` and `nginx.conf` from this folder into the root of your repository and run:

```sh
docker compose up -d
```

The plugin requests `http://localhost:8080/<file path>`. Set `PORT` in a `.env` file or the environment to use another port (and enter it in the plugin settings).

- The port is bound to loopback only, the local repo is never exposed to the network.
- CORS headers are set because plugins run in a sandboxed iframe with origin `null`.
- Dotfiles (`.git`, `.env`, ...) are denied.

## Following the sidebar context

When the plugin sits in a sidebar that stays open (e.g. element details), the host switches the plugin to the newly shown element or slice without reloading it. The viewer listens to `pb.onContextChange`, reloads the settings stored in that element's plugin block and fetches its file(s). It follows the context of its own sidebar, not the canvas selection, so the details and SideBySide sidebars can show different elements.

## Notes

- Private repositories cannot be shown for deployed slices, since the plugin loads `raw.githubusercontent.com` without credentials.
- Files larger than 512 KB are truncated.
- Syntax highlighting is loaded from cdnjs (highlight.js, pinned with SRI). Without network access the file is shown as plain text.

## Permissions

`storage` (settings) and `model.read` (slice status).
