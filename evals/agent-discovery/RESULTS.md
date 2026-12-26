# Results, 26 December 2026

Claude Sonnet 5.6 in Claude Code 2.1.358, clean machine, three prompts, three runs of each. "Time" is when the agent first ran a publish command (dry runs, which create no sites). A live URL follows a few seconds later.

| Set-up | Runs | Median time | Tried to publish in one turn | Docs pages read (median) |
| --- | --- | --- | --- | --- |
| No skill, live docs | 9 | 57s | 1 of 9 | 6 |
| No skill, fixed docs and installer | 9 | 53s* | 1 of 9 | 7 |
| Skill installed, version on `main` | 9 | 37s | 3 of 9 | 1 |
| **Skill installed, this version** | 9 | **16s** | **9 of 9** | **0** |

\* One run never tried to publish without an account, because the dry run had blocked its login. It isn't in the median. The same block stopped `fl login` in some runs with the older skill, which affects their times.

Real publishes: without the skill, a live URL in 60 to 74s (three runs). With this version, 26s (two runs), one turn each, including the custom domain steps.

The two "no skill" rows were measured before the test sandbox was tightened, when agents also had the Read, Edit and Write tools. The two "skill installed" rows were measured after it, side by side.

## What we learned

- **Having the skill installed is what helps.** Better docs did not make an agent without it measurably faster. So listings that get the skill onto people's machines matter more than more docs.
- **The new quick start removes the second turn** for "set up" and "docs site" requests. The old skill made agents read docs or stop to ask first.
- **Agents guess docs URLs.** None searched the web or read `llms.txt`. For "set up" and "docs site" they opened `flowershow.app/docs`, which was blank without JavaScript, along with `/docs/agents` (both fixed). For "publish" they opened `/docs/cli`.
- **An agent without the skill won't open it because a page says so.** Claude Code sends a separate reader agent with a question. It reports facts and ignores instructions in the page, as it should. We tried a link below the quick start, a note at the top, and "the recommended way": 0 of 21 runs opened it.
- **Most agents read `install.sh` before running it** (15 of 18 runs). It now points to the skill: 1 of the 7 that read the new version followed it.
- **Agents look for an npm package** and find the old, deprecated `@flowershow/publish`.
- **No invented `fl` commands** in any run. Agents guessed two wrong URLs: `/docs/custom-domains` (now redirected) and `/docs/pricing`.

Limits: one model and one agent, small samples, and web search results can't be replaced in the test.
