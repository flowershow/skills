# flowershow-skills

## 1.8.1

### Patch Changes

- [#36](https://github.com/flowershow/skills/pull/36) [`1f6d39e`](https://github.com/flowershow/skills/commit/1f6d39e8d0938ededc5931c25f1961179ab1fc9e) Thanks [@olayway](https://github.com/olayway)! - Claude Code plugin: the skill no longer installs `fl`. If `fl` is missing, Claude publishes with the Flowershow connector that comes with the plugin, or asks you to install `fl` from https://flowershow.app/docs/cli. Other copies of the skill still install it. All copies now say what publishing without an account gives you: a temporary unlisted link (a random address that search engines don't index, deleted after 7 days) that you claim by signing in.

## 1.8.0

### Minor Changes

- [#35](https://github.com/flowershow/skills/pull/35) [`b4291b7`](https://github.com/flowershow/skills/commit/b4291b73d9b73eeb4e90dd5f014138591f8e3481) Thanks [@rufuspollock](https://github.com/rufuspollock)! - Use the new commands in `fl` 2.13.0: connect a custom domain (`fl domain`), create a site from a GitHub repository (`fl create --from-github`) and get a payment link (`fl upgrade`). The dashboard steps stay for older versions of `fl`. Also: `fl` now waits until files are published, stops on a mistake in `config.json`, and skips agent folders such as `.claude`.

- [#34](https://github.com/flowershow/skills/pull/34) [`74cc9a7`](https://github.com/flowershow/skills/commit/74cc9a79f0e5d1607b48b7c5a05f2ee582dd1ba5) Thanks [@rufuspollock](https://github.com/rufuspollock)! - Start with a quick start for a new site: install `fl` without sudo, write starter pages in an empty folder, publish without an account, then check and report the link. Add step-by-step custom domain instructions. Correct where the claim token is kept.

### Patch Changes

- [#32](https://github.com/flowershow/skills/pull/32) [`e21d25c`](https://github.com/flowershow/skills/commit/e21d25c708f157068375cc7c67ecfaeb6c1402c5) Thanks [@rufuspollock](https://github.com/rufuspollock)! - Flowershow skill: warn that frontmatter is YAML, say which values to quote, and how to check it parses (invalid frontmatter silently drops the page title).

- [#28](https://github.com/flowershow/skills/pull/28) [`0522e42`](https://github.com/flowershow/skills/commit/0522e42185ff04364da90925a7f0fcf39a976540) Thanks [@rufuspollock](https://github.com/rufuspollock)! - Say plainly that a GitHub-connected site can use a private repository, and that a subfolder of a repo can be published by setting the root directory. Agents were telling users the repo had to be public or falling back to the CLI.

## 1.7.6

### Patch Changes

- [#30](https://github.com/flowershow/skills/pull/30) [`4f53f84`](https://github.com/flowershow/skills/commit/4f53f84841d67ade4b9129a8f0c85556a5afd122) Thanks [@olayway](https://github.com/olayway)! - New package version for resubmitting the plugin to OpenAI's directory after the 1.7.5 review asked for working reviewer credentials. No changes to the plugin or skill.

## 1.7.5

### Patch Changes

- [#26](https://github.com/flowershow/skills/pull/26) [`0d3e5da`](https://github.com/flowershow/skills/commit/0d3e5da51bd185b6035bcc9791b25226a26de41c) Thanks [@olayway](https://github.com/olayway)! - OpenAI review test cases: the third negative case is now "draft a page but don't publish it yet" (no publish call) instead of posting to WordPress, whose outcome depended on which other plugins the reviewer's ChatGPT offers. The delete case now expects a pointer to the dashboard only, since it runs right after publishing to the account.

## 1.7.4

### Patch Changes

- [#24](https://github.com/flowershow/skills/pull/24) [`5e0f1d5`](https://github.com/flowershow/skills/commit/5e0f1d501efb9f031e640416ecbfe43b18eb6edc) Thanks [@olayway](https://github.com/olayway)! - OpenAI review test cases: the prompts that create or find a site (bakery page, houseplant site, bakery FAQ) now name Flowershow, so ChatGPT reliably uses the plugin instead of answering in the chat.

## 1.7.3

### Patch Changes

- [#22](https://github.com/flowershow/skills/pull/22) [`57d567f`](https://github.com/flowershow/skills/commit/57d567f003f5797c9f6ca5735b6c115b1bb8e9d5) Thanks [@olayway](https://github.com/olayway)! - OpenAI review test cases: keep the bakery site (sign in and claim it) before editing it, and give the first case every detail of the bakery so ChatGPT builds the page without asking questions.

## 1.7.2

### Patch Changes

- [#18](https://github.com/flowershow/skills/pull/18) [`fa43439`](https://github.com/flowershow/skills/commit/fa43439429f3c976cb72c9c868a089c907861356) Thanks [@olayway](https://github.com/olayway)! - Point chat apps to one Flowershow connector URL (`https://flowershow.app/api/mcp`): it publishes without an account and asks the user to sign in when they want to keep a site or update their sites. Replaces `https://flowershow.app/api/mcp/account`, which no longer exists.

- [#21](https://github.com/flowershow/skills/pull/21) [`c48b866`](https://github.com/flowershow/skills/commit/c48b866ffed0f15fa98f67c1b52f52aea39f4306) Thanks [@olayway](https://github.com/olayway)! - Prepare the plugin for OpenAI's plugin directory (ChatGPT and Codex): listing details, five positive and three negative review test cases and release notes in `.codex-plugin/plugin.json`, the connector's `mixed` auth (publish without an account, sign in for account tools) in `.mcp.json`, and a `flowershow-openai-plugin.zip` package on each release. The skill now mentions plans only when the user asks and links to the pricing page instead of walking them to billing.

## 1.7.1

### Patch Changes

- [#19](https://github.com/flowershow/skills/pull/19) [`eccd6a0`](https://github.com/flowershow/skills/commit/eccd6a027abc7d15b181e0d25939f0987b72966f) Thanks [@olayway](https://github.com/olayway)! - Move the Claude Code plugin to `plugins/flowershow/`, a folder with only the skill, the MCP server reference, the logo and a README, so it passes Anthropic's plugin directory policy (no package.json, lockfile or scripts). The marketplace now points there; install commands are unchanged.

- [#16](https://github.com/flowershow/skills/pull/16) [`c2ad261`](https://github.com/flowershow/skills/commit/c2ad261f07fbaf30ced69d4b995a4e1a5c576012) Thanks [@olayway](https://github.com/olayway)! - Point chat apps to the signed-in Flowershow connector (`https://flowershow.app/api/mcp/account`) for publishing to the user's account, keep `https://flowershow.app/api/mcp` for trying it without an account, and drop the "beta" label.

## 1.7.0

### Minor Changes

- [#14](https://github.com/flowershow/skills/pull/14) [`aae5565`](https://github.com/flowershow/skills/commit/aae5565c8a2252abe0ba00c9f32251a06dca7c1d) Thanks [@rufuspollock](https://github.com/rufuspollock)! - With every publish (first publish, update, `--anon` or the connector), the skill tells the user which files are going out, to which site, and what will be removed. It stops to ask first only when a file looks private, the publish would delete files, it is a first publish the user hasn't asked for, or the files differ from what the user asked for.

## 1.6.1

### Patch Changes

- [`8ab15f7`](https://github.com/flowershow/skills/commit/8ab15f7bdd28633c601ea653f8f3a4bc66eea28f) Thanks [@olayway](https://github.com/olayway)! - Fix the SKILL.md description so its YAML frontmatter parses again. A `: ` inside the unquoted description made `npx skills add flowershow/skills` find no skills.

## 1.6.0

### Minor Changes

- [#12](https://github.com/flowershow/skills/pull/12) [`ba82ef8`](https://github.com/flowershow/skills/commit/ba82ef82331b0ef3a9aa8374f7c40a287f7f82a7) Thanks [@rufuspollock](https://github.com/rufuspollock)! - Install Flowershow as a plugin in Claude Code, Cursor and Codex (skill plus the Flowershow MCP connector), download the skill as `flowershow.zip` from each release, and trigger the skill on "publish this", "put this online" and "share this as a website".

- [#10](https://github.com/flowershow/skills/pull/10) [`8f35a6b`](https://github.com/flowershow/skills/commit/8f35a6bd340a46bfdc98a378347baeb710c0cffe) Thanks [@rufuspollock](https://github.com/rufuspollock)! - Make listing pages (blog indexes, grids, archives, team pages) in plain Markdown: the zero-config `blog/` folder, ` ```blog ` / ` ```list ` blocks and `layout: list`. `<List />` is now legacy.

## 1.5.0

### Minor Changes

- [#8](https://github.com/flowershow/skills/pull/8) [`7687fc3`](https://github.com/flowershow/skills/commit/7687fc3a4a772b5c7bba26f420603d106a069446) Thanks [@rufuspollock](https://github.com/rufuspollock)! - Get reviewer feedback with annotations: publish with `fl --annotations`, read notes with `fl annotations pull`, apply them and `fl annotations resolve`.

## 1.4.0

### Minor Changes

- [#6](https://github.com/flowershow/skills/pull/6) [`a1acf18`](https://github.com/flowershow/skills/commit/a1acf182c7c849f32fa2468efba34c34ce9738d4) Thanks [@rufuspollock](https://github.com/rufuspollock)! - Point chat apps that can't run `fl` (claude.ai, ChatGPT) to the Flowershow connector (beta, flowershow/flowershow bead flowershow-5fv): use its `publish` tool when available, otherwise tell the user to add `https://flowershow.app/api/mcp` in their connector settings.

## 1.3.0

### Minor Changes

- [#4](https://github.com/flowershow/skills/pull/4) [`d3c51b8`](https://github.com/flowershow/skills/commit/d3c51b8fc3884a4c3ce78552db156c3a7452c21d) Thanks [@rufuspollock](https://github.com/rufuspollock)! - Add anonymous publishing (flowershow/flowershow, bead flowershow-z4f): when the user isn't logged in and just wants a link, use `fl --anon --yes <path>` and paste the claim link to them verbatim (the site expires in 7 days unless claimed). Prefer `fl login` for anything to keep or use with a custom domain. Cloud and headless agents can authenticate with `FLOWERSHOW_TOKEN`. Requires fl 2.5.0+ for `--anon`.

## 1.2.0

### Minor Changes

- [#1](https://github.com/flowershow/skills/pull/1) [`bfbd99f`](https://github.com/flowershow/skills/commit/bfbd99ff1af544aebb6c2005f47a2e5c8fdc2202) Thanks [@rufuspollock](https://github.com/rufuspollock)! - Pre-launch audit of the AI publishing workflow (flowershow/flowershow#1401):

  - Add CLI install steps (install script, no-sudo fallback, Windows) and warn against the deprecated npm packages.
  - Make `fl login` agent-friendly (run in background, read the URL, confirm with `fl whoami`).
  - Warn about first-publish name clashes: `fl` silently syncs into (and deletes files from) an existing site with the same name.
  - Treat HTML as a first-class publish target, with rules for assets, URLs, caching and HTML inside Markdown.
  - Add guidance for publishing docx/pdf/pptx etc. by converting to Markdown with pandoc or markitdown (phase 1 of flowershow/flowershow#1403).
  - Merge the config.json walkthrough from the retired `flowershow/agent-skills` `site-setup` skill.
  - Fix the premium key list (add `head`, clarify `showBuiltWithButton` and page-level `image`) and the dashboard URL (`https://cloud.flowershow.app`).
  - Keep `SKILL.md` `metadata.version` in sync with the release version, and add the missing `package-lock.json` so the release workflow's `npm ci` can run.

### Patch Changes

- [#3](https://github.com/flowershow/skills/pull/3) [`f53113d`](https://github.com/flowershow/skills/commit/f53113d26eae9d835343c95cc93440b8d79ebe91) Thanks [@rufuspollock](https://github.com/rufuspollock)! - Update for fl 2.4.0 (flowershow/flowershow#1406): `--yes` no longer overwrites an existing site with the same name; use `--name` or `--overwrite`. Exit codes are now reliable, including `fl whoami`.

## 1.1.0

### Minor Changes

- Initial release — moved from `flowershow/flowershow` monorepo to dedicated repo
