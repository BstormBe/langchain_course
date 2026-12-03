/*
 * Transforme le code d'une cellule pour qu'il partage ses variables avec
 * les cellules suivantes, comme dans Jupyter.
 *
 *   import { A, B as C } from "x"  ->  ({ A, B: C } = await __nb.import("x"));
 *   const x = 1, { y } = o          ->  (x = 1); ({ y } = o);
 *   function f() {}                 ->  f = function f() {};   (remonté en tête)
 *   class K {}                      ->  K = class K {};
 *   dernière expression             ->  return (expr);         (affichée sous la cellule)
 *
 * Le code transformé s'exécute dans `with (__scope) { ... }` : toutes les
 * variables de premier niveau vivent dans __scope, partagé par la page.
 */

export function transformCell(code, acorn) {
  const ast = acorn.parse(code, {
    ecmaVersion: "latest",
    sourceType: "module",
    allowAwaitOutsideFunction: true,
    allowReturnOutsideFunction: true,
  });

  const declared = new Set();
  const hoisted = [];
  const edits = []; // { start, end, text }
  const src = (n) => code.slice(n.start, n.end);

  const collect = (pattern) => {
    if (!pattern) return;
    switch (pattern.type) {
      case "Identifier": declared.add(pattern.name); break;
      case "ObjectPattern":
        for (const p of pattern.properties) collect(p.type === "RestElement" ? p.argument : p.value);
        break;
      case "ArrayPattern": pattern.elements.forEach(collect); break;
      case "RestElement": collect(pattern.argument); break;
      case "AssignmentPattern": collect(pattern.left); break;
    }
  };

  const body = ast.body;
  body.forEach((node, i) => {
    const isLast = i === body.length - 1;
    switch (node.type) {
      case "ImportDeclaration": {
        const from = JSON.stringify(node.source.value);
        const named = [];
        const parts = [];
        for (const s of node.specifiers) {
          declared.add(s.local.name);
          if (s.type === "ImportSpecifier") {
            const imported = s.imported.name ?? s.imported.value;
            named.push(imported === s.local.name ? imported : `${JSON.stringify(imported)}: ${s.local.name}`);
          } else if (s.type === "ImportDefaultSpecifier") {
            parts.push(`${s.local.name} = __m.default`);
          } else {
            parts.push(`${s.local.name} = __m`);
          }
        }
        if (named.length) parts.push(`({ ${named.join(", ")} } = __m)`);
        const text = parts.length
          ? `{ const __m = await __nb.import(${from}); ${parts.join("; ")}; }`
          : `await __nb.import(${from});`;
        edits.push({ start: node.start, end: node.end, text });
        break;
      }
      case "VariableDeclaration": {
        const parts = node.declarations.map((d) => {
          collect(d.id);
          const init = d.init ? src(d.init) : "undefined";
          return `(${src(d.id)} = ${init})`;
        });
        edits.push({ start: node.start, end: node.end, text: parts.join("; ") + ";" });
        break;
      }
      case "FunctionDeclaration": {
        declared.add(node.id.name);
        hoisted.push(`${node.id.name} = ${src(node)};`);
        edits.push({ start: node.start, end: node.end, text: "" });
        break;
      }
      case "ClassDeclaration": {
        declared.add(node.id.name);
        edits.push({ start: node.start, end: node.end, text: `${node.id.name} = ${src(node)};` });
        break;
      }
      case "ExportNamedDeclaration":
      case "ExportDefaultDeclaration":
      case "ExportAllDeclaration":
        throw new SyntaxError("`export` n'a pas de sens dans une cellule de notebook : retirez-le.");
      case "ExpressionStatement": {
        const e = node.expression;
        const silent = e.type === "AssignmentExpression" || e.type === "UpdateExpression" || node.directive;
        if (isLast && !silent) {
          edits.push({ start: node.start, end: node.end, text: `return (${src(e)});` });
        }
        break;
      }
    }
  });

  let out = code;
  for (const e of edits.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
  }
  return {
    code: `with (__scope) {\n${hoisted.join("\n")}\n${out}\n}`,
    declared: [...declared],
  };
}

/** Crée l'objet de portée partagé entre les cellules d'une page. */
export function createScope() {
  const store = Object.create(null);
  const proxy = new Proxy(store, {
    // Une variable "appartient" à la portée si elle y a été déclarée,
    // ou si elle n'existe pas déjà comme global du navigateur (fetch, console...).
    has: (t, k) => typeof k === "string" && !k.startsWith("__") && (k in t || !(k in globalThis)),
    get: (t, k) => {
      if (k === Symbol.unscopables) return undefined;
      if (k in t) return t[k];
      if (typeof k === "string" && !(k in globalThis)) {
        throw new ReferenceError(`${k} is not defined (avez-vous exécuté la cellule qui le définit ?)`);
      }
      return globalThis[k];
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return {
    proxy,
    store,
    declare(names) { for (const n of names) if (!(n in store)) store[n] = undefined; },
    reset() { for (const k of Object.keys(store)) delete store[k]; },
  };
}

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

/** Compile une cellule transformée en fonction async (scope, nb) => valeur. */
export function compileCell(transformed) {
  return new AsyncFunction("__scope", "__nb", transformed);
}
