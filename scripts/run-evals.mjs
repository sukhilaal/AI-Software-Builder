import { readFile, writeFile } from "node:fs/promises";

const endpoint = `${(process.env.BUILDBUDDY_EVAL_URL || "https://buildbuddy-ai-kappa.vercel.app").replace(/\/$/, "")}/api/generate`;
const timeoutMs = Number(process.env.BUILDBUDDY_EVAL_TIMEOUT_MS || 300_000);
const requestedIds = process.env.BUILDBUDDY_EVAL_CASES?.split(",").map((id) => id.trim()).filter(Boolean);

const cases = [
  {
    id: "tic-tac-toe",
    name: "Tic-Tac-Toe",
    prompt: "Build a polished Tic-Tac-Toe game for two players. Clicking each cell must show X or O, alternate turns, announce wins and draws, and reset the board.",
    checks: [
      ["Clickable board cells", /cell|square|board|grid/i, "html"],
      ["Visible X mark", /\bX\b/i, "all"],
      ["Visible O mark", /\bO\b/i, "all"],
      ["Alternating turn state", /turn|currentPlayer|nextPlayer/i, "js"],
      ["Win and draw logic", /win|winner|draw|tie/i, "js"],
      ["Working reset action", /reset|restart|new.?game/i, "js"],
    ],
  },
  {
    id: "memory-game",
    name: "Memory match game",
    prompt: "Create an attractive memory matching mini-game. Players flip cards to find pairs, see move and match counts, and restart with a shuffled board.",
    checks: [
      ["Card board and click handling", /card|tile|grid/i, "html"],
      ["Pair matching state", /match|pair|flipped|revealed/i, "js"],
      ["Shuffle or random setup", /shuffle|random|sort\(/i, "js"],
      ["Move or match counter", /move|attempt|matchCount|score/i, "all"],
      ["Restart or new round", /restart|reset|newGame|shuffle/i, "js"],
    ],
  },
  {
    id: "todo",
    name: "To-do app",
    prompt: "Build a polished to-do app with add, complete, delete, all/active/completed filters, a task count, keyboard Enter support, and localStorage persistence.",
    checks: [
      ["Task entry form", /<form|add.?task|new.?task/i, "all"],
      ["Complete and delete actions", /checkbox|toggle|complete/i, "all"],
      ["Filtering controls", /filter|active|completed/i, "all"],
      ["Persistent task storage", /localStorage/i, "js"],
      ["Keyboard-friendly submission", /keydown|keypress|submit/i, "js"],
    ],
  },
  {
    id: "portfolio",
    name: "Portfolio website",
    prompt: "Create an editorial personal portfolio with a distinctive hero, about and skills, selected project case studies, responsive layout, and a working contact action.",
    checks: [
      ["Strong intro or hero", /hero|intro|about/i, "html"],
      ["Selected projects or case studies", /project|case.?study|work/i, "html"],
      ["About or skills content", /about|skills|experience/i, "html"],
      ["Contact action", /mailto:|contact|<form/i, "all"],
      ["Responsive CSS", /@media/i, "css"],
    ],
  },
  {
    id: "simulation",
    name: "Interactive simulation",
    prompt: "Build an interactive physics simulation with labeled controls that change the visual model and measured values, plus start, pause, and reset.",
    checks: [
      ["Visual model", /<canvas|<svg|simulation|particle|scene/i, "all"],
      ["User-adjustable controls", /type=[\"']range|slider|input|control/i, "html"],
      ["Live update or animation loop", /requestAnimationFrame|setInterval|addEventListener/i, "js"],
      ["Start, pause, and reset", /start|pause|reset/i, "all"],
      ["Measurements or units", /velocity|distance|energy|mass|speed|value|unit/i, "all"],
    ],
  },
  {
    id: "calculator",
    name: "Calculator",
    prompt: "Build a responsive calculator with correct arithmetic, decimal and negative input, clear and backspace, keyboard support, and visible errors.",
    checks: [
      ["Display and keypad", /display|screen|keypad|calculator/i, "all"],
      ["Arithmetic operations", /\+|addition|subtract|multiply|divide|operator/i, "js"],
      ["Clear and delete input", /clear|backspace|delete/i, "all"],
      ["Keyboard input", /keydown|keypress/i, "js"],
      ["No dynamic eval execution", (source) => !/\beval\s*\(/i.test(source), "js"],
    ],
  },
  {
    id: "pomodoro",
    name: "Pomodoro timer",
    prompt: "Create a beautiful Pomodoro timer with work and break phases, accurate countdown, start/pause/resume/reset, and completion feedback.",
    checks: [
      ["Visible timer and phases", /timer|countdown|pomodoro|break/i, "all"],
      ["Countdown logic", /setInterval|requestAnimationFrame|Date\.now/i, "js"],
      ["Start, pause, and resume", /start|pause|resume/i, "all"],
      ["Reset behavior", /reset/i, "all"],
      ["Completion feedback", /complete|finished|done|notification|sound/i, "all"],
    ],
  },
  {
    id: "notes",
    name: "Notes app",
    prompt: "Build a polished notes app to create, edit, search, and delete notes, with empty states and localStorage persistence.",
    checks: [
      ["Create and edit notes", /note|textarea|contenteditable/i, "all"],
      ["Search notes", /search|filter/i, "all"],
      ["Delete note action", /delete|remove/i, "all"],
      ["Persistent storage", /localStorage/i, "js"],
      ["Empty state or guidance", /empty|no notes|create your first/i, "all"],
    ],
  },
  {
    id: "expense-tracker",
    name: "Expense tracker",
    prompt: "Create an expense tracker with validated amount and category entry, add/delete transactions, correct totals, filters, and localStorage persistence.",
    checks: [
      ["Amount and category inputs", /amount|category|expense/i, "all"],
      ["Add and delete transactions", /add|delete|remove/i, "js"],
      ["Totals and calculations", /total|sum|balance|reduce\(/i, "all"],
      ["Filters", /filter|category/i, "all"],
      ["Persistent storage", /localStorage/i, "js"],
    ],
  },
  {
    id: "quiz",
    name: "Quiz app",
    prompt: "Build an interactive quiz with multiple-choice answers, immediate feedback, progress, score, completion state, and restart.",
    checks: [
      ["Question and answer controls", /question|answer|option/i, "all"],
      ["Answer selection behavior", /click|change|select|addEventListener/i, "js"],
      ["Progress and score", /progress|score|correct/i, "all"],
      ["Completion state", /complete|finished|result|final score/i, "all"],
      ["Restart behavior", /restart|reset|play again/i, "all"],
    ],
  },
];

function getText(response, key) {
  return response?.files?.find((file) => file.path === `${key}.html`)?.content || "";
}

async function evaluateCase(testCase) {
  console.log(`Running ${testCase.name}...`);
  let result;
  let error = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: testCase.prompt }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const payload = await response.json();
      if (!response.ok) {
        if ((response.status === 429 || response.status >= 500) && attempt < 3) {
          console.warn(`Transient API error for ${testCase.name} (HTTP ${response.status}); retry ${attempt + 1}/3.`);
          await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
          continue;
        }
        throw new Error(payload.error || `HTTP ${response.status}`);
      }
      result = payload;
      error = "";
      break;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
      if (attempt < 3) {
        console.warn(`Connection error for ${testCase.name}; retry ${attempt + 1}/3: ${error}`);
        await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
      }
    }
  }

  const html = getText(result, "index");
  const css = result?.files?.find((file) => file.path === "style.css")?.content || "";
  const js = result?.files?.find((file) => file.path === "app.js")?.content || "";
  const all = (result?.files || []).map((file) => file.content).join("\n");
  const checks = [
    { name: "Generation API returned a project", pass: Boolean(result) },
    { name: "Core project files returned", pass: ["index.html", "style.css", "app.js", "README.md"].every((path) => result?.files?.some((file) => file.path === path)) },
    { name: "Builder QA approved", pass: result?.qa?.passed === true },
    ...testCase.checks.map(([name, rule, scope]) => {
      const source = scope === "html" ? html : scope === "css" ? css : scope === "js" ? js : all;
      return { name, pass: typeof rule === "function" ? rule(source) : rule.test(source) };
    }),
  ];
  const passed = checks.filter((check) => check.pass).length;
  return { id: testCase.id, name: testCase.name, passed, total: checks.length, qa: result?.qa?.passed === true, checks, error };
}

function formatScoreboard(results) {
  const passed = results.reduce((total, result) => total + result.passed, 0);
  const total = results.reduce((sum, result) => sum + result.total, 0);
  const qaPassed = results.filter((result) => result.qa).length;
  const percent = total ? ((passed / total) * 100).toFixed(1) : "0.0";
  const lines = [
    `**Overall: ${passed}/${total} checks (${percent}%) · Builder QA: ${qaPassed}/${results.length} cases approved**`,
    "",
    "| Micro-project benchmark | Checks passed | Builder QA | Score |",
    "| --- | ---: | :---: | ---: |",
    ...results.map((result) => `| ${result.name} | ${result.passed}/${result.total} | ${result.qa ? "Pass" : "Fail"} | ${(100 * result.passed / result.total).toFixed(1)}% |`),
  ];
  if (results.some((result) => result.error)) {
    lines.push("", "**Generation errors:**", ...results.filter((result) => result.error).map((result) => `- ${result.name}: ${result.error.replace(/[\r\n|]/g, " ")}`));
  }
  return lines.join("\n");
}

const casesToRun = requestedIds ? cases.filter((testCase) => requestedIds.includes(testCase.id)) : cases;
if (requestedIds && casesToRun.length !== new Set(requestedIds).size) throw new Error(`Unknown eval case id. Available ids: ${cases.map((testCase) => testCase.id).join(", ")}`);
if (!casesToRun.length) throw new Error("No eval cases selected.");
const results = [];
for (const testCase of casesToRun) results.push(await evaluateCase(testCase));

const priorMarkdown = await readFile(new URL("../evals/scoreboard.md", import.meta.url), "utf8").catch(() => "");
const priorRows = new Map([...priorMarkdown.matchAll(/^\|\s*(.+?)\s*\|\s*(\d+)\/(\d+)\s*\|\s*(Pass|Fail)\s*\|\s*[\d.]+%\s*\|$/gm)].map((match) => [match[1], { id: "", name: match[1], passed: Number(match[2]), total: Number(match[3]), qa: match[4] === "Pass", error: "" }]));
const currentById = new Map(results.map((result) => [result.id, result]));
const scoreboardResults = requestedIds ? cases.map((testCase) => currentById.get(testCase.id) || priorRows.get(testCase.name) || { id: testCase.id, name: testCase.name, passed: 0, total: 0, qa: false, error: "Not run" }) : results;

const now = new Date().toISOString();
const scoreboard = [
  "# LLM evaluation scoreboard",
  "",
  `Scoreboard updated: ${now}  `,
  "Each row shows that case's latest run; filtered runs retain earlier rows for unselected cases.",
  `Endpoint: \`${endpoint}\`  `,
  "Scoring: deterministic source checks for each benchmark plus the builder's own QA approval.",
  "",
  formatScoreboard(scoreboardResults),
  "",
  "These checks inspect generated source and the builder QA result; they do not execute generated apps in a browser. Run `npm run evals` to refresh.",
  "",
].join("\n");
await writeFile(new URL("../evals/scoreboard.md", import.meta.url), scoreboard, "utf8");

const readmeUrl = new URL("../README.md", import.meta.url);
const readme = await readFile(readmeUrl, "utf8");
const start = "<!-- eval-scoreboard:start -->";
const end = "<!-- eval-scoreboard:end -->";
const replacement = `${start}\n${formatScoreboard(scoreboardResults)}\n${end}`;
const sectionPattern = new RegExp(`${start}[\\s\\S]*?${end}`);
const updatedReadme = sectionPattern.test(readme) ? readme.replace(sectionPattern, replacement) : `${readme.trimEnd()}\n\n${replacement}\n`;
await writeFile(readmeUrl, updatedReadme, "utf8");

console.log(`\n${formatScoreboard(scoreboardResults)}\n`);
console.log("Updated evals/scoreboard.md and the README scoreboard table.");
if (scoreboardResults.some((result) => result.error || !result.qa)) process.exitCode = 1;
