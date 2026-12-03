/*
 * Moteur des notebooks JS de la formation.
 *
 * Une page de notebook contient, dans <main id="notebook">, une suite de :
 *   <script type="text/markdown">  ...théorie en Markdown...  </script>
 *   <script type="text/x-cell">    ...code JavaScript...      </script>
 *
 * Ce module transforme ces blocs en cellules : Markdown rendu, code éditable,
 * bouton ▶ (ou Maj+Entrée), sortie affichée sous la cellule. Les variables
 * de premier niveau sont partagées entre cellules, comme dans Jupyter.
 *
 * Disponible dans toutes les cellules :
 *   env          réglages de la page (OLLAMA_HOST, OLLAMA_MODEL, clés API…) — l'équivalent de os.environ
 *   console.log  s'affiche sous la cellule
 *   stdout.write écrit sans retour à la ligne (streaming token par token)
 *   display(x)   affiche une valeur ou un élément HTML sous la cellule
 */
import * as acorn from "https://cdn.jsdelivr.net/npm/acorn@8.12.1/dist/acorn.mjs";
import { marked } from "https://cdn.jsdelivr.net/npm/marked@12.0.2/lib/marked.esm.js";
import { transformCell, createScope, compileCell } from "./transform.js";

const CodeMirror = window.CodeMirror;
const hljs = window.hljs;

/* ------------------------------------------------------------------ */
/* Réglages (équivalent des variables d'environnement du docker-compose) */
/* ------------------------------------------------------------------ */
const SETTINGS = [
  { key: "OLLAMA_HOST", label: "URL Ollama", def: "http://localhost:11434" },
  { key: "OLLAMA_MODEL", label: "Modèle", def: "gemma3:4b" },
  { key: "OLLAMA_TOOL_MODEL", label: "Modèle agents (tools)", def: "llama3.2:3b" },
  { key: "ANTHROPIC_API_KEY", label: "Clé Anthropic (optionnel)", def: "", secret: true },
  { key: "OPENAI_API_KEY", label: "Clé OpenAI (optionnel)", def: "", secret: true },
];

const safeStorage = (kind) => {
  try { const s = window[kind]; s.getItem("x"); return s; } catch { return null; }
};
const local = safeStorage("localStorage");
const session = safeStorage("sessionStorage");

const env = {};
for (const s of SETTINGS) {
  // Les clés API ne vivent que le temps de l'onglet (sessionStorage), jamais en localStorage.
  const store = s.secret ? session : local;
  env[s.key] = store?.getItem(`nbjs.env.${s.key}`) || s.def;
}
function saveSetting(s, value) {
  env[s.key] = value || s.def;
  const store = s.secret ? session : local;
  try { value ? store?.setItem(`nbjs.env.${s.key}`, value) : store?.removeItem(`nbjs.env.${s.key}`); } catch {}
}

