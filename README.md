# BuildBuddy

BuildBuddy is a small AI software team in a web app. Describe an idea and three agents plan it, design the implementation, and write a working starter app. This project is based on the planner → architect → coder workflow in the supplied transcript.

## What it does

- Builds a structured app plan with a model, including features and a file list.
- Turns that plan into ordered implementation tasks.
- Writes each project file with a coding agent and validates structured model responses.
- Shows an isolated browser preview and the generated source files.
- Saves up to ten projects in browser storage and downloads a self-contained HTML copy.
- Keeps the provider API key in server environment variables.

The initial generator creates static HTML, CSS, and JavaScript apps. Projects are stored in the current browser; they are not uploaded to a database or GitHub. Download the generated HTML to keep or share a working prototype.

## Requirements

- Node.js 20.9 or newer
- A [Gemini API key](https://aistudio.google.com/app/apikey)

## Run locally

```bash
npm install
```

Create `.env.local` in the project root:

```dotenv
GEMINI_API_KEY=your_google_ai_studio_key_here
# Optional; defaults to gemini-3.8-flash
GEMINI_MODEL=gemini-3.8-flash
```

Then start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import it into [Vercel](https://vercel.com/new).
3. Add `GEMINI_API_KEY` in **Project Settings → Environment Variables**. Add `GEMINI_MODEL` only if you want to change the default.
4. Deploy. The generation route allows up to 300 seconds because it calls the three agents in sequence.

Do not commit `.env.local` or put a provider key in browser code. `.env*` files are ignored by Git.

## Project structure

```text
app/
  api/generate/route.ts  Planner, architect, and coder API
  globals.css            Basic responsive interface styles
  layout.tsx             App metadata and root layout
  page.tsx               Prompt, project history, preview, and download
```

## Checks

```bash
npm run lint
npm run build
```

## Next steps

- Add sign-in and durable project storage for multi-device use.
- Add streaming agent events so each plan and file appears as it is generated.
- Add editable files, project export as a ZIP, and a safer component-based preview.
- Add provider configuration and usage budgets per workspace.
