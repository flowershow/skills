# Agent discovery test

What happens when someone with a clean machine asks their agent to "set up Flowershow"? This runs a headless Claude (Sonnet by default) on the prompts in [`prompts.json`](prompts.json) and records what it reads, what it runs, where it goes wrong and how long it takes to get a live URL.

```bash
cd evals/agent-discovery
node run.mjs --label check --check              # 1. confirm the isolation: "blocked" down to "should work"
node run.mjs --label before --dry --reps 3      # 2. run the prompts, stopping at the first publish
node report.mjs before --detail                 # 3. summary, pages, commands and final messages
```

Needs macOS, Node.js and a logged-in `claude`. Runs use your Claude plan, about $0.10 each.

**Without `--dry`, each run publishes a real anonymous site**, which expires after 7 days. Use it for one final check, not for repeats.

## Options

| Option | Default | |
| --- | --- | --- |
| `--label` | `run` | Results folder: `results/<label>/` |
| `--only` | all | Prompt ids, e.g. `setup,publish` |
| `--reps` | 1 | Runs per prompt. Single runs vary a lot, so use 3 or more to compare |
| `--parallel` | 5 | Runs at once |
| `--dry` | off | Block the Flowershow API and end each run when it first tries to publish |
| `--overlay` | none | Test pages that aren't released yet (see below) |
| `--with-skill` | off | Start with this repo's `SKILL.md` installed, to test the skill itself |
| `--skill` | this repo's | With `--with-skill`, another `SKILL.md` to compare against, e.g. the one on `main` |
| `--model` | `sonnet` | |
| `--timeout` | 600 | Seconds per run |

If the agent stops without publishing, it gets the canned `followUp` reply once. "User turns: 2" means that happened, so the target is a live URL in one turn.

## Isolation

Claude runs with permissions bypassed on live web pages, so the isolation matters. Run `--check` (and `--check --dry`, which adds the local proxy) before you rely on it, and after any change to `run.mjs` or a macOS or Claude Code update.

- **Start:** an empty folder under `/private/tmp`, or one with a few made-up files for `publish`. No `CLAUDE.md`, skills, plugins, memory or MCP servers. The folder is deleted when the run ends.
- **Shell commands** run in a deny-by-default `sandbox-exec` profile: no home folder, `fl` login, keychain, browser, local sockets (tmux, ssh-agent, Docker), local ports or launch services. `HOME` is empty, `fl` isn't installed, and writes are limited to temporary folders. Web access is open; with `--dry` or `--overlay`, only through the test's proxy, which refuses local addresses.
- **Claude's own process** runs outside that sandbox, because it needs your login. So its file tools (Read, Edit, Write) are removed and it works through the shell. Hooks are off, and tools that reach other sessions or schedule work are removed too.

This keeps an agent that wanders off away from your files. It is not a defence against a determined attacker: for that, use a separate macOS user or a virtual machine. Claude is also told your account's email address.

`results/` is ignored by git, because transcripts contain that address and the sites' claim links, which are secret. Don't commit or paste them.

## Testing pages before release

`--overlay` takes a JSON list that maps real URLs to local files or to a preview site. A local proxy then serves them in place of the live pages. Everything else is live, and web search results can't be replaced.

1. Publish the changed pages to a preview: `fl --anon <folder>`.
2. Copy [`overlay.example.json`](overlay.example.json), fill in the preview address, and list each changed page.
3. `node run.mjs --label after --dry --reps 3 --overlay my-overlay.json`, then `node report.mjs before after`.

`results/<label>/overlay.log` shows which pages were served from the overlay.