/* ------------------------------------------------------------------ */
/* Affichage des valeurs (version simplifiée de util.inspect de Node)  */
/* ------------------------------------------------------------------ */
function inspect(v, depth = 0, seen = new WeakSet()) {
  const pad = "  ".repeat(depth + 1), end = "  ".repeat(depth);
  if (v === null) return "null";
  if (v === undefined) return "undefined";
  if (typeof v === "string") return depth === 0 ? v : JSON.stringify(v);
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (typeof v === "bigint") return `${v}n`;
  if (typeof v === "symbol") return v.toString();
  if (typeof v === "function") {
    return v.prototype && /^class\s/.test(Function.prototype.toString.call(v))
      ? `[class ${v.name}]` : `[Function ${v.name || "(anonyme)"}]`;
  }
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  if (v instanceof Date) return v.toISOString();
  if (v instanceof HTMLElement) return `<${v.tagName.toLowerCase()}>`;
  if (seen.has(v)) return "[Circular]";
  if (depth > 5) return Array.isArray(v) ? "[Array]" : "[Object]";
  seen.add(v);

  if (ArrayBuffer.isView(v) || Array.isArray(v)) {
    const arr = Array.from(v);
    const allPrim = arr.every((x) => x === null || typeof x !== "object");
    const max = allPrim && arr.length > 12 ? 10 : 100;
    const items = arr.slice(0, max).map((x) => inspect(x, depth + 1, seen));
    if (arr.length > max) items.push(`... ${arr.length - max} de plus`);
    const prefix = Array.isArray(v) ? "" : `${v.constructor.name}(${arr.length}) `;
    const flat = `${prefix}[ ${items.join(", ")} ]`;
    if (allPrim && flat.length < 100) return arr.length ? flat : `${prefix}[]`;
    return `${prefix}[\n${items.map((i) => pad + i).join(",\n")}\n${end}]`;
  }
  if (v instanceof Map) {
    const items = [...v].map(([k, x]) => `${pad}${inspect(k, depth + 1, seen)} => ${inspect(x, depth + 1, seen)}`);
    return `Map(${v.size}) {\n${items.join(",\n")}\n${end}}`;
  }
  if (v instanceof Set) return `Set(${v.size}) ${inspect([...v], depth, seen)}`;

  // Objets LangChain : on masque la plomberie interne (lc_*, _*, champs vides).
  const name = v.constructor && v.constructor !== Object ? v.constructor.name : "";
  const keys = Object.keys(v).filter((k) => {
    if (k.startsWith("lc_") || k.startsWith("_")) return false;
    if (!name) return true;
    const x = v[k];
    if (x === undefined) return false;
    if (Array.isArray(x) && x.length === 0) return false;
    if (x && typeof x === "object" && !Array.isArray(x) && Object.keys(x).length === 0) return false;
    return true;
  });
  if (!keys.length) return `${name ? name + " " : ""}{}`;
  const items = keys.map((k) => {
    const label = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
    return `${pad}${label}: ${inspect(v[k], depth + 1, seen)}`;
  });
  return `${name ? name + " " : ""}{\n${items.join(",\n")}\n${end}}`;
}

/* ------------------------------------------------------------------ */
/* Sortie des cellules : console, stdout.write, display                */
/* ------------------------------------------------------------------ */
let currentOut = null; // élément de sortie de la cellule en cours d'exécution

function outLine(kind, text) {
  if (!currentOut) return;
  const last = currentOut.lastElementChild;
  // stdout.write et console.log consécutifs partagent le même bloc <pre>
  if (kind === "log" && last?.classList.contains("out-text")) {
    last.textContent += (last.dataset.open === "1" ? "\n" : "") + text + "\n";
    last.dataset.open = "0";
  } else {
    const pre = document.createElement("pre");
    pre.className = kind === "log" ? "out-text" : `out-text out-${kind}`;
    pre.textContent = text + "\n";
    currentOut.append(pre);
  }
  currentOut.hidden = false;
}

const nativeConsole = { ...console };
for (const kind of ["log", "info", "warn", "error", "debug"]) {
  console[kind] = (...args) => {
    nativeConsole[kind](...args);
    const k = kind === "info" || kind === "debug" ? "log" : kind;
    outLine(k, args.map((a) => inspect(a)).join(" "));
  };
}

const stdout = {
  write(chunk) {
    nativeConsole.log(chunk);
    if (!currentOut) return true;
    let last = currentOut.lastElementChild;
    if (!last?.classList.contains("out-text") || last.classList.length > 1) {
      last = document.createElement("pre");
      last.className = "out-text";
      currentOut.append(last);
    }
    last.textContent += String(chunk);
    last.dataset.open = "1";
    currentOut.hidden = false;
    return true;
  },
};

function display(x) {
  if (!currentOut) return x;
  if (x instanceof Node) {
    const box = document.createElement("div");
    box.className = "out-html";
    box.append(x);
    currentOut.append(box);
    currentOut.hidden = false;
  } else {
    outLine("log", inspect(x));
  }
  return x;
}

