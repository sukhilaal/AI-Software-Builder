"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { strToU8, zipSync } from "fflate";
import { ArrowDownToLine, ArrowRight, Check, ChevronDown, Code2, Download, ExternalLink, FileCode2, FolderPlus, LoaderCircle, Monitor, MoreVertical, PanelLeftClose, PanelLeftOpen, RotateCcw, Sparkles, Trash2, WandSparkles, Wrench } from "lucide-react";
import PromptStage from "./components/PromptStage";

type GeneratedFile = { path: string; content: string };
type ProjectVersion = { savedAt: string; files: GeneratedFile[]; features: string[]; stack: string[]; qa?: { passed: boolean; issues: string[] } };
type Build = { id: string; name: string; prompt: string; createdAt: string; files: GeneratedFile[]; features: string[]; stack: string[]; qa?: { passed: boolean; issues: string[] }; versions?: ProjectVersion[] };
const starters = ["A playable Tic-Tac-Toe game for two players", "A personal portfolio with selected projects", "A to-do app with filters and saved tasks", "An interactive physics simulation with controls"];
const startersIcons = ["✕", "✧", "✓", "◉"];

function inlineAssets(html: string, files: GeneratedFile[]) {
  let result = html;
  for (const file of files) {
    const safePath = file.path.split(".").join("\\.");
    if (file.path.endsWith(".css")) {
      const css = file.content.replace(new RegExp("</style", "gi"), "<" + "\\/" + "style");
      result = result.replace(new RegExp(`<link\\b(?=[^>]*\\bhref=["']${safePath}["'])[^>]*>`, "gi"), `<style>${css}</style>`);
    } else if (file.path.endsWith(".js")) {
      const javascript = file.content.replace(new RegExp("</script", "gi"), "<" + "\\/" + "script");
      result = result.replace(new RegExp(`<script\\b(?=[^>]*\\bsrc=["']${safePath}["'])[^>]*>\\s*<\\/script>`, "gi"), `<script>${javascript}</script>`);
    }
  }
  return result;
}

function createPreview(files: GeneratedFile[]) {
  const pages = files.filter((file) => file.path.endsWith(".html"));
  const pageMap: Record<string, string> = {};
  for (const page of pages) pageMap[`/${page.path}`] = inlineAssets(page.content, files);
  pageMap["/"] = pageMap["/index.html"] ?? "";
  const initial = pageMap["/index.html"] || pageMap["/"] || "";
  const safeMap = JSON.stringify(pageMap).replace(/</g, "\\u003c");
  const navigation = `<script>(()=>{const pages=${safeMap};let current="/";document.addEventListener("click",e=>{const a=e.target.closest("a[href]");if(!a)return;const u=new URL(a.getAttribute("href"),"https://buildbuddy.preview/");if(pages[u.pathname]){e.preventDefault();current=u.pathname;document.open();document.write(pages[current]);document.close()}})})();</script>`;
  return initial.replace(/<\/body>/i, `${navigation}</body>`);
}

function WaveProgress({ value, label }: { value: number; label: string }) {
  return <div className="wave-progress" role="progressbar" aria-label="Build progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-valuetext={`${label}, ${value}%`}>
    <div className="wave-track" aria-hidden="true"><div className="wave-liquid" style={{ width: `${value}%` }}>
      <svg className="wave-surface" viewBox="0 0 200 40" preserveAspectRatio="none" focusable="false">
        <path className="wave-fill" d="M0 14 C16 5 34 5 50 14 S84 23 100 14 S134 5 150 14 S184 23 200 14 L200 40 L0 40 Z"/>
        <path className="wave-glint" d="M0 14 C16 5 34 5 50 14 S84 23 100 14 S134 5 150 14 S184 23 200 14"/>
      </svg>
    </div></div>
  </div>;
}

