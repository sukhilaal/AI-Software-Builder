import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 300;

const RequestSchema = z.object({ prompt: z.string().trim().min(8).max(2000) });
const PlanSchema = z.object({
  name: z.string().min(1).max(80), description: z.string().min(1).max(500),
  stack: z.array(z.string()).min(1).max(8), features: z.array(z.string()).min(2).max(10),
  files: z.array(z.object({ path: z.string(), purpose: z.string() })).min(2).max(8),
});
const StepsSchema = z.object({ steps: z.array(z.object({
  path: z.string(), instructions: z.string().min(1).max(3000),
})).min(2).max(8) });
const CodeSchema = z.object({ content: z.string().min(1).max(50000) });
const SAFE_FILES = new Set(["index.html", "style.css", "app.js", "README.md", "package.json", "src/App.jsx", "src/styles.css", "src/main.jsx"]);

async function ask<T>(system: string, user: string, schema: z.ZodType<T>, apiKey: string, model: string): Promise<T> {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, temperature: 0.25, max_tokens: 5000, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(response.status === 429 ? "The model rate limit was reached. Please wait a moment and try again." : `Model provider returned ${response.status}: ${detail.slice(0, 240)}`);
  }
  const payload = await response.json();
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("The model returned an empty response.");
  let parsed: unknown;
  try { parsed = JSON.parse(content); } catch { throw new Error("The model returned invalid JSON. Please try again."); }
  return schema.parse(parsed);
}

export async function POST(request: Request) {
  try {
    const input = RequestSchema.parse(await request.json());
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Add GROQ_API_KEY in your Vercel project settings or local .env.local to enable generation." }, { status: 503 });
    const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
    const plan = await ask("You are a practical senior product planner. Convert the request into a concrete small web app plan. Use ONLY these file paths: index.html, style.css, app.js, README.md. Include all four paths. Return a JSON object matching {name,description,stack,features,files:[{path,purpose}]}.", input.prompt, PlanSchema, apiKey, model);
    const architecture = await ask("You are a senior frontend architect. Turn the plan into ordered implementation tasks with enough detail for a coding agent. Cover every supplied file. Keep everything a self-contained static HTML/CSS/JavaScript app. Return JSON {steps:[{path,instructions}]}.", JSON.stringify(plan), StepsSchema, apiKey, model);
    const steps = architecture.steps.filter((step) => SAFE_FILES.has(step.path));
    if (steps.length < 2) throw new Error("The architecture agent returned unsafe or incomplete file paths. Please try again.");
    const files = await Promise.all(steps.map(async (step) => {
      const result = await ask("You are a careful coding agent. Write the complete contents for exactly one file. Follow the task and product plan. Return JSON {content:string}. Do not include markdown fences or explanations. Make the app polished, responsive, accessible, and fully functional.", JSON.stringify({ plan, task: step }), CodeSchema, apiKey, model);
      return { path: step.path, content: result.content };
    }));
    return NextResponse.json({ plan, files });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "Please provide a project idea between 8 and 2,000 characters." }, { status: 400 });
    const message = error instanceof Error ? error.message : "Generation failed. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
