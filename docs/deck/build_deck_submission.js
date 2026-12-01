// Builds docs/deck/DreamOS-Final-Submission.pptx, the deck handed in with the final-year black book.
// Run from the repo root:  NODE_PATH="$(npm root -g)" node docs/deck/build_deck_submission.js
//
// Design: twelve dots named "!!dotN" appear on every slide at new positions. PowerPoint's Morph
// transition matches shapes by name, so the dots drift from slide to slide: a scatter on the title,
// a cluster while files are being "understood", a ring around the loopback address on the privacy
// slide. Older PowerPoint falls back to a fade. Numbers come from docs/benchmarks/ and the
// 2026-11-30 handoff; nothing here is typed from memory.
const pptxgen = require("pptxgenjs");
const path = require("path");
const fs = require("fs");
const JSZip = require(require.resolve("jszip", { paths: [path.dirname(require.resolve("pptxgenjs"))] }));

const REPO = path.resolve(__dirname, "..", "..");
const DIAG = path.join(REPO, "docs", "diagrams");
const SHOTS = path.join(REPO, "docs", "screenshots");
const LOGO = path.join(REPO, "docs", "assets", "mgm-logo.png");
const BENCH = JSON.parse(fs.readFileSync(path.join(REPO, "docs", "benchmarks", "scale_results.json"), "utf8"));
const RETR = JSON.parse(fs.readFileSync(path.join(REPO, "docs", "benchmarks", "retrieval_comparison.json"), "utf8"));
const OUT = path.join(__dirname, "DreamOS-Final-Submission.pptx");

const C = {
  bg: "0B1B24", panel: "12303D", panel2: "1A4354", line: "2C5A6C",
  cream: "F3EAD7", body: "C9D6DB", muted: "8FA7B2",
  amber: "FFB547", teal: "4FD1C5", rose: "F28482", ink: "0B1B24",
};
const HEAD = "Georgia";
const BODY = "Segoe UI";
const MONO = "Consolas";
const TOTAL = 17;

const r1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const b500 = BENCH["500"], b5k = BENCH["5000"], b2k = BENCH["2000"];


// ---------- constellation ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const DOT_COLORS = [C.amber, C.amber, C.amber, C.amber, C.teal, C.teal, C.teal, C.teal, C.teal, C.cream, C.cream, C.cream];
const N_DOTS = 12;

function scene(kind, seed) {
  const r = rng(seed || 7);
  const out = [];
  for (let i = 0; i < N_DOTS; i++) {
    let p;
    if (kind === "scatterTitle") {
      p = { x: 7.2 + r() * 5.6, y: 0.5 + r() * 6.3, s: 0.16 + r() * 0.5, t: 25 + r() * 35 };
    } else if (kind === "scatterEnd") {
      p = { x: 0.6 + r() * 12.2, y: 0.5 + r() * 6.4, s: 0.14 + r() * 0.42, t: 30 + r() * 40 };
    } else if (kind === "rail") {
      p = { x: 0.4, y: 0.95 + i * 0.5, s: 0.13, t: 0 };
    } else if (kind === "topRow") {
      p = { x: 8.4 + i * 0.36, y: 0.32, s: 0.13, t: 0 };
    } else if (kind === "bottomRow") {
      p = { x: 0.9 + i * 0.36, y: 7.0, s: 0.13, t: 0 };
    } else if (kind === "cluster") {
      const cx = [3.0, 6.7, 10.4][i % 3];
      const a = (i / 3) * 1.9 + (i % 3);
      p = { x: cx + Math.cos(a) * 0.55, y: 6.55 + Math.sin(a) * 0.3, s: 0.16, t: 0 };
    } else if (kind === "ring") {
      const a = (i / N_DOTS) * Math.PI * 2;
      p = { x: 9.75 + Math.cos(a) * 2.15, y: 3.95 + Math.sin(a) * 2.15, s: 0.2, t: 0 };
    } else if (kind === "arc") {
      const a = Math.PI * (0.1 + (i / (N_DOTS - 1)) * 0.8);
      p = { x: 6.67 + Math.cos(a) * 6.0, y: 7.4 - Math.sin(a) * 1.05, s: 0.13, t: 0 };
    } else {
      p = { x: 0.4, y: 1 + i * 0.5, s: 0.13, t: 0 };
    }
    out.push(p);
  }
  return out;
}

function addDots(slide, kind, seed) {
  scene(kind, seed).forEach((p, i) => {
    slide.addShape("ellipse", {
      objectName: "!!dot" + i,
      x: p.x - p.s / 2, y: p.y - p.s / 2, w: p.s, h: p.s,
      fill: { color: DOT_COLORS[i], transparency: p.t },
      line: { color: DOT_COLORS[i], transparency: 100, width: 0 },
    });
  });
}

// ---------- shared slide frame ----------
function frame(pres, { n, kicker, title, dots, seed, notes, titleW }) {
  const s = pres.addSlide();
  s.background = { color: C.bg };
  addDots(s, dots, seed);
  s.addText(String(n).padStart(2, "0") + "  /  " + kicker.toUpperCase(), {
    x: 0.9, y: 0.5, w: 7.4, h: 0.3, margin: 0, fontFace: MONO, fontSize: 11, color: C.amber, charSpacing: 3,
  });
  s.addText(title, {
    x: 0.9, y: 0.85, w: titleW || 11.6, h: 0.8, margin: 0, fontFace: HEAD, fontSize: 32, color: C.cream, bold: true, valign: "top",
  });
  s.addText(String(n).padStart(2, "0") + " / " + TOTAL, {
    x: 11.3, y: 7.0, w: 1.6, h: 0.3, margin: 0, fontFace: MONO, fontSize: 10, color: C.muted, align: "right",
  });
  if (notes) s.addNotes(notes);
  return s;
}

