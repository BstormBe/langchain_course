# 🚀 Bienvenue dans la Formation LangChain !

> **Formation : Intégrez un LLM dans votre application avec LangChain** — Digitalcity.Brussels
> 2 jours · 9h–17h · **Avant le jour 1 : suivre `SETUP_ENVIRONNEMENT.md`**

Bonjour et bienvenue ! Ce dossier contient tout ce dont tu as besoin pour suivre la formation. Pas de clé API obligatoire : tout tourne en local sur ta machine (les fournisseurs cloud sont montrés en option).

---

## Ce que tu trouveras ici

```
StudentWorkSpace/
│
├── notebooks/               # Notebooks du cours — tes espaces de travail
│   ├── jour1/
│   │   ├── 01_lcel_intro.ipynb         # Module 1 : LangChain & LCEL
│   │   ├── 01_5_lcel.ipynb             # Module 1.5 : LCEL — aller plus loin
│   │   ├── 02_ollama_prompts_parsers.ipynb
│   │   ├── 02b_fournisseurs_llm.ipynb     # Ollama / Anthropic / OpenAI
│   │   ├── 03_embeddings_chromadb.ipynb
│   │   ├── 04_rag_local.ipynb
│   │   └── 05_ingestion_pdf_md.ipynb
│   └── jour2/
│       ├── 06_few_shot_cot.ipynb
│       ├── 07_agents_tools.ipynb
│       ├── 08_pydantic_tickets.ipynb
│       ├── 09_streamlit_ui.ipynb
│       ├── 10_debogage_limites.ipynb
│       └── 11_couts_deploiement.ipynb     # coûts & déploiement
│
├── exercices/
│   └── enonces/             # Les 10 exercices pratiques à compléter
│       ├── ex01_premier_lcel.ipynb
│       ├── ex02_json_parser.ipynb
│       ├── ex03_recherche_semantique.ipynb
│       ├── ex04_premier_rag.ipynb
│       ├── ex05_ingestion_robuste.ipynb
│       ├── ex06_few_shot_intention.ipynb
│       ├── ex07_agent_sla.ipynb
│       ├── ex08_pydantic_rapport.ipynb
│       ├── ex09_streamlit_etendu.ipynb
│       └── ex10_eval_rag.ipynb
│
├── examples/                # Scripts de démonstration à explorer librement
│   ├── demo_lcel_simple.py
│   ├── demo_rag_quickstart.py
│   ├── demo_agent_tools.py
│   ├── demo_streamlit_app.py
│   ├── agent_tools.ipynb
│   ├── LangChain_Memory_Types.ipynb
│   └── ...
│
├── data/
│   └── support_kb/          # Base de connaissances du projet fil rouge
│       ├── kb_compte.md
│       ├── kb_logiciel.md
│       ├── kb_materiel.md
│       └── kb_reseau.md
│
└── infrastructure/          # Tout pour lancer l'environnement
    ├── Dockerfile
    ├── docker-compose.yml
    └── requirements.txt
```

---

## ⚡ Démarrer l'environnement

### Prérequis

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installé et démarré
- [VS Code](https://code.visualstudio.com/) avec l'extension **Dev Containers**

### Option A — VS Code Dev Container (recommandé)

1. Ouvre ce dossier dans VS Code : `File > Open Folder…`
2. VS Code propose **"Reopen in Container"** — clique dessus
3. Premier lancement : 10 à 20 minutes (image Python + ~5,3 Go de modèles)
4. Ouvre JupyterLab sur `http://localhost:8888`

### Option B — Docker Compose

```bash
# Depuis ce dossier :
cd infrastructure/
docker compose up -d

# Puis ouvre http://localhost:8888 dans ton navigateur
```

### Vérification : Ollama + modèle IA

```bash
# Dans un terminal (à l'intérieur du container ou en local) :
docker exec formation-ollama ollama list
# Tu dois voir : gemma3:4b (chat, RAG) et llama3.2:3b (agents)

# Si absent :
docker exec formation-ollama ollama pull gemma3:4b
docker exec formation-ollama ollama pull llama3.2:3b
```

---

## 📓 Comment utiliser les notebooks de cours

Dans ce kit de fin de formation, les notebooks de `notebooks/` contiennent la **théorie et le code complet**, tel qu'exécuté en séance. Relance-les cellule par cellule (les sorties ont été effacées : elles varient d'une exécution à l'autre).

Les corrections des exercices sont dans `exercices/corrections/`, avec un corrigé commenté (`CORRIGES_COMMENTES.md`).

> 💡 **Tip :** Ne saute pas les cellules d'observation (`# Ce que tu dois observer`). Elles t'aident à comprendre ce qui se passe sous le capot.

---

## 🏋️ Exercices pratiques

Les exercices dans `exercices/enonces/` sont **indépendants** des notebooks de cours. Chaque exercice :

- Correspond à un module de la formation
- Contient le contexte, l'objectif et des hints si tu bloques
- Se complète en 15-30 minutes

**Ordre recommandé :** ex01 → ex02 → ... → ex10 (chaque exercice s'appuie sur le précédent)

---

## 🔍 Exemples à explorer

Le dossier `examples/` contient des scripts et notebooks complets que tu peux **lancer et modifier** librement :

- `demo_lcel_simple.py` — une chaîne LCEL en 10 lignes
- `demo_rag_quickstart.py` — un RAG minimal fonctionnel
- `demo_agent_tools.py` — un agent avec outils custom
- `demo_streamlit_app.py` — l'interface complète du projet fil rouge

---

## 🆘 En cas de problème

| Problème | Solution |
|---|---|
| `ConnectionError` sur Ollama | `docker compose ps` → vérifier que le service `ollama` est `Up` |
| Premier appel très lent (15s+) | Normal ! Ollama charge le modèle en mémoire. Les suivants seront rapides. |
| `ModuleNotFoundError` / `ImportError` | Recréer le container : `docker compose up -d --force-recreate langchain-app` (ne jamais faire `pip install` de versions figées dans un notebook) |
| `does not support tools` | Le modèle `gemma3` ne gère pas les outils : utiliser `llama3.2:3b` pour les agents |
| Kernel mort dans Jupyter | Kernel > Restart Kernel and Run All Cells |

---

*Bonne formation ! Le projet fil rouge que tu construiras brique par brique s'appelle **l'Assistant Support Technique Local** — un vrai RAG conversationnel avec agents, en local.*
