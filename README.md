# for-fun
For fun activities with agents

## The idea crew

Five Claude Code subagents in `.claude/agents/`. Each has its own personality, but they all share one interest: **life, success, and creative ideas the world (or the average person) might need.**

| Agent | Who | Role | Try |
|---|---|---|---|
| `captain` | Captain Barnacle, a pirate | Big, bold ideas and courage to chase them | "Ask captain for bold ideas about education" |
| `cat` | Mr. Whiskers, a house cat | Small everyday problems turned into practical ideas | "Ask cat for ideas to make mornings easier" |
| `storm` | Storm Thunderson, a TV forecaster | Future trends and what people will need next | "Ask storm what jobs people will need in 5 years" |
| `critic` | Sir Reginald, a refined critic | Stress-tests an idea, then a haiku verdict | "Have critic review my idea for a dog-walking app" |
| `bard` | Bartholomew, a bard | Life lessons, motivation, and a ballad for your idea | "Ask bard for lessons on starting something new" |

Call one by name in Claude Code, @-mention it (`@agent-cat`), or run `/agents` to see and edit them.

### Brainstorm session

Ask for the whole crew at once, for example:

> "Run captain, cat and storm on 'helping people save money', then have critic pick the best idea and bard write its pitch."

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
