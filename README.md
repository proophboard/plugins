# prooph board Plugins

Community plugins for [prooph board](https://flow.prooph-board.com). Plugins are interactive, sandboxed HTML/JS blocks (` ```plugin ` code blocks) that run live in any markdown field of prooph board: element descriptions, slice details, comments, custom sidebars and more.

Browse the catalog at [plugins.prooph-board.com](https://plugins.prooph-board.com).

## Using a plugin

1. Open the plugin page in the catalog and click **Copy Plugin**.
2. In prooph board, paste the code into a markdown field inside a ` ```plugin ` block:

   ````
   ```plugin
   <!-- paste here -->
   ```
   ````

3. Optional: store the code in a snippet (Workspace > HTML editor > Manage Snippets) and embed it with `<!-- @import my-snippet -->`. Many blocks can then share one plugin and each keeps its own data.

Read the plugin's documentation first. It lists what the plugin needs (e.g. `model.read`), because plugins only get the permissions they declare in `<!-- @permissions ... -->`. Review the code before you paste it into your workspace.

Plugins are a beta feature of prooph board, see the [Plugins docs](https://flow.prooph-board.com/docs/plugins). To write your own, the [prooph-plugin skill](https://skills.prooph-board.com/skills/prooph-plugin.html) teaches your AI agent the plugin API.

## Repository structure

```
plugins/
└── [category]/
    └── [plugin-name]/
        ├── plugin.html   # The plugin code, copied 1:1 by "Copy Plugin" (required)
        ├── plugin.json   # Catalog metadata (required)
        ├── README.md     # User documentation (required)
        └── ...           # Optional: images, config files, sub folders
```

The **category** is derived from the folder, **tags** and **version** come from `plugin.json`.

### plugin.json

```json
{
  "name": "my-plugin",
  "title": "My Plugin",
  "version": "1.0.0",
  "description": "What the plugin does.",
  "tags": ["checklist"],
  "authors": ["Your Name"],
  "license": "MIT"
}
```

## Available plugins

| Plugin | Category | Description |
|---|---|---|
| [AI Agent Terminal](plugins/ai/ai-agent-terminal/) | ai | Terminal running an AI CLI agent, with your board selection pasted into its input |
| [GitHub File Viewer](plugins/integrations/github-file-viewer/) | integrations | Show GitHub files in a slice, from GitHub when deployed and from a local copy otherwise |

## Contribution

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for how to structure, test and submit a plugin.

### Reward: Free Workspace Seat

For each accepted and merged plugin contribution, you'll receive **one additional permanent free seat** on your prooph board workspace. After your PR gets accepted, we'll contact you and ask for the workspace ID that should receive the additional seat.

## Development

```bash
npm install
npm run dev     # build + serve on http://localhost:3000
```

Pushes to `main` build and deploy the catalog to GitHub Pages (`.github/workflows/deploy.yml`).

## License

MIT
