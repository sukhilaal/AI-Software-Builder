<div align="center">

# AI Software Builder

Turn a plain-language idea into a working website or browser game.

<a href="https://buildbuddy-ai-kappa.vercel.app/"><img src="https://img.shields.io/badge/LIVE%20APP-Open%20AI%20Software%20Builder-c51f33?style=for-the-badge&logo=vercel&logoColor=white" alt="Open the live AI Software Builder app" /></a>

<br />

<img src="https://img.shields.io/badge/Next.js-16-111111?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16" />
<img src="https://img.shields.io/badge/React-19-149eca?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
<img src="https://img.shields.io/badge/TypeScript-5.9-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.9" />
<img src="https://img.shields.io/badge/CSS-Custom%20Responsive-1572b6?style=for-the-badge&logo=css3&logoColor=white" alt="Custom responsive CSS" />
<img src="https://img.shields.io/badge/Three.js-0.188-111111?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js 0.188" />
<img src="https://img.shields.io/badge/GSAP-3.15-88ce02?style=for-the-badge&logo=greensock&logoColor=111111" alt="GSAP 3.15" />
<img src="https://img.shields.io/badge/Gemini-AI%20API-4285f4?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Google Gemini API" />
<img src="https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 20 or newer" />
<img src="https://img.shields.io/badge/Zod-Validation-3e67b1?style=for-the-badge" alt="Zod validation" />
<img src="https://img.shields.io/badge/Vercel-Live%20deployment-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Deployed on Vercel" />

</div>

## Overview

AI Software Builder is an AI-assisted app creation workspace. Describe a website or game, and a sequence of planner, architect, coder, and QA steps produces a small project that can be previewed, repaired with feedback, and downloaded.

The app's public live site is **[buildbuddy-ai-kappa.vercel.app](https://buildbuddy-ai-kappa.vercel.app/)**.

## Features

- Generates static browser projects using HTML, CSS, JavaScript, and Markdown.
- Plans the project, defines file-level tasks, writes files in dependency order, and reviews cross-file references.
- Adds a final QA review and a repair pass for missing handlers, mismatched IDs/selectors, and browser-default controls.
- Includes game-aware generation guidance for start controls, input, score, game-over, and restart behavior.
- Adds focused generation and QA criteria for playable mini-games and micro-apps such as Tic-Tac-Toe, task lists, portfolios, simulations, calculators, timers, notes, habit/expense trackers, and quizzes.
- Previews generated files in a sandboxed iframe and supports local multi-page navigation.
- Accepts feedback about broken or unstyled behavior, updates affected files, and refreshes the preview.
- Keeps up to ten recent projects in browser storage and exports a project ZIP.
- Provides a startup screen, animated code mark, typewriter prompt examples, and responsive light-blue interface.
- Shows a live Three.js preview that changes from a web app to a portfolio or game as the prompt is typed, with GSAP scene transitions.
- Zooms the 3D laptop toward its labeled keyboard while typing and animates each pressed key.
- Saves up to ten prior project versions after AI fixes and supports restoring the previous version from the feedback panel or a revert request.
- Uses a flowing, animated sine-wave progress bar with a rounded endpoint.

## LLM eval scoreboard

<!-- eval-scoreboard:start -->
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
<!-- eval-scoreboard:end -->

The eval runner checks ten representative projects: Tic-Tac-Toe, memory game, To-do, portfolio, simulation, calculator, Pomodoro, notes, expense tracker, and quiz. It combines deterministic checks against generated source with the builder's own QA approval. These are source-level checks; generated projects are not launched in a browser by the eval runner. Runs call the configured generation API and consume Gemini quota.

By default, `npm run evals` uses the production app. To run against a local server, set `BUILDBUDDY_EVAL_URL` to its base URL first.
Set `BUILDBUDDY_EVAL_CASES=tic-tac-toe,todo` before the command to rerun selected cases; the scoreboard keeps the latest result for the other benchmarks.

## How it works

1. **Planner** turns the idea into a project description, feature list, and safe file list.
2. **Architect** defines implementation tasks and cross-file HTML, CSS, and JavaScript contracts.
3. **Coder** creates the files in dependency order so later files can use the actual earlier source.
4. **QA reviewer** checks the files together and can request a targeted repair.
5. **Feedback repair** diagnoses a reported issue, changes the affected files, then reviews the result.

Generated project files are stored in the current browser. They are not uploaded to a database or automatically pushed to GitHub. Download the project ZIP to keep a copy.

## Run locally

### Requirements

- Node.js 20.9 or newer
- A [Google AI Studio Gemini API key](https://aistudio.google.com/app/apikey)

### Setup

```bash
git clone https://github.com/sukhilaal/AI-Software-Builder.git
cd AI-Software-Builder
npm install
```

Create `.env.local` in the project root:

```dotenv
GEMINI_API_KEY=your_google_ai_studio_key
# Optional backup key
GEMINI_FALLBACK_API_KEY=your_backup_google_ai_studio_key
GEMINI_MODEL=gemini-helium
# Optional additional fallback model IDs, comma-separated
GEMINI_FALLBACK_MODELS=gemini-3.1-flash-lite
```

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Primary Gemini API key. |
| `GEMINI_FALLBACK_API_KEY` | No | Backup key tried after a provider/model failure. |
| `GEMINI_MODEL` | No | Primary model; defaults to `gemini-helium`. |
| `GEMINI_FALLBACK_MODELS` | No | Additional comma-separated model IDs. The app also has built-in Flash-Lite fallbacks. |

Never commit `.env.local` or expose a Gemini key in client-side code. The repository ignores local `.env*` files other than the safe `.env.example` template.

## Deploy

The production app is already hosted at [https://buildbuddy-ai-kappa.vercel.app/](https://buildbuddy-ai-kappa.vercel.app/).

To deploy your own copy:

1. Import this GitHub repository into [Vercel](https://vercel.com/new).
2. Add `GEMINI_API_KEY` in the Vercel project environment variables.
3. Optionally add `GEMINI_FALLBACK_API_KEY`, `GEMINI_MODEL`, or `GEMINI_FALLBACK_MODELS`.
4. Deploy the project.

## Project structure

```text
app/
  api/
    generate/route.ts  Planning, architecture, coding, and generation QA
    fix/route.ts       Feedback diagnosis, code repair, and repair QA
  components/
    PromptStage.tsx    Prompt-reactive Three.js scene with GSAP transitions
  globals.css          Landing screen, 3D preview, workspace, and responsive styles
  layout.tsx           Root document and page metadata
  page.tsx             Loading screen, prompt UI, project history, preview, and export
.env.example           Safe environment variable template
```

## Scripts

```bash
npm run dev     # Start the local development server
npm run lint    # Run TypeScript checks
npm run build   # Build the production app
npm run start   # Start the production build locally
```

## Current scope

Generated websites are static browser projects (HTML, CSS, and JavaScript). Project history is local to the browser; the app does not currently provide accounts, cloud project storage, or automatic repository publishing for generated projects.
