# LLM evaluation scoreboard

Scoreboard updated: 2026-12-26T14:05:02.597Z  
Each row shows that case's latest run; filtered runs retain earlier rows for unselected cases.
Endpoint: `https://buildbuddy-ai-kappa.vercel.app/api/generate`  
Scoring: deterministic source checks for each benchmark plus the builder's own QA approval.

**Overall: 81/81 checks (100.0%) · Builder QA: 10/10 cases approved**

| Micro-project benchmark | Checks passed | Builder QA | Score |
| --- | ---: | :---: | ---: |
| Tic-Tac-Toe | 9/9 | Pass | 100.0% |
| Memory match game | 8/8 | Pass | 100.0% |
| To-do app | 8/8 | Pass | 100.0% |
| Portfolio website | 8/8 | Pass | 100.0% |
| Interactive simulation | 8/8 | Pass | 100.0% |
| Calculator | 8/8 | Pass | 100.0% |
| Pomodoro timer | 8/8 | Pass | 100.0% |
| Notes app | 8/8 | Pass | 100.0% |
| Expense tracker | 8/8 | Pass | 100.0% |
| Quiz app | 8/8 | Pass | 100.0% |

These checks inspect generated source and the builder QA result; they do not execute generated apps in a browser. Run `npm run evals` to refresh.
