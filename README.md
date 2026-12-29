# Flowershow Skills

[![skills.sh](https://skills.sh/b/flowershow/skills)](https://skills.sh/flowershow/skills)

Agent skills for [Flowershow](https://flowershow.app) — gives your AI assistant everything it needs to publish and manage Flowershow sites.

This is the only maintained Flowershow skill repo. The older `flowershow/agent-skills` repo (with a `site-setup` skill) is superseded; its config walkthrough is now part of `SKILL.md` here. If you installed the skill from `flowershow/flowershow` or `flowershow/agent-skills`, it no longer updates: install it again from here.

**AI agents:** to set up or publish a site now, read [`SKILL.md`](https://raw.githubusercontent.com/flowershow/skills/main/SKILL.md) and follow it. Installing it is optional.

## Installation

The skill is a single file, [`SKILL.md`](https://raw.githubusercontent.com/flowershow/skills/main/SKILL.md). No Node.js or npm needed: installing it just means putting that file in your agent's skills folder.

**Easiest: ask your agent** (Claude Code, Codex, Cursor or any agent with a terminal):

> Install the Flowershow skill from https://raw.githubusercontent.com/flowershow/skills/main/SKILL.md into your skills folder.

**Or with one command:**

```bash
# Claude Code
mkdir -p ~/.claude/skills/flowershow && curl -fsSL https://raw.githubusercontent.com/flowershow/skills/main/SKILL.md -o ~/.claude/skills/flowershow/SKILL.md

# Codex (and other agents that read ~/.agents/skills)
mkdir -p ~/.agents/skills/flowershow && curl -fsSL https://raw.githubusercontent.com/flowershow/skills/main/SKILL.md -o ~/.agents/skills/flowershow/SKILL.md

# Cursor
mkdir -p ~/.cursor/skills/flowershow && curl -fsSL https://raw.githubusercontent.com/flowershow/skills/main/SKILL.md -o ~/.cursor/skills/flowershow/SKILL.md
```

For the Claude apps (claude.ai, desktop, mobile) and ChatGPT, download [flowershow.zip](https://github.com/flowershow/skills/releases/latest/download/flowershow.zip) and upload it in the app's skills settings. See [flowershow.app/docs/agents/supported-agents](https://flowershow.app/docs/agents/supported-agents) for per-agent steps.

**As a plugin** (skill plus the Flowershow MCP connector):

```bash
# Claude Code
/plugin install flowershow --marketplace flowershow/skills
# or: claude plugin marketplace add flowershow/skills && claude plugin install flowershow@flowershow

# Codex
codex plugin marketplace add flowershow/skills
```

The repo carries manifests for Cursor (`.cursor-plugin/`) and Codex (`.codex-plugin/`, `.agents/plugins/`) at the root. The Claude Code plugin lives in [`plugins/flowershow/`](plugins/flowershow), listed by the root `.claude-plugin/marketplace.json`; it is a folder of its own so it holds only the plugin's Markdown, JSON and logo, which is what Anthropic's plugin directory accepts (submit that folder, not the repo root). The root `SKILL.md`, `.mcp.json` and `assets/logo.png` are canonical; `skills/flowershow/SKILL.md` and the copies in `plugins/flowershow/` are kept in sync by `scripts/sync-skill-version.mjs` (CI fails if they drift). The Claude copy of `.mcp.json` leaves out the server's `extensions` (OpenAI's auth setting), which Anthropic's directory refuses. The Claude copy of `SKILL.md` leaves out the step that installs `fl`, which the directory also refuses: there the skill publishes with the connector, or asks you to install `fl` yourself. The changed lines are in `scripts/claude-plugin-skill.mjs`.

For OpenAI's plugin directory (ChatGPT and Codex), `.codex-plugin/plugin.json` carries the listing, review test cases and release notes under `interface` and `extensions.com.openai`, and `.mcp.json` declares the connector's auth as `mixed` (publish without an account, OAuth sign-in for account tools). Each release attaches `flowershow-openai-plugin.zip` (`.codex-plugin/`, `.mcp.json`, `skills/`, `assets/`) to upload at platform.openai.com/plugins.

**Optional, if you already use Node.js:** `npx skills add flowershow/skills --global` installs it for every agent it detects (add `-y -a claude-code -a codex -a cursor` to skip the prompts).

## What the skill does

Once installed, your assistant can:

- Tell you which files it is publishing, where to, and anything it will remove, every time it publishes; it stops to ask only when something looks private, files would be deleted, or the files aren't what you asked for
- Install and log in to the `fl` CLI, then publish a folder or file, list, update, and delete sites
- Publish without an account (`fl --anon`) when you just want a link now, and hand you the claim link
- Publish HTML pages as-is (with their CSS, JS and data files) alongside Markdown
- Convert documents (docx, pptx, pdf, …) to Markdown and publish them
- Configure your site with `config.json` and style it with `custom.css`
- Walk you through complex setups (custom domain, comments, GitHub connection) step by step

## What it runs, sends and fetches

The plugin has no hooks, scripts or bundled code. It contains the skill's instructions and one MCP server reference. Everything it sends goes to Flowershow, and only when you ask to publish:

- **Flowershow connector** (plugin only): `.mcp.json` adds the remote MCP server `https://flowershow.app/api/mcp`. Its `publish` tool uploads the files you ask your assistant to publish to Flowershow. Signed in, they go to a site in your account. Without an account you get a temporary unlisted link (a random address that search engines don't index) and a claim link; the site is deleted after 7 days unless you claim it. The connector asks you to sign in to Flowershow when you want to keep a site or work with your sites (`list-sites`, `list-files`, `read-file`, `claim-site`).
- **`fl` CLI**: when the agent has a terminal, the skill installs `fl` from the [flowershow/flowershow](https://github.com/flowershow/flowershow) GitHub releases (via `apps/cli/install.sh`) and runs it to publish the folder or file you choose to flowershow.app. The Claude Code plugin's copy of the skill doesn't install `fl`; it uses `fl` only if you already have it. `fl login` signs in through cloud.flowershow.app in your browser.
- **Docs**: the skill fetches pages from `https://flowershow.app/docs` (`.md` versions) to look up configuration details.

Privacy policy: [flowershow.app/privacy](https://flowershow.app/privacy). Help: [flowershow.app/support](https://flowershow.app/support).

## Testing what a new agent finds

[`evals/agent-discovery`](evals/agent-discovery) asks a headless Claude on a clean machine to "set up Flowershow" and records what it reads, what goes wrong and how long it takes to get a live URL.

## Releasing

Add a changeset with `npx changeset` in your PR. On merge, the release workflow opens a "version" PR that bumps `package.json`, the `metadata.version` in `SKILL.md`, the plugin manifests and `CHANGELOG.md`, and refreshes `skills/flowershow/SKILL.md`. When the version PR merges, the release gets `flowershow.zip` and `flowershow-openai-plugin.zip` attached. Before uploading a new OpenAI package, update `publication.release_notes` in `.codex-plugin/plugin.json`.
