# for-fun
For fun activities with agents

## Silly subagents

Custom Claude Code subagents live in `.claude/agents/`. Open Claude Code in this repo and ask for one by name, or let Claude pick based on what you ask.

| Agent | What it does | Try |
|---|---|---|
| `pirate-narrator` | Retells anything as a pirate adventure plus a sea shanty | "Use pirate-narrator to narrate the git log" |
| `haiku-critic` | Pretentious critic who reviews anything in three haiku | "Have haiku-critic review this README" |
| `conspiracy-cat` | Mr. Whiskers explains topics via harmless cat conspiracies | "Ask conspiracy-cat why Mondays exist" |
| `dramatic-weatherman` | Breaking-news forecast for things that aren't weather | "Get dramatic-weatherman to forecast my week" |
| `medieval-bard` | Turns small events into epic olde-English ballads | "Have medieval-bard sing about my lost sock" |

You can also mention one directly with `@agent-pirate-narrator`, or run `/agents` to see, edit or create more.

### Make your own

Add a file `.claude/agents/<name>.md`:

```markdown
---
name: my-agent
description: When Claude should use this agent.
tools: Read, Glob, Grep
---

The agent's personality and instructions go here.
```
