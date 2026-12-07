# Contributing to prooph board Plugins

Thank you for contributing! For each accepted plugin contribution you receive **one additional permanent free seat** on your prooph board workspace.

## Adding a New Plugin

### 1. Choose a Category

The category is the folder directly below `plugins/`, for example:

- `plugins/ai/` — AI agent and assistant integrations
- `plugins/integrations/` — Integrations with external tools and services
- `plugins/project-management/` — Trackers, progress charts, milestones
- `plugins/[new-category]/` — Create a new category folder if none fits

Use lowercase, hyphenated folder names.

### 2. Create the Plugin Folder

```
plugins/[category]/my-plugin/
```

The folder name must equal `name` in `plugin.json`.

### 3. Add Required Files

```
my-plugin/
├── plugin.html   # The plugin code (required)
├── plugin.json   # Metadata (required)
└── README.md     # User documentation (required)
```

Additional files and sub folders are allowed, e.g. images for the README (`_assets/`) or config files the plugin needs (like a `docker-compose.yml`). Everything in the folder is published next to the page at `/assets/[category]/[plugin-name]/`, except `README.md` and `plugin.json`.

#### plugin.html

The exact code a user pastes into a ` ```plugin ` block. The **Copy Plugin** button on the plugin page copies the entire file content to the clipboard, so keep it self-contained:

- Declare the permissions you really use: `<!-- @permissions storage model.read -->`
- Use `<!-- @theme -->` and the `--pb-*` variables, so the plugin fits light and dark mode
- Handle `pb.readOnly` and rejected promises
- Keep persisted state well below 64 KB
- No secrets, tokens, or private URLs. Pin and use SRI for external scripts you load, and document every network request the plugin makes

The [prooph-plugin skill](https://skills.prooph-board.com/skills/prooph-plugin.html) documents the full API (`window.pb`) and has a reference plugin.

#### plugin.json

```json
{
  "name": "my-plugin",
  "title": "My Plugin",
  "version": "1.0.0",
  "description": "Brief description of what the plugin does.",
  "tags": ["checklist", "qa"],
  "authors": ["Your Name"],
  "license": "MIT"
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Hyphenated identifier, equal to the folder name |
| `title` | No | Display name in the catalog (defaults to `name`) |
| `version` | Yes | Semantic version. Bump it whenever `plugin.html` changes |
| `description` | Yes | Concise description of the plugin's purpose |
| `tags` | Yes | Tags used for browsing and filtering in the catalog |
| `authors` | Yes | Author name(s) or organization |
| `license` | Yes | License identifier, e.g. `MIT` |

The category is **not** part of `plugin.json`, it is derived from the folder. Permissions shown on the page are read from the `@permissions` directive in `plugin.html`.

#### README.md

User-facing documentation, rendered on the plugin page:

````markdown
# Plugin Name

> One-sentence description.

## What it does
## Install in prooph board
## Configuration / Setup (external services, ports, ...)
## Permissions
## Known limitations
````

Reference images with a relative path, e.g. `![Screenshot](_assets/screenshot.png)`. Keep images below 500 KB.

## Building and Testing Locally

Requires Node.js 18+.

```bash
npm install
npm run dev     # build + serve on http://localhost:3000
```

Check that your plugin:

1. Appears on the overview page in the right category, with the right tags
2. Renders its README, including images
3. **Copy Plugin** puts the complete `plugin.html` into the clipboard
4. Works when pasted into a ` ```plugin ` block in prooph board (test in light and dark mode, and in a read-only workspace)

Other commands: `npm run build` (build only), `npm run serve` (serve without building).

## Pull Request Guidelines

1. **One plugin per PR**
2. Add an entry to [CHANGELOG.md](CHANGELOG.md) (see below)
3. Test locally before submitting

### Review Checklist

- [ ] `plugin.json` is valid with all required fields, `name` equals the folder name
- [ ] `plugin.html` is self-contained and declares only the permissions it needs
- [ ] `README.md` explains installation, configuration and limitations
- [ ] Images referenced in the README exist
- [ ] No secrets or private information, external requests are documented
- [ ] CHANGELOG entry added

## Changelog

Add a section for the current date to [CHANGELOG.md](CHANGELOG.md), newest first, with `### New Plugins` / `### Updated Plugins` and one `#### plugin-name vX.Y.Z` entry per plugin.

## After Acceptance

1. We'll contact you for your **prooph board workspace ID**
2. An additional free seat will be added to your workspace
3. Your plugin appears in the catalog at the next deployment

## Questions?

Open an issue in the repository.
