# Flowershow plugin for Claude Code

Publish what you made in an AI session as a website: Markdown, HTML pages, notes and docs. Say "publish this" or "put this online" and get a link to share. Without a [Flowershow](https://flowershow.app) account the link is temporary and unlisted; sign in to keep the site.

## Install

```bash
/plugin install flowershow --marketplace flowershow/skills
# or: claude plugin marketplace add flowershow/skills && claude plugin install flowershow@flowershow
```

## What it contains

- `skills/flowershow/SKILL.md`: the Flowershow skill. It tells Claude how to publish a folder or file with the `fl` CLI or the Flowershow connector, show you the file list before publishing, hand you the temporary link and the claim link when you have no account, convert documents to Markdown, and configure a site (`config.json`, `custom.css`, custom domain, comments).
- `.mcp.json`: the remote Flowershow MCP server, `https://flowershow.app/api/mcp`.

## What it runs, sends and fetches

The plugin has no hooks, scripts or bundled code. Everything it sends goes to Flowershow, and only when you ask to publish:

- **Flowershow connector**: the MCP server's `publish` tool uploads the files you ask Claude to publish to Flowershow. Signed in, they go to a site in your account. Without an account you get a temporary unlisted link (a random address that search engines don't index) and a claim link; the site is deleted after 7 days unless you open the claim link and sign in to keep it.
- **`fl` CLI**: if `fl` is installed, the skill runs it to publish the folder or file you choose to flowershow.app. The skill never downloads or installs `fl`. Without it, Claude publishes with the connector, or asks you to install `fl` yourself from [flowershow.app/docs/cli](https://flowershow.app/docs/cli). `fl login` signs in through cloud.flowershow.app in your browser.
- **Docs**: the skill fetches pages from `https://flowershow.app/docs` (`.md` versions) to look up configuration details.

Privacy policy: [flowershow.app/privacy](https://flowershow.app/privacy). Help: [flowershow.app/support](https://flowershow.app/support). Source: [github.com/flowershow/skills](https://github.com/flowershow/skills). License: MIT.
