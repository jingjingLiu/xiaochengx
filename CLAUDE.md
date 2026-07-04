# Rule for Folder

- Top-level layout under this project:
  - `docs/` — product documents (PRD, TDD, Test-Case, URS, help, deployment). Tracked at `docs/.git`.
  - `code/` — implementation + configuration.
    - **Single code repo**: `.git` lives directly at `code/.git`.
    - **Multiple code repos**: each repo as `code/<repo-name>/` with its own `.git`; no `.git` at `code/.git`.
  - `trio/` — workflow artifacts (iteration/userstory/bugfix plans, gap checks). **Untracked** on purpose — contents are often in-flight plans that don't belong in product doc history.
- Repos in scope are listed in each iteration's `trio/iteration/<id>/iteration.md` `## Repos in scope` table; downstream skills read that table to resolve local paths and use `git -C <path> remote get-url origin` to resolve origin URLs.
- Always put documents under `docs/`, code/configuration under the appropriate `code/` subtree, workflow artifacts under `trio/`.
- Ask for confirmation if you're not sure which bucket a new file belongs in.

# Rule for Agent and Skill

- Agents are dispatched only by Skills. Never invoke an Agent directly.
- Users call Skills (`/trio:*` slash commands); Skills dispatch Agents with the right pre-flight checks, context, and return-contract handling.
- Direct Agent invocation bypasses the Skill's clean-tree checks, front-matter parsing, audit logging, and execution-checklist flips — treat it as a contract violation.
- When the user's intent is to write code, test scripts, or update documents, always check for a suitable Trio skill first before taking action. The skill provides the correct workflow, worktree isolation, and audit trail.

# Documentation Language

- All project documents under `docs/` (PRD / TDD / Test-Case / help / deployment) are written in: **简体中文**.
- Every Trio producer skill (`/trio:prd-management`, `/trio:tdd-management`, `/trio:testcase-management`, `/trio:local-environment`) MUST honor this language when writing or refreshing docs.
- Code / config / commit messages / agent return text are NOT governed by this rule — they follow their own conventions.
- To change the project's documentation language, re-run `/trio:init-project` and choose a different option; the section is refreshed in place.