export default function Home() {
  const [showLoadingScreen, setShowLoadingScreen] = useState(true);
  const [loadingMark, setLoadingMark] = useState("<");
  const [prompt, setPrompt] = useState("");
  const [demoPrompt, setDemoPrompt] = useState("");
  const [keyPress, setKeyPress] = useState({ key: "", id: 0 });
  const promptKeyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [builds, setBuilds] = useState<Build[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [openProjectMenuId, setOpenProjectMenuId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [fixing, setFixing] = useState(false);
  const [fixStage, setFixStage] = useState(0);
  const [fixError, setFixError] = useState("");
  const [fixMessage, setFixMessage] = useState("");
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const active = builds.find((item) => item.id === selected) ?? null;
  const entry = active?.files.find((file) => file.path === "index.html")?.content ?? "";
  const preview = useMemo(() => active ? createPreview(active.files) : entry, [active, entry]);

  useEffect(() => {
    const slashTimer = setTimeout(() => setLoadingMark("</"), 360);
    const dotTimer = setTimeout(() => setLoadingMark("</>"), 760);
    const closeTimer = setTimeout(() => setShowLoadingScreen(false), 2700);
    return () => { clearTimeout(slashTimer); clearTimeout(dotTimer); clearTimeout(closeTimer); };
  }, []);

  useEffect(() => {
    const closeMenu = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-project-menu]")) setOpenProjectMenuId(null);
    };
    document.addEventListener("pointerdown", closeMenu);
    return () => document.removeEventListener("pointerdown", closeMenu);
  }, []);

  useEffect(() => {
    const examples = ["Build a to-do website for me", "Create a portfolio website for me", "Make a Flappy Bird game for me"];
    let phraseIndex = 0;
    let characterIndex = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const phrase = examples[phraseIndex];
      characterIndex += deleting ? -1 : 1;
      setDemoPrompt(phrase.slice(0, characterIndex));
      if (!deleting && characterIndex === phrase.length) {
        deleting = true;
        timer = setTimeout(tick, 1250);
        return;
      }
      if (deleting && characterIndex === 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % examples.length;
      }
      timer = setTimeout(tick, deleting ? 38 : 72);
    };
    timer = setTimeout(tick, 450);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("buildbuddy-builds");
      if (saved) { const items = JSON.parse(saved) as Build[]; setBuilds(items); }
    } catch { localStorage.removeItem("buildbuddy-builds"); }
  }, []);

  useEffect(() => () => { if (promptKeyTimer.current) clearTimeout(promptKeyTimer.current); }, []);

  function handlePromptKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void generate();
    setKeyPress((previous) => ({ key: event.key, id: previous.id + 1 }));
    if (promptKeyTimer.current) clearTimeout(promptKeyTimer.current);
    promptKeyTimer.current = setTimeout(() => setKeyPress((previous) => ({ ...previous, key: "" })), 145);
  }

  if (showLoadingScreen) return <main className="loading-screen" aria-label="AI Software Builder is loading">
    <div className="loading-lockup">
      <div className={`loading-mark ${loadingMark === "</>" ? "loading-mark-blink" : ""}`} aria-label="Loading">{loadingMark}</div>
      <h1>AI Software Builder</h1>
      <span className="signature loading-signature"><span>Made By Om Aman Srivastava</span><i/></span>
    </div>
  </main>;

  async function generate(value = prompt) {
    if (generating || value.trim().length < 8) return;
    setGenerating(true); setError(""); setStage(0); setPrompt(value);
    const timer = setInterval(() => setStage((s) => Math.min(s + 1, 2)), 6500);
    try {
      const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: value.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The build could not be completed.");
      const build: Build = { id: crypto.randomUUID(), name: data.plan.name, prompt: value.trim(), createdAt: new Date().toISOString(), files: data.files, features: data.plan.features, stack: data.plan.stack, qa: data.qa, versions: [] };
      const next = [build, ...builds].slice(0, 10);
      setBuilds(next); setSelected(build.id); setSidebarOpen(false); setTab("preview");
      setFeedback(""); setFixError(""); setFixMessage("");
      try { localStorage.setItem("buildbuddy-builds", JSON.stringify(next)); } catch { setError("Built successfully. Browser storage is full, so this project won’t persist after refresh."); }
    } catch (err) { setError(err instanceof TypeError ? "Couldn't reach the builder service. Check your connection and try again. Your prompt is still here." : err instanceof Error ? err.message : "Something went wrong."); }
    finally { clearInterval(timer); setGenerating(false); }
  }

  async function applyFeedback() {
    if (!active || fixing || feedback.trim().length < 8) return;
    if (/\b(?:revert|rollback|undo|restore)\b|previous version|last version|old version|purane version|pichle version|pehle wala version|wapis/i.test(feedback.trim())) {
      setFixError("");
      revertPreviousVersion();
      return;
    }
    setFixing(true); setFixStage(0); setFixError(""); setFixMessage("");
    const timer = setInterval(() => setFixStage((stage) => Math.min(stage + 1, 2)), 6500);
    try {
      const response = await fetch("/api/fix", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectName: active.name, projectPrompt: active.prompt, files: active.files, feedback: feedback.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not apply that feedback.");
      if (!Array.isArray(data.files) || data.files.length === 0) throw new Error("The AI did not return any updated project files. Please try again with more detail.");
      const changes = new Map<string, string>(data.files.map((file: GeneratedFile) => [file.path, file.content]));
      const changedCount = active.files.filter((file) => changes.has(file.path) && changes.get(file.path) !== file.content).length;
      if (!changedCount) throw new Error("The AI couldn't make a code change yet. Describe exactly what should happen and what currently happens.");
      const previousVersion: ProjectVersion = { savedAt: new Date().toISOString(), files: active.files, features: active.features, stack: active.stack, qa: active.qa };
      const versions = [...(active.versions ?? []), previousVersion].slice(-10);
      const updated = { ...active, files: active.files.map((file) => changes.has(file.path) ? { ...file, content: changes.get(file.path)! } : file), qa: data.qa ?? active.qa, versions };
      const next = builds.map((build) => build.id === active.id ? updated : build);
      setBuilds(next); setFixMessage(`${data.qa?.passed === false ? "Applied a repair; the final code review still found an issue. " : "Verified the repair. "}Updated ${changedCount} file${changedCount === 1 ? "" : "s"}; the preview is refreshed.${data.qa?.issues?.[0] ? ` Review: ${data.qa.issues[0]}` : ""}`); setFeedback("");
      try { localStorage.setItem("buildbuddy-builds", JSON.stringify(next)); } catch { setFixMessage("Fix applied and preview refreshed. Browser storage is full, so this change won’t persist after refresh."); }
    } catch (err) { setFixError(err instanceof Error ? err.message : "Could not apply that feedback."); }
    finally { clearInterval(timer); setFixing(false); }
  }

  function revertPreviousVersion() {
    if (!active) return;
    const previous = active.versions?.at(-1);
    if (!previous) {
      setFixError("There isn't a previous version to restore yet. Make a change first, then you can revert it here.");
      return;
    }
    const updated: Build = { ...active, files: previous.files, features: previous.features, stack: previous.stack, qa: previous.qa, versions: active.versions!.slice(0, -1) };
    const next = builds.map((build) => build.id === active.id ? updated : build);
    setBuilds(next); setFeedback(""); setFixError(""); setFixMessage(`Restored the previous version from ${new Date(previous.savedAt).toLocaleString()}. Preview refreshed.`);
    try { localStorage.setItem("buildbuddy-builds", JSON.stringify(next)); }
    catch { setFixMessage("Restored the previous version for this session, but browser storage could not be updated."); }
  }

  function downloadProject(project: Build) {
    const archive = zipSync(Object.fromEntries(project.files.map((file) => [file.path, strToU8(file.content)])));
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([archive], { type: "application/zip" })); link.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "buildbuddy-app"}.zip`; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function download() {
    if (active) downloadProject(active);
  }

  function deleteProject(project: Build) {
    if (!window.confirm(`Delete “${project.name}” from your projects? This cannot be undone.`)) return;
    const next = builds.filter((item) => item.id !== project.id);
    setBuilds(next);
    setOpenProjectMenuId(null);
    if (selected === project.id) { setSelected(null); setSidebarOpen(true); }
    try { localStorage.setItem("buildbuddy-builds", JSON.stringify(next)); }
    catch { setError("The project was removed for this session, but browser storage could not be updated."); }
  }

  return <main className={`shell ${sidebarOpen ? "" : "sidebar-collapsed"}`}>
    <aside className="sidebar" id="project-sidebar">
      <a className="brand" href="#home"><span className="brand-mark"><Code2 size={19} strokeWidth={2.4}/></span><span>AI Software Builder</span></a>
      <button className="new-project" onClick={() => { setSelected(null); setPrompt(""); setError(""); setSidebarOpen(true); }}><FolderPlus size={16}/> New project</button>
      <div className="side-label">YOUR PROJECTS {builds.length > 0 && <span>{builds.length}</span>}</div>
      <div className="project-list">{builds.length ? builds.map((item) => <div className={`project-row ${selected === item.id ? "chosen" : ""}`} key={item.id} data-project-menu>
        <button className={`project-link ${selected === item.id ? "chosen" : ""}`} onClick={() => { setSelected(item.id); setError(""); setSidebarOpen(false); setOpenProjectMenuId(null); }}><span className="project-mini"><FileCode2 size={14}/></span><span className="project-name">{item.name}</span></button>
        <button className="project-menu-trigger" aria-label={`Project options for ${item.name}`} aria-haspopup="menu" aria-expanded={openProjectMenuId === item.id} onClick={() => setOpenProjectMenuId((id) => id === item.id ? null : item.id)}><MoreVertical size={16}/></button>
        {openProjectMenuId === item.id && <div className="project-menu" role="menu"><button role="menuitem" onClick={() => { downloadProject(item); setOpenProjectMenuId(null); }}><Download size={14}/>Download ZIP</button><button className="delete-project-action" role="menuitem" onClick={() => deleteProject(item)}><Trash2 size={14}/>Delete project</button></div>}
      </div>) : <p className="empty-list">Your builds will show up here.</p>}</div>
      <div className="sidebar-bottom"><div className="avatar">B</div><div className="profile"><strong>My workspace</strong><span>Free plan</span></div><ChevronDown size={15} className="profile-chevron"/></div>
    </aside>

    <section className="workspace" id="home">
      <header className="topbar"><div className="breadcrumb"><button className="panel-toggle" aria-controls="project-sidebar" aria-expanded={sidebarOpen} aria-label={sidebarOpen ? "Hide projects sidebar" : "Show projects sidebar"} title={sidebarOpen ? "Hide projects sidebar" : "Show projects sidebar"} onClick={() => setSidebarOpen((open) => !open)}>{sidebarOpen ? <PanelLeftClose size={17}/> : <PanelLeftOpen size={17}/>}</button><span>Workspace</span><span className="slash">/</span><strong>{active?.name ?? "New project"}</strong></div><div className="top-actions"><span className="status-pill"><i/> All systems ready</span><button className="help-button" aria-label="Open GitHub" onClick={() => window.open("https://github.com", "_blank")}><Code2 size={17}/></button><button className="avatar tiny">B</button></div></header>
      <div className={`main-content ${!active ? "landing-content" : ""}`}>
        {!active ? <div className="welcome">
          <PromptStage prompt={prompt || demoPrompt} typing={prompt.trim().length > 0} pressedKey={keyPress.key} pressId={keyPress.id}/>
          <div className="welcome-copy"><div className="eyebrow"><span><Sparkles size={13}/></span> YOUR AI PRODUCT TEAM</div><h1>What should we build<br/><span>for you today?</span></h1><p className="intro">Your idea in. A working website or game out.</p></div>
          <div className={`prompt-box ${generating ? "is-generating" : ""}`}><div className="prompt-input-wrap">{!prompt && <span className="prompt-typewriter" aria-hidden="true">{demoPrompt}<i/></span>}<textarea aria-label="Describe the website or game to build" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2} disabled={generating} onKeyDown={handlePromptKeyDown}/></div><div className="prompt-bottom"><div className="prompt-hint"><span className="sparkle-mini"><WandSparkles size={14}/></span> Describe it in your own words</div><button className="build-button" aria-label={generating ? "Building your idea" : "Build it"} disabled={generating || prompt.trim().length < 8} onClick={() => void generate()}>{generating ? <><LoaderCircle className="spin" size={15}/> Building</> : <ArrowRight size={17}/>}</button></div></div>
          {error && <div className="error-box">{error}</div>}
          {generating ? <div className="progress"><WaveProgress value={stage === 2 ? 96 : (stage + 1) * 32} label={["Making a plan", "Drawing the blueprint", "Writing your code"][stage]}/><div className="steps">{["Making a plan", "Drawing the blueprint", "Writing your code"].map((name, i) => <div className={i <= stage ? "step on" : "step"} key={name}><span className="step-icon">{i < stage ? <Check size={12}/> : i === stage ? <LoaderCircle className="spin" size={12}/> : <span/>}</span>{name}</div>)}</div><p className="progress-note">Your team is putting the pieces together. This usually takes a minute or two.</p></div> : <div className="ideas"><div className="ideas-label">NEED A STARTING POINT?</div>{starters.map((idea, i) => <button className="idea" key={idea} onClick={() => { setPrompt(idea); void generate(idea); }}><span className="idea-symbol">{startersIcons[i]}</span>{idea}<ArrowRight size={13}/></button>)}</div>}
          <div className="agent-row"><div className="agent-stack"><span>✳</span><span>⌘</span><span>✧</span></div><span>Planner</span><i/><span>Architect</span><i/><span>Coder</span><span className="agent-note">A three-agent team, working together</span></div>
        </div> : <div className="build-view"><div className="build-heading"><div><div className="eyebrow"><span><Check size={12}/></span> PROJECT READY</div><h1>{active.name}</h1><p>{active.prompt}</p></div><button className="download-button" onClick={download}><ArrowDownToLine size={15}/> Download project</button></div>
          <div className="detail-pills">{active.stack.map((s) => <span key={s}>{s}</span>)}<span>{active.files.length} files</span></div>
          {active.qa?.passed === false && <p className="feedback-error" role="status">The app was built, but its final code review found something to improve: {active.qa.issues[0] ?? "Use the feedback box below to describe what is not working."}</p>}
          <div className="preview-card"><div className="preview-toolbar"><div className="tabs"><button onClick={() => setTab("preview")} className={tab === "preview" ? "active" : ""}><Monitor size={14}/> Preview</button><button onClick={() => setTab("code")} className={tab === "code" ? "active" : ""}><Code2 size={14}/> Code</button></div><span className="preview-url"><i/> localhost:3000</span><button className="preview-icon" title="Open preview in new tab" onClick={() => { const w = window.open(); if (w) { w.document.write(preview); w.document.close(); } }}><ExternalLink size={14}/></button></div>
            {tab === "preview" ? <iframe className="preview-frame" title="Generated app preview" sandbox="allow-scripts" srcDoc={preview}/> : <div className="code-panel">{active.files.map((file) => <details key={file.path} open={file.path === "index.html"}><summary><FileCode2 size={14}/>{file.path}</summary><pre>{file.content}</pre></details>)}</div>}
          </div>
          <div className="feature-grid"><div className="feature-card"><div className="feature-title">Built for you <Sparkles size={14}/></div><ul>{active.features.map((feature) => <li key={feature}><Check size={13}/>{feature}</li>)}</ul></div><div className="feature-card files-card"><div className="feature-title">Project files <span>{active.files.length}</span></div>{active.files.map((file) => <div className="file-row" key={file.path}><FileCode2 size={14}/>{file.path}</div>)}</div></div>
          <section className="feedback-card"><div className="feedback-icon"><Wrench size={16}/></div><div className="feedback-copy"><h2>What’s working? What needs a fix?</h2><p>Tell your AI team what you expected and what happened. It will update the affected files. You can restore a saved version anytime.</p></div><textarea value={feedback} onChange={(event) => { setFeedback(event.target.value); setFixError(""); }} placeholder="Describe a fix, or type ‘revert to previous version’ to undo the last change." maxLength={3000} rows={3} disabled={fixing}/><div className="feedback-actions"><span>{feedback.length}/3000</span><div className="feedback-buttons"><button className="revert-button" onClick={revertPreviousVersion} disabled={fixing || !active.versions?.length} title={active.versions?.length ? "Restore the previous saved version" : "Make a change first to create a previous version"}><RotateCcw size={14}/> Revert previous</button><button onClick={() => void applyFeedback()} disabled={fixing || feedback.trim().length < 8}>{fixing ? <><LoaderCircle className="spin" size={14}/> { ["Reviewing the bug", "Updating the code", "Checking the repair"][fixStage] }</> : /\b(?:revert|rollback|undo|restore)\b|previous version|last version|old version|purane version|pichle version|pehle wala version|wapis/i.test(feedback.trim()) ? <><RotateCcw size={14}/> Revert version</> : <><Wrench size={14}/> Fix with AI</>}</button></div></div>{fixing && <div className="fix-progress" role="status">{["Reviewing what should happen and what went wrong", "Updating the affected project files", "Checking game controls, score, and restart behavior"].map((label, index) => <div className={index <= fixStage ? "fix-progress-step on" : "fix-progress-step"} key={label}><span>{index < fixStage ? "✓" : index === fixStage ? "◌" : "○"}</span>{label}</div>)}</div>}{fixError && <p className="feedback-error" role="alert">{fixError}</p>}{fixMessage && <p className="feedback-success" role="status">{fixMessage}</p>}</section>
        </div>}
      </div>
      <footer className={`footer ${!active ? "footer-landing" : ""}`}><span className="signature"><span>Made By Om Aman Srivastava</span><i/></span>{active && <span>AI Software Builder <b>·</b> v0.1</span>}</footer>
    </section>
  </main>;
}
