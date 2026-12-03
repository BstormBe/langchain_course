# Notebooks LangChain.js

Version JavaScript des notebooks du cours (`../notebooks/`). Chaque notebook est une page HTML :
mêmes cellules de théorie, code traduit en **LangChain.js**, exécuté dans le navigateur contre Ollama.

## Lancer

```bash
# depuis FormateurWorkspace/ (ou StudentWorkspace/)
python -m http.server 8000
# puis ouvrir http://localhost:8000/notebooks_js/
```

- Ollama doit répondre sur `http://localhost:11434` (`docker compose up` dans `infrastructure/`).
  L'URL et les modèles se changent dans **⚙ Réglages** en haut de chaque page.
- La page doit être servie en `http://localhost…` : Ollama accepte par défaut les requêtes
  venant de `localhost` / `127.0.0.1`. Si les pages sont servies depuis une autre machine,
  ajoutez son origine à `OLLAMA_ORIGINS` dans le `docker-compose.yml`.
- Connexion Internet nécessaire au premier chargement : éditeur (CodeMirror), rendu Markdown
  et, pour les modules 3 à 5 et 9 à 11, le modèle d'embeddings `Xenova/all-MiniLM-L6-v2` (~90 Mo en version fp32, mis en cache par le navigateur).
  LangChain.js lui-même est servi en local depuis `vendor/`.

## Utilisation

| Action | Comment |
|---|---|
| Exécuter une cellule | ▶ ou **Maj+Entrée** (passe à la suivante), **Ctrl+Entrée** (reste) |
| Tout exécuter | **▶▶ Tout exécuter** (s'arrête à la première erreur) |
| Oublier les variables | **⟲ Redémarrer** (l'équivalent de *Restart kernel*) |
| Revenir au code d'origine | **↺ code d'origine** sous une cellule modifiée |

Les modifications du code sont gardées dans le navigateur (localStorage) d'une visite à l'autre.

Dans une cellule : `env.OLLAMA_HOST`, `env.OLLAMA_MODEL`… (l'équivalent de `os.environ`),
`console.log`, `stdout.write(chunk)` pour le streaming, `display(x)` pour afficher une valeur ou un élément HTML.
Les `import`, `const`, `function` de premier niveau sont partagés entre cellules, comme dans Jupyter.

## Différences avec la version Python

| Python | JavaScript (navigateur) |
|---|---|
| `prompt \| llm \| parser` | `prompt.pipe(llm).pipe(parser)` |
| `chain.invoke(...)` | `await chain.invoke(...)` (tout est asynchrone) |
| `StrOutputParser` | `StringOutputParser` |
| Pydantic | zod |
| ChromaDB (serveur) | `MemoryVectorStore` (en mémoire, perdu au rechargement) |
| `HuggingFaceEmbeddings` | `HuggingFaceTransformersEmbeddings` (même modèle, via transformers.js) |
| `DirectoryLoader` | liste explicite de fichiers + `fetch` |
| Streamlit (module 9) | interface de chat construite dans la page |

## Structure

```
notebooks_js/
├── index.html          sommaire
├── jour1/, jour2/      un .html par notebook
├── exercices/          énoncés des exercices en JS (ex01 à ex10)
├── _solutions/         corrigés JS — version formateur uniquement, jamais copiés côté participant
├── runtime/            moteur des notebooks (notebook.js, transform.js, notebook.css)
└── vendor/             LangChain.js empaqueté pour le navigateur (généré, ne pas modifier)
```

`vendor/` est produit par `../tools/js_vendor/build.mjs` (versions figées dans `package.json`).
Pour changer de version ou rendre un nouveau paquet importable : modifier `build.mjs` / `package.json`,
puis `npm install --legacy-peer-deps && node build.mjs` dans `tools/js_vendor/`.

La version étudiant (code des cellules vidé) est générée par `../tools/build_student_workspace.py`,
comme pour les notebooks Python.