const shadow = () => ({ type: "outer", color: "000000", blur: 10, offset: 3, angle: 90, opacity: 0.35 });

function card(s, x, y, w, h, fill) {
  s.addShape("roundRect", { x, y, w, h, fill: { color: fill || C.panel }, line: { color: C.line, width: 0.75 }, rectRadius: 0.12, shadow: shadow() });
}

// ---------- transitions (PptxGenJS has no API for them, so patch the slide XML) ----------
const NS_MC = "http://schemas.openxmlformats.org/markup-compatibility/2006";
const NS_P14 = "http://schemas.microsoft.com/office/powerpoint/2010/main";
const NS_P159 = "http://schemas.microsoft.com/office/powerpoint/2015/09/main";
function transitionXml(kind) {
  if (kind === "morph") {
    return `<mc:AlternateContent xmlns:mc="${NS_MC}"><mc:Choice xmlns:p159="${NS_P159}" xmlns:p14="${NS_P14}" Requires="p159"><p:transition spd="slow" p14:dur="1800"><p159:morph option="byObject"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>`;
  }
  if (kind === "vortex") {
    return `<mc:AlternateContent xmlns:mc="${NS_MC}"><mc:Choice xmlns:p14="${NS_P14}" Requires="p14"><p:transition spd="slow" p14:dur="1600"><p14:vortex dir="r"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>`;
  }
  return `<p:transition spd="slow"><p:fade/></p:transition>`;
}
async function addTransitions(file, plan) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  for (let i = 0; i < plan.length; i++) {
    const name = `ppt/slides/slide${i + 1}.xml`;
    let xml = await zip.file(name).async("string");
    if (xml.includes("<p:transition")) continue;
    if (!xml.includes("</p:clrMapOvr>")) throw new Error(`slide ${i + 1}: no clrMapOvr to anchor the transition`);
    xml = xml.replace("</p:clrMapOvr>", "</p:clrMapOvr>" + transitionXml(plan[i]));
    zip.file(name, xml);
  }
  fs.writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

