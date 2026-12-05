# AGENTS.md

You are inside a Herdr Instance, currently Herdr can be integrated with:

- Claude Code
- Codex
- Antigravity

You can use and fan them out via herdr if the user ask to.

Refer to project_brief.md in docs/ for project context.

# Project Rules

- Keep changes clean, tested, and atomic.
- Never edit the same files at the same time as the other agent.

# Agent Coordination (Herdr)

- Two agents are running in this workspace:
  - `codex`: Architect, complex logic, and code reviewer.
  - `agy`: Fast scaffolder, UI/component builder, and test runner.
- Run `hc --help` if you need CLI syntax.
- When you finish a step for the other agent, notify them with:
  `hc send <target-agent> "<short message and file paths>"`
