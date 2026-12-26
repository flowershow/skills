# Results, 26 December 2026

Claude Sonnet 5.6 in Claude Code 2.1.358, clean machine, three prompts. "Time" is when the agent first ran a publish command (dry runs, which create no sites). A live URL follows a few seconds later.

| Set-up | Runs | Median time | Done in one turn | Docs pages read (median) | Read the skill |
| --- | --- | --- | --- | --- | --- |
| Before: live docs, no skill | 9 | 57s | 1 of 9 | 6 | 0 |
| After: fixed docs and installer, no skill | 9 | 53s* | 1 of 9 | 7 | 1 |
| **After: this skill already installed** | 6 | **17s** | **6 of 6** | **0** | 6 |

\* One run never tried to publish without an account, because the dry run had blocked its login. It isn't in the median.

Real publishes: before, a live URL in 60 to 74s (three runs). With the skill, 26s (two runs), one turn each, including correct custom domain steps.

## What we learned

- **Installing the skill beforehand is what helps.** Better docs did not make a cold agent measurably faster. So listings that get the skill onto people's machines matter more than more docs.
- **Agents guess `flowershow.app/docs`.** None searched the web or read `llms.txt`. That page was blank without JavaScript, along with `/docs/agents` (now fixed).
- **A cold agent won't open a skill because a page tells it to.** Claude Code sends a separate reader agent with a question. It reports facts and ignores instructions in the page, as it should. We tried a link below the quick start, a note at the top, and "the recommended way": 0 of 21 runs opened it.
- **Every cold agent reads `install.sh` before running it.** It now points to the skill. 1 of 9 followed it.
- **Cold agents stop before publishing** when asked to "set up" a site, and ask first. That is reasonable, and it is why they need a second turn.
- **Agents look for an npm package** and find the old, deprecated `@flowershow/publish`.
- **No invented `fl` commands** in any run. Agents did guess one wrong URL, `/docs/custom-domains` (now redirected).

Limits: one model and one agent, small samples, and web search results can't be replaced in the test.