// ---------- slides ----------
async function main() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.author = "Zaid Ali Syed";
  pres.title = "DreamOS - Final Year Project";
  const plan = [];

  // 1 title
  {
    const s = pres.addSlide();
    plan.push("fade");
    s.background = { color: C.bg };
    addDots(s, "scatterTitle", 21);
    s.addShape("roundRect", { x: 0.9, y: 0.7, w: 1.7, h: 0.97, fill: { color: C.cream }, line: { color: C.cream, width: 0 }, rectRadius: 0.1 });
    s.addImage({ path: LOGO, x: 1.0, y: 0.76, w: 1.5, h: 0.857 });
    s.addText("FINAL YEAR B.TECH PROJECT  /  DECEMBER 2026", { x: 0.9, y: 2.2, w: 8, h: 0.3, margin: 0, fontFace: MONO, fontSize: 12, color: C.amber, charSpacing: 4 });
    s.addText("DreamOS", { x: 0.85, y: 2.5, w: 8, h: 1.6, margin: 0, fontFace: HEAD, fontSize: 88, bold: true, color: C.cream });
    s.addText("Find your files by what they are about, not by what they are called.", {
      x: 0.9, y: 4.15, w: 6.6, h: 0.9, margin: 0, fontFace: HEAD, italic: true, fontSize: 21, color: C.body, valign: "top",
    });
    s.addText([
      { text: "Zaid Ali Syed", options: { bold: true, color: C.cream, breakLine: true } },
      { text: "PRN 202350101131  |  B.Tech IT Honors with Research", options: { color: C.body, breakLine: true } },
      { text: "Guide: Dr. Minakshi R. Rajput", options: { color: C.body, breakLine: true } },
      { text: "Institute of Information and Communication Technology, MGM University", options: { color: C.muted } },
    ], { x: 0.9, y: 5.35, w: 7.4, h: 1.4, margin: 0, fontFace: BODY, fontSize: 13, valign: "top", paraSpaceAfter: 2 });
    s.addNotes("Introduce yourself and the one-line pitch: a desktop assistant that finds, opens and groups your files by meaning, entirely on your own computer. Thirty seconds, then move on.");
  }

  // 2 problem
  {
    const s = frame(pres, { n: 2, kicker: "The problem", title: "Every computer has a folder like this", dots: "rail", seed: 2,
      notes: "Name the pain: files are named by whoever saved them. Ask the room which of these is the resume that went to the company. Nobody knows. That is the problem." });
    plan.push("morph");
    const names = ["final_final_v3.txt", "Untitled document.txt", "CV2.txt", "scan0007.txt", "backup_of_backup.txt", "new_doc_2026_03_11.txt", "notes.txt", "important_dont_delete.txt"];
    const rot = [-2.5, 2, 1.5, -2, 2.5, -1.5, -2, 2];
    names.forEach((nm, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      s.addShape("roundRect", { x: 1.1 + col * 3.05, y: 2.05 + row * 1.12 + col * 0.28, w: 2.85, h: 0.62, rotate: rot[i], fill: { color: C.panel }, line: { color: C.line, width: 0.75 }, rectRadius: 0.08, shadow: shadow() });
      s.addText(nm, { x: 1.1 + col * 3.05, y: 2.05 + row * 1.12 + col * 0.28, w: 2.85, h: 0.62, rotate: rot[i], margin: 0, align: "center", valign: "middle", fontFace: MONO, fontSize: 13, color: C.body });
    });
    s.addText([
      { text: "Which one is the resume I sent to the company?", options: { fontFace: HEAD, italic: true, fontSize: 30, color: C.amber, breakLine: true } },
    ], { x: 7.5, y: 2.2, w: 5.1, h: 2.0, margin: 0, valign: "top" });
    s.addText("Computers find files by name. People remember what a file is about.", {
      x: 7.5, y: 4.55, w: 5.0, h: 1.0, margin: 0, fontFace: BODY, fontSize: 18, color: C.body, valign: "top",
    });
  }

  // 3 idea
  {
    const s = frame(pres, { n: 3, kicker: "The idea", title: "What if you could just ask?", dots: "topRow", seed: 3,
      notes: "The librarian picture: someone who has read every book in your house and never tells anyone what is on your shelves. Then the three example questions on the right." });
    plan.push("morph");
    s.addText("Like a librarian who has read every book in your house, and never tells anyone what is on your shelves.", {
      x: 0.9, y: 2.2, w: 5.3, h: 1.8, margin: 0, fontFace: HEAD, italic: true, fontSize: 22, color: C.body, valign: "top",
    });
    s.addText("No cloud. No account. No uploads.", { x: 0.9, y: 4.35, w: 5.3, h: 0.5, margin: 0, fontFace: BODY, bold: true, fontSize: 20, color: C.amber });
    s.addText("DreamOS finds, opens and groups your files on your own computer.", { x: 0.9, y: 4.95, w: 5.0, h: 0.9, margin: 0, fontFace: BODY, fontSize: 15, color: C.body, valign: "top" });
    const bubbles = [
      { who: "you", t: "find my invoices" },
      { who: "os", t: "Found 2 file(s) matching 'invoices'." },
      { who: "you", t: "open the second one" },
      { who: "os", t: "Opening recieved_payment.txt..." },
    ];
    card(s, 6.9, 1.95, 5.7, 4.6, C.panel);
    bubbles.forEach((b, i) => {
      const you = b.who === "you";
      const w = you ? 3.0 : 4.2;
      const x = you ? 6.9 + 5.7 - 0.3 - w : 7.2;
      s.addShape("roundRect", { x, y: 2.3 + i * 1.0, w, h: 0.7, fill: { color: you ? C.amber : C.panel2 }, line: { color: you ? C.amber : C.line, width: 0.75 }, rectRadius: 0.2 });
      s.addText(b.t, { x: x + 0.2, y: 2.3 + i * 1.0, w: w - 0.4, h: 0.7, margin: 0, align: "left", valign: "middle", fontFace: BODY, fontSize: 14, color: you ? C.ink : C.cream, bold: you });
    });
    s.addText("A follow-up like \"the second one\" is resolved from the chat memory, not guessed.", {
      x: 7.2, y: 6.05, w: 5.1, h: 0.4, margin: 0, fontFace: BODY, italic: true, fontSize: 11, color: C.muted,
    });
  }

  // 4 objectives
  {
    const s = frame(pres, { n: 4, kicker: "Objectives", title: "Six things I set out to build", dots: "rail", seed: 4,
      notes: "Read the six headings, one breath each. Each one has a module behind it, shown two slides later." });
    plan.push("morph");
    const items = [
      ["Find by meaning", "Search files by what they say, not what they are named."],
      ["Understand requests", "One box that works out whether you want to find, open, relate or organise."],
      ["Organise safely", "Tag and sort files, and undo every move."],
      ["Show connections", "Show which files belong together, and why."],
      ["Remember the chat", "Make follow-ups like \"open it\" work."],
      ["Keep data private", "Never send files or questions to a server, and prove it."],
    ];
    items.forEach((it, i) => {
      const x = 0.9 + (i % 3) * 3.95, y = 1.95 + Math.floor(i / 3) * 2.45;
      card(s, x, y, 3.75, 2.2);
      s.addText(String(i + 1).padStart(2, "0"), { x: x + 0.25, y: y + 0.18, w: 1.2, h: 0.6, margin: 0, fontFace: HEAD, fontSize: 30, bold: true, color: C.amber });
      s.addText(it[0], { x: x + 0.25, y: y + 0.82, w: 3.3, h: 0.4, margin: 0, fontFace: BODY, bold: true, fontSize: 17, color: C.cream });
      s.addText(it[1], { x: x + 0.25, y: y + 1.24, w: 3.3, h: 0.8, margin: 0, fontFace: BODY, fontSize: 12.5, color: C.body, valign: "top" });
    });
  }

  // 5 literature gap
  {
    const s = frame(pres, { n: 5, kicker: "Literature review", title: "What exists, and where it stops", dots: "bottomRow", seed: 5,
      notes: "Building blocks: word vectors (Mikolov) and Sentence-BERT (Reimers and Gurevych). LSFS is the ICLR 2025 paper that shows semantic file search at OS level, but for agents calling an API. Then the three gaps." });
    plan.push("morph");
    s.addText("WHAT EXISTS", { x: 0.9, y: 1.95, w: 5, h: 0.3, margin: 0, fontFace: MONO, fontSize: 11, color: C.teal, charSpacing: 3 });
    const have = [
      ["Windows Search, Spotlight", "Match the words in a query against the words in a file. The query has to share vocabulary with the file."],
      ["Everything", "Extremely fast, but only looks at file names."],
      ["LSFS (ICLR 2025)", "Shows meaning-based search works at the OS level, but is built for AI agents that call an API, not for a person typing."],
    ];
    let y = 2.35;
    have.forEach((h, i) => {
      const hh = i === 2 ? 1.5 : i === 0 ? 1.3 : 0.9;
      s.addShape("rect", { x: 0.9, y, w: 0.07, h: hh - 0.15, fill: { color: C.teal }, line: { color: C.teal, width: 0 } });
      s.addText(h[0], { x: 1.15, y, w: 4.9, h: 0.32, margin: 0, fontFace: BODY, bold: true, fontSize: 15, color: C.cream });
      s.addText(h[1], { x: 1.15, y: y + 0.34, w: 4.9, h: hh - 0.5, margin: 0, fontFace: BODY, fontSize: 12.5, color: C.body, valign: "top" });
      y += hh + 0.12;
    });
    s.addText("THE GAPS DREAMOS TARGETS", { x: 6.9, y: 1.95, w: 5.6, h: 0.3, margin: 0, fontFace: MONO, fontSize: 11, color: C.amber, charSpacing: 3 });
    const gaps = [
      ["Built for machines, not people", "Nobody offers one simple box for a person that finds and acts."],
      ["Privacy is promised, not shown", "Few systems show, in a way you can check, that no data leaves the computer."],
      ["Real limits are rarely reported", "Short queries and large folders are where meaning search breaks. I measure both."],
    ];
    gaps.forEach((g, i) => {
      const yy = 2.35 + i * 1.4;
      card(s, 6.9, yy, 5.7, 1.2);
      s.addText(String(i + 1), { x: 7.05, y: yy + 0.2, w: 0.6, h: 0.8, margin: 0, align: "center", valign: "middle", fontFace: HEAD, fontSize: 34, bold: true, color: C.amber });
      s.addText(g[0], { x: 7.8, y: yy + 0.14, w: 4.65, h: 0.36, margin: 0, fontFace: BODY, bold: true, fontSize: 15, color: C.cream });
      s.addText(g[1], { x: 7.8, y: yy + 0.52, w: 4.65, h: 0.6, margin: 0, fontFace: BODY, fontSize: 12.5, color: C.body, valign: "top" });
    });
  }

  // 6 how it works (cluster)
  {
    const s = frame(pres, { n: 6, kicker: "Solution", title: "How DreamOS works, in four steps", dots: "cluster", seed: 6,
      notes: "Read, index, understand, answer. The dots at the bottom have gathered into three groups: that is the idea of the whole project, similar meaning lands close together." });
    plan.push("morph");
    const steps = [
      ["1", "Read", "Each file is cut into pieces."],
      ["2", "Index", "A local model turns each piece into a point on a map of meaning. Points and file details stay on this computer, in two local databases."],
      ["3", "Understand", "Your question is worked out: find, open, relate, organise, or suggest a workspace."],
      ["4", "Answer", "You get cards with the best files, the reason they matched, and buttons to act."],
    ];
    steps.forEach((st, i) => {
      const x = 0.9 + i * 3.0;
      card(s, x, 2.05, 2.7, 3.3);
      s.addShape("ellipse", { x: x + 0.25, y: 2.3, w: 0.6, h: 0.6, fill: { color: C.amber }, line: { color: C.amber, width: 0 } });
      s.addText(st[0], { x: x + 0.25, y: 2.3, w: 0.6, h: 0.6, margin: 0, align: "center", valign: "middle", fontFace: HEAD, bold: true, fontSize: 20, color: C.ink });
      s.addText(st[1], { x: x + 0.25, y: 3.1, w: 2.2, h: 0.4, margin: 0, fontFace: HEAD, bold: true, fontSize: 21, color: C.cream });
      s.addText(st[2], { x: x + 0.25, y: 3.58, w: 2.25, h: 1.7, margin: 0, fontFace: BODY, fontSize: 14, color: C.body, valign: "top" });
      if (i < 3) s.addText("›", { x: x + 2.7, y: 3.3, w: 0.3, h: 0.5, margin: 0, align: "center", fontFace: BODY, fontSize: 28, bold: true, color: C.amber });
    });
    s.addText("Similar meaning lands close together, even with no words in common.", { x: 0.9, y: 5.6, w: 11.6, h: 0.4, margin: 0, fontFace: HEAD, italic: true, fontSize: 18, color: C.amber, align: "center" });
  }

  // 7 architecture
  {
    const s = frame(pres, { n: 7, kicker: "Architecture", title: "Everything runs on one computer", dots: "rail", seed: 7,
      notes: "Walk the diagram left to right: the Tauri and React window, the FastAPI service on loopback, Ollama for the two models, SQLite and ChromaDB for storage. Nothing crosses the network boundary." });
    plan.push("morph");
    s.addShape("roundRect", { x: 0.9, y: 1.85, w: 8.5, h: 4.5, fill: { color: C.cream }, line: { color: C.cream, width: 0 }, rectRadius: 0.1, shadow: shadow() });
    s.addImage({ path: path.join(DIAG, "01_architecture.png"), x: 1.05, y: 2.0, w: 8.2, h: 8.2 * 1218 / 2352 });
    const pts = [
      ["Desktop app", "React, TypeScript and Tauri (a small native window)."],
      ["Service", "Python with FastAPI, listening on 127.0.0.1 only."],
      ["Models", "Ollama runs nomic-embed-text (meaning) and llama3.2 (understanding)."],
      ["Storage", "SQLite for details and history; ChromaDB for meaning vectors."],
    ];
    pts.forEach((p, i) => {
      const y = 1.85 + i * 1.15;
      s.addText(p[0], { x: 9.75, y, w: 2.9, h: 0.32, margin: 0, fontFace: BODY, bold: true, fontSize: 14, color: C.amber });
      s.addText(p[1], { x: 9.75, y: y + 0.34, w: 2.9, h: 0.7, margin: 0, fontFace: BODY, fontSize: 12, color: C.body, valign: "top" });
    });
  }

  // 8 modules
  {
    const s = frame(pres, { n: 8, kicker: "Modules", title: "Six modules, each with one job", dots: "topRow", seed: 8,
      notes: "One sentence per module. All six are built and tested; the three on the right were added after the first monitoring." });
    plan.push("morph");
    const mods = [
      ["Understanding", "Works out what you want from a plain sentence."],
      ["Search", "Finds files close in meaning, and says when it is only a guess."],
      ["Organiser", "Suggests categories and tags, moves files, and can undo."],
      ["Connections", "Links files that are similar, name each other, or share tags."],
      ["Memory", "Remembers the chat so follow-ups make sense."],
      ["Workspaces", "Suggests groups of related files and opens them together."],
    ];
    mods.forEach((m, i) => {
      const col = Math.floor(i / 3), row = i % 3;
      const x = 0.9 + col * 5.95, y = 1.95 + row * 1.55;
      card(s, x, y, 5.75, 1.35);
      s.addShape("ellipse", { x: x + 0.25, y: y + 0.3, w: 0.75, h: 0.75, fill: { color: C.bg }, line: { color: C.amber, width: 1.5 } });
      s.addText(String(i + 1).padStart(2, "0"), { x: x + 0.25, y: y + 0.3, w: 0.75, h: 0.75, margin: 0, align: "center", valign: "middle", fontFace: HEAD, bold: true, fontSize: 17, color: C.amber });
      s.addText(m[0], { x: x + 1.3, y: y + 0.22, w: 4.2, h: 0.4, margin: 0, fontFace: BODY, bold: true, fontSize: 17, color: C.cream });
      s.addText(m[1], { x: x + 1.3, y: y + 0.66, w: 4.2, h: 0.55, margin: 0, fontFace: BODY, fontSize: 12.5, color: C.body, valign: "top" });
    });
  }

  // 9 screens
  {
    const s = frame(pres, { n: 9, kicker: "The app", title: "What the user sees", dots: "bottomRow", seed: 9,
      notes: "Switch to the live app here if time allows. Chat answers with cards that say why each file matched. The graph shows links and the reason for each. Workspaces are suggested groups, one click to open." });
    plan.push("morph");
    const shots = [
      ["ui-chat.png", "Chat", "Ask in plain words; cards show why each file matched."],
      ["ui-knowledge-graph.png", "Knowledge graph", "Three kinds of link: similar content, one file names another, shared tags."],
      ["ui-workspaces.png", "Workspaces", "Suggested groups, one click to create and open."],
    ];
    shots.forEach((sh, i) => {
      const x = 0.9 + i * 3.95, w = 3.75, h = w * 1000 / 1280;
      s.addShape("roundRect", { x, y: 1.95, w, h: h + 0.12, fill: { color: C.cream }, line: { color: C.cream, width: 0 }, rectRadius: 0.08, shadow: shadow() });
      s.addImage({ path: path.join(SHOTS, sh[0]), x: x + 0.06, y: 2.01, w: w - 0.12, h: h });
      s.addText(sh[1], { x, y: 1.95 + h + 0.3, w, h: 0.35, margin: 0, fontFace: BODY, bold: true, fontSize: 16, color: C.amber });
      s.addText(sh[2], { x, y: 1.95 + h + 0.68, w, h: 0.7, margin: 0, fontFace: BODY, fontSize: 12.5, color: C.body, valign: "top" });
    });
  }

  // 10 privacy ring
  {
    const s = frame(pres, { n: 10, kicker: "Privacy you can check", title: "Nothing leaves this computer", dots: "ring", seed: 10, titleW: 7.5,
      notes: "The claim is checkable. The app has a Privacy tab that lists every service it talks to and marks each as this computer only or another computer. From a terminal, netstat shows the service bound to 127.0.0.1 only. Be clear that the audit reads config; it does not inspect traffic." });
    plan.push("morph");
    const pts = [
      "A Privacy tab lists every service DreamOS talks to.",
      "Each is marked \"this computer only\" or \"another computer\".",
      "If someone points it at a remote model, the warning turns red.",
    ];
    pts.forEach((t, i) => {
      s.addShape("rect", { x: 0.9, y: 2.2 + i * 0.85, w: 0.14, h: 0.14, fill: { color: C.amber }, line: { color: C.amber, width: 0 } });
      s.addText(t, { x: 1.25, y: 2.08 + i * 0.85, w: 5.4, h: 0.6, margin: 0, fontFace: BODY, fontSize: 15, color: C.body, valign: "top" });
    });
    s.addShape("roundRect", { x: 0.9, y: 4.95, w: 5.8, h: 1.3, fill: { color: C.panel }, line: { color: C.line, width: 0.75 }, rectRadius: 0.1 });
    s.addText("Check it yourself", { x: 1.1, y: 5.05, w: 5.4, h: 0.3, margin: 0, fontFace: MONO, fontSize: 10, color: C.teal, charSpacing: 2 });
    s.addText("netstat -ano", { x: 1.1, y: 5.35, w: 5.4, h: 0.4, margin: 0, fontFace: MONO, fontSize: 18, bold: true, color: C.cream });
    s.addText("The service listens on 127.0.0.1 only, so no other computer can reach it.", { x: 1.1, y: 5.78, w: 5.4, h: 0.4, margin: 0, fontFace: BODY, fontSize: 11.5, color: C.body });
    s.addText("127.0.0.1", { x: 7.75, y: 3.45, w: 4.0, h: 0.8, margin: 0, align: "center", fontFace: MONO, fontSize: 34, bold: true, color: C.cream });
    s.addText("this computer only", { x: 7.75, y: 4.25, w: 4.0, h: 0.4, margin: 0, align: "center", fontFace: HEAD, italic: true, fontSize: 16, color: C.amber });
  }

  // 11 testing
  {
    const s = frame(pres, { n: 11, kicker: "Testing", title: "How I checked it works", dots: "rail", seed: 11,
      notes: "125 backend tests all pass offline, run on 30 Nov 2026. The three layers: single pieces, joined-up flows against the real models, and the real desktop window driven like a user. A new regression test is always run once against the old code to watch it fail." });
    plan.push("morph");
    s.addText("125", { x: 0.9, y: 1.85, w: 4.6, h: 2.0, margin: 0, fontFace: HEAD, bold: true, fontSize: 120, color: C.amber, valign: "middle" });
    s.addText("automated backend tests, all offline and passing (last run 30 Nov 2026). GitHub Actions runs them on every push.", {
      x: 0.9, y: 3.95, w: 4.4, h: 1.3, margin: 0, fontFace: BODY, fontSize: 14, color: C.body, valign: "top",
    });
    const tiers = [
      ["Small checks", "One piece at a time: ranking, the memory rule, the reversal of a move."],
      ["Joined-up checks", "Index a folder, search it, organise it, undo it, against the real AI models."],
      ["Real app", "The desktop window itself, driven like a user would drive it."],
    ];
    tiers.forEach((t, i) => {
      const y = 1.95 + i * 1.5;
      card(s, 6.0, y, 6.6, 1.3);
      s.addShape("rect", { x: 6.0, y, w: 0.09, h: 1.3, fill: { color: C.teal }, line: { color: C.teal, width: 0 } });
      s.addText(t[0], { x: 6.35, y: y + 0.16, w: 6.0, h: 0.38, margin: 0, fontFace: BODY, bold: true, fontSize: 17, color: C.cream });
      s.addText(t[1], { x: 6.35, y: y + 0.6, w: 6.0, h: 0.6, margin: 0, fontFace: BODY, fontSize: 13, color: C.body, valign: "top" });
    });
  }

  // 12 scale
  {
    const s = frame(pres, { n: 12, kicker: "Results: scale", title: "Rebuilding the map of 5,000 files takes " + r1(b5k.graph_rebuild_seconds) + " seconds", dots: "topRow", seed: 12, titleW: 12,
      notes: "Fake but realistic folders of 500, 2,000 and 5,000 files, twelve topics, real models, an ordinary laptop with no graphics card. Every number comes from one script anyone can rerun." });
    plan.push("morph");
    s.addChart(pres.charts.BAR, [{ name: "Knowledge-graph rebuild (s)", labels: ["500 files", "2,000 files", "5,000 files"], values: [Number(r1(b500.graph_rebuild_seconds)), Number(r1(b2k.graph_rebuild_seconds)), Number(r1(b5k.graph_rebuild_seconds))] }], {
      x: 0.9, y: 2.0, w: 7.2, h: 4.4, barDir: "col",
      chartColors: [C.amber], chartArea: { fill: { color: C.panel }, roundedCorners: true }, plotArea: { fill: { color: C.panel } },
      catAxisLabelColor: C.body, valAxisLabelColor: C.muted, catAxisLabelFontFace: BODY, valAxisLabelFontFace: BODY,
      valGridLine: { color: C.line, size: 0.5 }, catGridLine: { style: "none" },
      showValue: true, dataLabelPosition: "outEnd", dataLabelColor: C.cream, dataLabelFontSize: 14, dataLabelFormatCode: "0.0",
      showLegend: false, showTitle: true, title: "Seconds to rebuild the file-relationship map (lower is better)", titleColor: C.cream, titleFontSize: 13, titleFontFace: BODY,
    });
    const stats = [
      [r1(b5k.index_seconds) + " s", "to index 5,000 files, about 18 files every second"],
      [r1(b500.search_p50_ms) + " ms", "median search at 500 files; " + r1(b5k.search_p50_ms) + " ms at 5,000"],
    ];
    stats.forEach((st, i) => {
      const y = 2.0 + i * 2.25;
      card(s, 8.5, y, 4.1, 2.05);
      s.addText(st[0], { x: 8.75, y: y + 0.2, w: 3.7, h: 0.9, margin: 0, fontFace: HEAD, bold: true, fontSize: 40, color: C.amber, valign: "middle" });
      s.addText(st[1], { x: 8.75, y: y + 1.12, w: 3.7, h: 0.8, margin: 0, fontFace: BODY, fontSize: 13, color: C.body, valign: "top" });
    });
  }

  // 13 meaning vs keywords
  {
    const s = frame(pres, { n: 13, kicker: "Results: quality", title: "Does meaning beat keywords? I measured it", dots: "bottomRow", seed: 13,
      notes: "36 questions and their correct files were written down before the run. A script, not me, sorted them into shares-a-word and no-shared-word. The no-shared-word column is the point: filename and keyword search score zero there. Small test set, so every score has a 95% interval in the report." });
    plan.push("morph");
    const grp = (sys) => [RETR.sharing_words[sys].hit_at_1, RETR.no_shared_words[sys].hit_at_1];
    const cats = ["Question shares a word (26)", "No shared word (10)"];
    s.addChart(pres.charts.BAR, [
      { name: "Filename match", labels: cats, values: grp("filename") },
      { name: "Keyword index (BM25)", labels: cats, values: grp("keyword") },
      { name: "Embeddings only", labels: cats, values: grp("embedding") },
      { name: "DreamOS", labels: cats, values: grp("dreamos") },
], {
      x: 0.9, y: 2.0, w: 7.6, h: 4.4, barDir: "col", barGrouping: "clustered",
      chartColors: [C.muted, C.teal, C.line, C.amber], chartArea: { fill: { color: C.panel }, roundedCorners: true }, plotArea: { fill: { color: C.panel } },
      catAxisLabelColor: C.body, valAxisLabelColor: C.muted, catAxisLabelFontFace: BODY,
      valAxisMaxVal: 1.12, valAxisMinVal: 0, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0%",
      valGridLine: { color: C.line, size: 0.5 }, catGridLine: { style: "none" },
      showValue: true, dataLabelPosition: "outEnd", dataLabelColor: C.cream, dataLabelFontSize: 10, dataLabelFormatCode: "0%",
      showLegend: true, legendPos: "b", legendColor: C.body, legendFontSize: 11, legendFontFace: BODY,
      showTitle: true, title: "Share of questions where the right file is ranked first", titleColor: C.cream, titleFontSize: 13, titleFontFace: BODY,
    });
    s.addText("94%", { x: 8.9, y: 1.95, w: 3.7, h: 1.1, margin: 0, fontFace: HEAD, bold: true, fontSize: 60, color: C.amber, valign: "middle" });
    s.addText("first-place answers over 36 questions, against 56% for a keyword index and 33% for filename search.", { x: 8.9, y: 3.1, w: 3.7, h: 1.2, margin: 0, fontFace: BODY, fontSize: 13, color: C.body, valign: "top" });
    s.addText("0.80 vs 0.00", { x: 8.9, y: 4.5, w: 3.7, h: 0.6, margin: 0, fontFace: HEAD, bold: true, fontSize: 28, color: C.teal, valign: "middle" });
    s.addText("when the question shares no word with the file: \"present for my mother\" finds the list that says \"Mom's birthday\".", { x: 8.9, y: 5.15, w: 3.7, h: 1.3, margin: 0, fontFace: BODY, fontSize: 12.5, color: C.body, valign: "top" });
  }

  // 14 bugs found by measuring
  {
    const s = frame(pres, { n: 14, kicker: "What testing exposed", title: "Three real defects, found by measuring", dots: "rail", seed: 14,
      notes: "Each fix was proved, not assumed: checked against the original code on random data, with a test that fails on the old behaviour. The IPv6 one is a good story: the word localhost was tried over IPv6 first on this machine." });
    plan.push("morph");
    const rows = [
      ["1 s → 15 ms", "per embedding call", "The name \"localhost\" was tried over IPv6 first. Fix: use 127.0.0.1. Search median went from about 2 s to about 50 ms."],
      ["143 s → 3.2 s", "map rebuild at 5,000 files", "Cost grew with the square of the file count. Profiling showed 98% of the time was one all-pairs check. Replaced it; the links are identical, with tests that say so."],
      ["Stale → right", "follow-up answers", "A question on a new topic was answered with an old result. Fix: direct evidence now wins over the model's guess, with a test that fails on the old behaviour."],
    ];
    rows.forEach((r, i) => {
      const y = 1.95 + i * 1.6;
      card(s, 0.9, y, 11.7, 1.4);
      s.addText(r[0], { x: 1.15, y: y + 0.15, w: 4.1, h: 0.7, margin: 0, fontFace: HEAD, bold: true, fontSize: 30, color: C.amber, valign: "middle" });
      s.addText(r[1], { x: 1.15, y: y + 0.85, w: 4.1, h: 0.35, margin: 0, fontFace: MONO, fontSize: 11, color: C.teal });
      s.addText(r[2], { x: 5.5, y: y + 0.15, w: 6.9, h: 1.1, margin: 0, fontFace: BODY, fontSize: 13, color: C.body, valign: "middle" });
    });
  }

  // 15 honest limits
  {
    const s = frame(pres, { n: 15, kicker: "Honest limits", title: "Where DreamOS is weaker", dots: "arc", seed: 15,
      notes: "Say these before the examiner does. One-word queries are shown as guesses and never opened. The 3B model gets 88% of new phrasings. The n-by-n similarity matrix is about 200 MB at 5,000 files. Windows only, one user." });
    plan.push("morph");
    const lim = [
      ["One-word questions", "\"meeting notes\" can rank a file that only mentions a meeting above the real notes. These show as guesses and a guess is never opened."],
      ["Borderline wording", "A 3-billion-parameter model sometimes misreads intent. Measured on new phrasings: 88% correct."],
      ["Very large folders", "Comparing every file with every other uses memory that grows with the square of the count: about 200 MB at 5,000 files. Tens of thousands would need an approximate method."],
      ["One computer, Windows only", "Not designed for several users, phones, or syncing between machines."],
    ];
    lim.forEach((l, i) => {
      const x = 0.9 + (i % 2) * 5.95, y = 1.95 + Math.floor(i / 2) * 2.3;
      card(s, x, y, 5.75, 2.1);
      s.addShape("rect", { x, y, w: 0.09, h: 2.1, fill: { color: C.rose }, line: { color: C.rose, width: 0 } });
      s.addText(l[0], { x: x + 0.35, y: y + 0.2, w: 5.2, h: 0.4, margin: 0, fontFace: BODY, bold: true, fontSize: 17, color: C.cream });
      s.addText(l[1], { x: x + 0.35, y: y + 0.68, w: 5.2, h: 1.3, margin: 0, fontFace: BODY, fontSize: 13, color: C.body, valign: "top" });
    });
  }

  // 16 delivered / future / paper
  {
    const s = frame(pres, { n: 16, kicker: "Conclusion", title: "What I delivered, and what comes next", dots: "topRow", seed: 16,
      notes: "Delivered on the left. Future scope in the middle. The paper: submitted 21 Oct 2026 to Confluence 2027 (CMT paper 631), under review, decision expected 25 Dec 2026. It is not accepted yet, so say submitted, not published." });
    plan.push("morph");
    const cols = [
      ["DELIVERED", C.amber, [
        "Six working modules, tested end to end",
        "A privacy check you can run yourself",
        "Tested at 5,000 files, weak spots reported",
        "94% vs 56% first-place answers against keyword search",
        "Real defects found by testing and fixed, each with a test",
      ]],
      ["FUTURE SCOPE", C.teal, [
        "Test on real documents, with consent",
        "A faster method for very large folders",
        "Scanned documents and images",
        "An installer that includes the AI models",
      ]],
    ];
    cols.forEach((c, i) => {
      const x = 0.9 + i * 4.3;
      s.addText(c[0], { x, y: 1.95, w: 4.0, h: 0.3, margin: 0, fontFace: MONO, fontSize: 11, color: c[1], charSpacing: 3 });
      const runs = c[2].map((t, j) => ({ text: t, options: { bullet: { indent: 14 }, breakLine: j < c[2].length - 1, paraSpaceAfter: 12 } }));
      s.addText(runs, { x, y: 2.4, w: 4.0, h: 4.0, margin: 0, fontFace: BODY, fontSize: 15.5, color: C.body, valign: "top" });
    });
    card(s, 9.55, 1.95, 3.05, 3.9, C.panel2);
    s.addText("RESEARCH PAPER", { x: 9.8, y: 2.15, w: 2.6, h: 0.3, margin: 0, fontFace: MONO, fontSize: 11, color: C.amber, charSpacing: 3 });
    s.addText("Submitted", { x: 9.8, y: 2.6, w: 2.6, h: 0.6, margin: 0, fontFace: HEAD, bold: true, fontSize: 28, color: C.cream });
    s.addText("21 Oct 2026 to Confluence 2027 (IEEE, Amity Noida). Under review; decision due 25 Dec 2026.", { x: 9.8, y: 3.3, w: 2.6, h: 1.6, margin: 0, fontFace: BODY, fontSize: 13, color: C.body, valign: "top" });
    s.addText("Not yet accepted or published.", { x: 9.8, y: 5.0, w: 2.6, h: 0.6, margin: 0, fontFace: BODY, italic: true, fontSize: 12, color: C.muted, valign: "top" });
  }

  // 17 thanks
  {
    const s = pres.addSlide();
    plan.push("fade");
    s.background = { color: C.bg };
    addDots(s, "scatterEnd", 33);
    s.addText("Thank you", { x: 0.9, y: 2.2, w: 9, h: 1.5, margin: 0, fontFace: HEAD, bold: true, fontSize: 80, color: C.cream });
    s.addText("Questions, and a live demo.", { x: 0.95, y: 3.85, w: 8, h: 0.6, margin: 0, fontFace: HEAD, italic: true, fontSize: 24, color: C.amber });
    s.addText("github.com/zaidwhy/dreamos-college-project  (public)", { x: 0.95, y: 5.0, w: 9, h: 0.4, margin: 0, fontFace: MONO, fontSize: 13, color: C.body });
    s.addText("Zaid Ali Syed  |  Guide: Dr. Minakshi R. Rajput  |  MGM University", { x: 0.95, y: 5.45, w: 9, h: 0.4, margin: 0, fontFace: BODY, fontSize: 13, color: C.muted });
    s.addText("17 / " + TOTAL, { x: 11.3, y: 7.0, w: 1.6, h: 0.3, margin: 0, fontFace: MONO, fontSize: 10, color: C.muted, align: "right" });
    s.addNotes("Close on the privacy claim and offer the live demo. Have docs/DEMO-SCRIPT.md open for the order.");
  }

  if (plan.length !== TOTAL) throw new Error(`expected ${TOTAL} slides, built ${plan.length}`);
  await pres.writeFile({ fileName: OUT });
  await addTransitions(OUT, plan);
  console.log("wrote", OUT, plan.length, "slides");
}

main().catch((e) => { console.error(e); process.exit(1); });