function showError(out, err) {
  const pre = document.createElement("pre");
  pre.className = "out-text out-error";
  let text = `${err?.name ?? "Error"}: ${err?.message ?? err}`;
  if (err?.cause) text += `\n  cause : ${err.cause?.message ?? err.cause}`;
  if (/Failed to fetch|NetworkError|ECONNREFUSED/i.test(text)) {
    text += `\n\n💡 Le navigateur n'arrive pas à joindre le serveur.` +
      `\n   - Ollama tourne-t-il ? (${env.OLLAMA_HOST}) Testez avec le bouton « Tester Ollama » en haut.` +
      `\n   - Page servie par un serveur web (http://localhost:…) et non ouverte en file:// ?`;
  }
  pre.textContent = text;
  out.append(pre);
  out.hidden = false;
}

/* ------------------------------------------------------------------ */
/* Portée partagée + import dynamique                                  */
/* ------------------------------------------------------------------ */
const scope = createScope();
const builtins = () => Object.assign(scope.store, { env, stdout, display });
builtins();

const nbApi = {
  async import(spec) {
    const note = document.createElement("div");
    note.className = "out-loading";
    note.textContent = `⏳ chargement de ${spec}…`;
    const host = currentOut;
    const timer = setTimeout(() => { host?.append(note); if (host) host.hidden = false; }, 400);
    try {
      return await import(spec);
    } catch (e) {
      if (/Failed to resolve module specifier|bare specifier/i.test(e.message)) {
        throw new Error(`Paquet « ${spec} » inconnu : ajoutez-le à runtime/importmap.js`);
      }
      throw e;
    } finally {
      clearTimeout(timer);
      note.remove();
    }
  },
};

/* ------------------------------------------------------------------ */
/* Construction de la page                                             */
/* ------------------------------------------------------------------ */
const main = document.getElementById("notebook");
const pageKey = `nbjs.code.${location.pathname}`;
const cells = [];
let execCount = 0;
let queue = Promise.resolve();

marked.setOptions({ gfm: true, breaks: false });

function renderMarkdown(src) {
  const div = document.createElement("section");
  div.className = "cell md";
  div.innerHTML = marked.parse(dedent(src));
  div.querySelectorAll("pre code").forEach((c) => {
    if (!c.className) c.className = "language-plaintext";
    hljs?.highlightElement(c);
  });
  div.querySelectorAll("a[href^='http']").forEach((a) => { a.target = "_blank"; a.rel = "noopener"; });
  return div;
}

function dedent(s) {
  const lines = s.replace(/^\s*\n/, "").replace(/\s+$/, "").split("\n");
  const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(Number.isFinite(ind) ? ind : 0)).join("\n");
}

function loadSaved() {
  try { return JSON.parse(local?.getItem(pageKey) || "{}"); } catch { return {}; }
}
const saved = loadSaved();
function persist() {
  const data = {};
  cells.forEach((c, i) => { if (c.editor.getValue() !== c.original) data[i] = c.editor.getValue(); });
  try { Object.keys(data).length ? local?.setItem(pageKey, JSON.stringify(data)) : local?.removeItem(pageKey); } catch {}
}

function buildCodeCell(src) {
  const index = cells.length;
  const original = dedent(src);
  const wrap = document.createElement("section");
  wrap.className = "cell code";
  wrap.innerHTML = `
    <div class="gutter"><button class="run" title="Exécuter (Maj+Entrée)">▶</button><span class="count">[ ]</span></div>
    <div class="body">
      <div class="editor"></div>
      <div class="meta"><span class="status"></span><button class="restore" hidden title="Revenir au code d'origine">↺ code d'origine</button></div>
      <div class="output" hidden></div>
    </div>`;
  const editor = CodeMirror(wrap.querySelector(".editor"), {
    value: saved[index] ?? original,
    mode: "javascript",
    theme: "nbjs",
    lineNumbers: false,
    matchBrackets: true,
    indentUnit: 2,
    tabSize: 2,
    viewportMargin: Infinity,
    lineWrapping: true,
    placeholder: "// À vous de jouer : écrivez le code de cette cellule",
    extraKeys: {
      "Shift-Enter": () => { run(cell); focusNext(index); },
      "Ctrl-Enter": () => run(cell),
      "Cmd-Enter": () => run(cell),
      Tab: (cm) => cm.execCommand(cm.somethingSelected() ? "indentMore" : "insertSoftTab"),
    },
  });
  const cell = {
    index, wrap, editor, original,
    out: wrap.querySelector(".output"),
    count: wrap.querySelector(".count"),
    status: wrap.querySelector(".status"),
    restore: wrap.querySelector(".restore"),
  };
  const syncRestore = () => { cell.restore.hidden = editor.getValue() === original; };
  let t;
  editor.on("change", () => { syncRestore(); clearTimeout(t); t = setTimeout(persist, 400); });
  syncRestore();
  cell.restore.onclick = () => { editor.setValue(original); persist(); };
  wrap.querySelector(".run").onclick = () => run(cell);
  cells.push(cell);
  return wrap;
}

