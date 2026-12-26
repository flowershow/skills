# Agent discovery test

What happens when someone with a clean machine asks their agent to "set up Flowershow"? This runs a headless Claude (Sonnet by default) on the prompts in [`prompts.json`](prompts.json) and records what it reads, what it runs, where it goes wrong and how long it takes to get a live URL.

```bash
cd evals/agent-discovery
node run.mjs --label check --check              # 1. confirm the isolation (read results/check/isolation.jsonl)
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
| `--model` | `sonnet` | |
| `--timeout` | 600 | Seconds per run |

If the agent stops without publishing, it gets the canned `followUp` reply once. "User turns: 2" means that happened, so the target is a live URL in one turn.

## Isolation

Each run starts in an empty folder under `/private/tmp`, or one with a few made-up files for `publish`. Claude starts with no `CLAUDE.md`, skills, plugins, memory or MCP servers (`--safe-mode --strict-mcp-config`). Its commands get an empty `HOME` and no `fl` on the `PATH`. A `sandbox-exec` profile blocks your personal files, your `fl` login, the browser, and writes outside the temporary folders.

Two things do get through: Claude is told your account's email address, and it can read the macOS keychain files it needs for its own login.

`results/` is ignored by git, because transcripts contain that address and the sites' claim links, which are secret. Don't commit or paste them.

## Testing pages before release

`--overlay` takes a JSON list that maps real URLs to local files or to a preview site. A local proxy then serves them in place of the live pages. Everything else is live, and web search results can't be replaced.

1. Publish the changed pages to a preview: `fl --anon <folder>`.
2. Copy [`overlay.example.json`](overlay.example.json), fill in the preview address, and list each changed page.
3. `node run.mjs --label after --dry --reps 3 --overlay my-overlay.json`, then `node report.mjs before after`.

`results/<label>/overlay.log` shows which pages were served from the overlay.
