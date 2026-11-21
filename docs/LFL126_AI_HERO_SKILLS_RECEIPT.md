# LFL-126: Shared AI Hero workflow skills

Status: documentation and local skill installation complete.

## Outcome

Installed the workflow skills for this user's local Codex and ChatGPT desktop
sessions and adapted their instructions to the shared playground workflow and
reHEARse controls. The skills are available from worktrees, including those
outside `/home/miko/Documents/playground`, through the user-level skill path
`/home/miko/.agents/skills`. A custom `playground-workflow` routing skill
provides an implicit session entrypoint for ChatGPT Work when the task matches
this workspace. `/home/miko/.codex/AGENTS.md` routes Codex sessions, including
detached worktrees, through the shared project instructions.

Root `AGENTS.md` now directs every reHEARse session to read the shared
playground `AGENTS.md`, workflow, and skill catalog when available. This also
works for `/tmp` worktrees. The project's own controls remain authoritative
for Work IDs, tests, commits, release, and deployment.

## Installed skills

- `grill-with-docs`, `grilling`, `domain-modeling`
- `to-spec`, `to-tickets`
- `implement`, `tdd`, `code-review`
- `pr`, `retro`, `writing-for-agents`
- `playground-workflow` (custom local router)

The upstream `setup-matt-pocock-skills` skill was intentionally excluded. Its
per-repository tracker setup can initialize remotes and alter project docs;
these skills instead follow existing local work ledgers and controls.

## Invocation

- ChatGPT Work: select via `@`, for example `@grill-with-docs`.
- Codex: use `/skills`, then mention `$grill-with-docs` or another skill.
- A fresh session or host refresh may be needed after installation.

The `grill-with-docs` skill reads its sibling `grilling` and
`domain-modeling` instructions. `implement` uses the local review workflow.
No skill assumes that a `Skill` tool, issue tracker, or subagent is available.

## Source and local adaptation

Upstream: <https://github.com/mattpocock/skills>, branch `main`, commit
`abeeaf95660ba9e8b7c753eb38f441ca707a8823`, retrieved 2026-11-21 with the
Codex Skill Installer. The upstream project is MIT licensed; the license text
and attribution are retained in the playground skill catalog.

Adaptations include repository-policy precedence; bounded, user-led grilling;
local specs/tickets instead of automatic tracker publication; test use only
when requested or required by project rules; no mandatory subagents; no
automatic commits, PR publication, or deployment; and evidence-based review
and handoff.

## Verification

- Reviewed the source skills and their supporting files before installation.
- Confirmed the upstream revision and license from the source repository.
- Read back the shared and reHEARse onboarding instructions.
- Checked skill frontmatter, expected names, references, and install target.
- `git diff --check` passed for the reHEARse documentation changes.
- No application tests, build, production operation, or deployment were run;
  this change affects agent workflow documentation and local skill files only.

## Limit

Standalone skills are installed for local desktop Codex/ChatGPT use. A remote
or cloud ChatGPT Work session with no access to this host's user-level skills
may require packaging these skills as an account/workspace plugin. The shared
`AGENTS.md` tells sessions to report that limitation instead of claiming the
skills loaded.