function focusNext(i) {
  const next = cells[i + 1];
  if (next) { next.editor.focus(); next.wrap.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
}

function run(cell) {
  cell.wrap.classList.add("queued");
  cell.status.textContent = "en attente…";
  const p = queue.then(() => execute(cell));
  queue = p.catch(() => {});
  return p;
}

async function execute(cell) {
  const code = cell.editor.getValue();
  cell.wrap.classList.remove("queued", "failed");
  cell.wrap.classList.add("running");
  cell.out.replaceChildren();
  cell.out.hidden = true;
  cell.count.textContent = "[*]";
  cell.status.textContent = "exécution…";
  currentOut = cell.out;
  const t0 = performance.now();
  let ok = true;
  try {
    if (!code.trim()) throw new Error("Cellule vide : écrivez du code avant de l'exécuter.");
    const t = transformCell(code, acorn);
    scope.declare(t.declared);
    const value = await compileCell(t.code)(scope.proxy, nbApi);
    if (value !== undefined) {
      if (value instanceof Node) display(value);
      else {
        const pre = document.createElement("pre");
        pre.className = "out-text out-value";
        pre.textContent = inspect(value);
        cell.out.append(pre);
        cell.out.hidden = false;
      }
    }
  } catch (err) {
    ok = false;
    nativeConsole.error(err);
    showError(cell.out, err);
  } finally {
    currentOut = null;
    execCount += 1;
    cell.count.textContent = `[${execCount}]`;
    cell.wrap.classList.remove("running");
    cell.wrap.classList.toggle("failed", !ok);
    const s = (performance.now() - t0) / 1000;
    cell.status.textContent = `${ok ? "✓" : "✗"} ${s < 10 ? s.toFixed(2) : s.toFixed(1)} s`;
  }
  if (!ok) throw new Error("cell failed");
}

/* ------------------------------------------------------------------ */
/* Barre d'outils                                                      */
/* ------------------------------------------------------------------ */
function buildToolbar() {
  const bar = document.createElement("header");
  bar.className = "toolbar";
  const back = document.body.dataset.index || "../index.html";
  bar.innerHTML = `
    <a class="home" href="${back}" title="Sommaire">☰ Sommaire</a>
    <span class="spacer"></span>
    <span class="ollama-state" title="État d'Ollama">● Ollama ?</span>
    <button data-act="ping">Tester Ollama</button>
    <button data-act="runall">▶▶ Tout exécuter</button>
    <button data-act="clear">Effacer les sorties</button>
    <button data-act="reset" title="Oublie toutes les variables (comme « Restart kernel »)">⟲ Redémarrer</button>
    <button data-act="settings" aria-expanded="false">⚙ Réglages</button>
    <form class="settings" hidden></form>`;
  const form = bar.querySelector(".settings");
  for (const s of SETTINGS) {
    const lab = document.createElement("label");
    lab.innerHTML = `<span>${s.label}</span><input name="${s.key}" ${s.secret ? 'type="password" autocomplete="off"' : ""}>`;
    const input = lab.querySelector("input");
    input.value = s.secret ? (env[s.key] || "") : env[s.key];
    input.placeholder = s.def || (s.secret ? "non renseignée" : "");
    input.onchange = () => { saveSetting(s, input.value.trim()); if (s.key === "OLLAMA_HOST") ping(); };
    form.append(lab);
  }
  const note = document.createElement("p");
  note.className = "settings-note";
  note.textContent = "Dans le code : env.OLLAMA_HOST, env.OLLAMA_MODEL… Les clés API restent dans cet onglet (sessionStorage) et partent directement du navigateur vers le fournisseur : n'utilisez que des clés de test.";
  form.append(note);

  bar.addEventListener("click", async (e) => {
    const act = e.target.closest("button")?.dataset.act;
    if (act === "ping") ping();
    if (act === "settings") {
      form.hidden = !form.hidden;
      e.target.setAttribute("aria-expanded", String(!form.hidden));
    }
    if (act === "clear") cells.forEach((c) => { c.out.replaceChildren(); c.out.hidden = true; c.status.textContent = ""; c.count.textContent = "[ ]"; c.wrap.classList.remove("failed"); });
    if (act === "reset") {
      scope.reset(); builtins(); execCount = 0;
      cells.forEach((c) => { c.count.textContent = "[ ]"; c.status.textContent = ""; });
    }
    if (act === "runall") {
      for (const c of cells) {
        try { await run(c); } catch { c.wrap.scrollIntoView({ block: "center", behavior: "smooth" }); break; }
      }
    }
  });
  return bar;
}

async function ping() {
  const el = document.querySelector(".ollama-state");
  el.className = "ollama-state";
  el.textContent = "● Ollama…";
  try {
    const r = await fetch(`${env.OLLAMA_HOST.replace(/\/$/, "")}/api/tags`, { signal: AbortSignal.timeout(4000) });
    const models = (await r.json()).models?.map((m) => m.name) ?? [];
    const missing = [env.OLLAMA_MODEL, env.OLLAMA_TOOL_MODEL].filter((m) => !models.includes(m));
    el.classList.add(missing.length ? "warn" : "ok");
    el.textContent = missing.length ? `● Ollama OK, manque ${missing.join(", ")}` : `● Ollama OK (${models.length} modèles)`;
    el.title = models.join("\n");
  } catch {
    el.classList.add("ko");
    el.textContent = "● Ollama injoignable";
    el.title = `Impossible de joindre ${env.OLLAMA_HOST}. Lancez Ollama (ou docker compose up) et servez la page en http://localhost.`;
  }
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */
function boot() {
  if (location.protocol === "file:") {
    const warn = document.createElement("div");
    warn.className = "banner";
    warn.innerHTML = "⚠ Page ouverte en <code>file://</code> : les fichiers de données ne pourront pas être chargés. " +
      "Lancez <code>python -m http.server 8000</code> depuis <code>FormateurWorkspace/</code> puis ouvrez " +
      "<code>http://localhost:8000/notebooks_js/</code>.";
    document.body.prepend(warn);
  }
  document.body.prepend(buildToolbar());
  const blocks = [...main.querySelectorAll(":scope > script[type='text/markdown'], :scope > script[type='text/x-cell']")];
  for (const b of blocks) {
    b.replaceWith(b.type === "text/markdown" ? renderMarkdown(b.textContent) : buildCodeCell(b.textContent));
  }
  // CodeMirror a été créé hors du DOM : il doit remesurer maintenant que la cellule est affichée.
  cells.forEach((c) => c.editor.refresh());
  document.fonts?.ready.then(() => cells.forEach((c) => c.editor.refresh()));
  const h1 = main.querySelector("h1");
  if (h1 && !document.title) document.title = h1.textContent;
  ping();
  // Pour les tests automatisés : window.__nbjs.runAll() exécute tout et renvoie le bilan.
  window.__nbjs = {
    cells,
    async runAll() {
      const report = [];
      for (const c of cells) {
        let ok = true;
        try { await run(c); } catch { ok = false; }
        report.push({ index: c.index, ok, status: c.status.textContent, output: c.out.innerText.slice(0, 4000) });
      }
      return report;
    },
  };
  document.dispatchEvent(new Event("nbjs:ready"));
}

boot();
