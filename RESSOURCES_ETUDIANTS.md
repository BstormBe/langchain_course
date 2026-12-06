# 📚 Ressources pour continuer avec LangChain

> À distribuer aux apprenants en fin de formation.
> Tous les liens sont gratuits sauf mention contraire.

---

## Documentation officielle

| Ressource | Lien | Pourquoi |
|---|---|---|
| **LangChain Docs (Python)** | [docs.langchain.com](https://docs.langchain.com) → *Python › LangChain* | La référence (la doc a quitté python.langchain.com). Toujours partir d'ici. |
| **LangChain.js** | [docs.langchain.com](https://docs.langchain.com) → *JavaScript* | Les mêmes concepts en TypeScript/JavaScript |
| **Agents (`create_agent`)** | [docs.langchain.com/oss/python/langchain/agents](https://docs.langchain.com/oss/python/langchain/agents) | L'API agents de LangChain 1.x vue en Module 7 |
| **Guide de migration v1** | [docs.langchain.com/oss/python/migrate/langchain-v1](https://docs.langchain.com/oss/python/migrate/langchain-v1) | Pour lire/porter du code LangChain 0.x |
| **LangGraph Docs** | [docs.langchain.com](https://docs.langchain.com) → *Python › LangGraph* | Workflows à états, multi-agents, humain dans la boucle |
| **LangGraph Academy** | [academy.langchain.com](https://academy.langchain.com) | Cours officiel LangGraph (gratuit, 6h) |
| **Ollama Models** | [ollama.com/library](https://ollama.com/library) | Catalogue de tous les modèles locaux disponibles |
| **ChromaDB Docs** | [docs.trychroma.com](https://docs.trychroma.com) | API complète de la base vectorielle |
| **HuggingFace MTEB Leaderboard** | [huggingface.co/spaces/mteb/leaderboard](https://huggingface.co/spaces/mteb/leaderboard) | Choisir le meilleur modèle d'embeddings pour ton usage |

---

## Apprendre — Cours & Tutoriels

### Gratuits

**LangChain Academy** — [academy.langchain.com](https://academy.langchain.com)
Cours officiels par l'équipe LangChain. Couvre Introduction to LangGraph, RAG avancé, agents en production. Comptez 6-10h par cours.

**DeepLearning.AI x LangChain** — [deeplearning.ai/short-courses](https://www.deeplearning.ai/short-courses/)
Plusieurs cours courts (1-2h) réalisés avec Harrison Chase (fondateur de LangChain). Idéal pour les concepts spécifiques : RAG, agents, prompt engineering.

**Full Stack LLM Bootcamp** — [fullstackdeeplearning.com/llm-bootcamp](https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/)
Enregistrements gratuits d'un bootcamp complet sur les LLM en production.

**Practical AI** (podcast + show notes) — [changelog.com/practicalai](https://changelog.com/practicalai)
Pour rester à jour sur l'écosystème IA sans se perdre dans le bruit.

### Chaînes YouTube recommandées

- **Sam Witteveen** — tutoriels LangChain pratiques, mis à jour régulièrement
- **1littlecoder** — notebooks Jupyter sur tous les modèles Ollama
- **Prompt Engineering** (channel) — techniques de prompting approfondies

---

## Aller plus loin — Projets à construire

Voici une progression naturelle après cette formation, du plus simple au plus avancé :

### Niveau 1 — Consolider les acquis (1-2 semaines)
- **Étendre le projet fil rouge** : ajouter une KB sur un domaine que tu connais (cuisine, sport, code...)
- **Ajouter de la mémoire** : rendre le chatbot conversationnel avec un historique persistant (SQLite + LangChain)
- **Améliorer le Streamlit** : ajouter un sélecteur de modèle Ollama, un indicateur de confiance

### Niveau 2 — RAG avancé (2-4 semaines)
- **Hybrid Search** : combiner recherche sémantique (ChromaDB) + lexicale (BM25) pour de meilleurs résultats
- **Self-RAG** : l'agent évalue la qualité de ses propres réponses et relance une recherche si nécessaire
- **Multi-document RAG** : ingérer des sources hétérogènes (PDF, HTML, API, base SQL) dans un seul index

### Niveau 3 — Agents et workflows (1-2 mois)
- **Aller plus loin avec LangGraph** : ajouter à l'assistant support un graphe d'état (`StateGraph`), une validation humaine (`interrupt`) et la mémoire persistante (checkpointer)
- **Agent multi-étapes** : un agent qui ouvre des tickets JIRA, envoie des emails, consulte une API météo
- **Human-in-the-loop** : ajouter des points de validation humaine dans un workflow LangGraph

### Niveau 4 — Production (projet personnel)
- **Déployer avec FastAPI** : exposer ton RAG comme une API REST
- **Monitoring avec LangSmith** : tracer chaque appel LLM en production
- **Évaluation automatisée** : mesurer la qualité de ton RAG avec RAGAS ou LangSmith Evaluators

---

## Communauté & Veille

| Canal | Description |
|---|---|
| **Discord LangChain** | [discord.gg/langchain](https://discord.gg/langchain) — Support officiel, showcase de projets, annonces |
| **Reddit r/LocalLLaMA** | Pour tout ce qui concerne les LLM locaux (Ollama, quantization, hardware) |
| **Hugging Face Forums** | [discuss.huggingface.co](https://discuss.huggingface.co) — Questions embeddings, modèles, datasets |
| **Newsletter "The Batch"** | [deeplearning.ai/the-batch](https://www.deeplearning.ai/the-batch/) — Résumé hebdomadaire de l'actualité IA |
| **LangChain Blog** | [blog.langchain.dev](https://blog.langchain.dev) — Nouveautés, patterns, cas d'usage |

---

## Livres recommandés

**"Hands-On Large Language Models"** — Jay Alammar & Maarten Grootendorst (O'Reilly, 2024)
Le livre le plus visuel pour comprendre les fondations des LLM. Complémentaire à cette formation.

**"Building LLM Apps"** — Valentina Alto (Packt, 2024)
Orienté pratique, beaucoup d'exemples LangChain.

**"Designing Machine Learning Systems"** — Chip Huyen (O'Reilly, 2022)
Pas spécifique LLM mais indispensable pour comprendre comment mettre un système ML en production.

---

## Checklist "Et maintenant ?"

```
[ ] Rejoindre le Discord LangChain
[ ] S'abonner à la newsletter LangChain Blog (hebdomadaire, pas de spam)
[ ] Compléter LangGraph Academy Introduction (6h, certifié)
[ ] Choisir un projet Niveau 1 et le commencer cette semaine
[ ] Mettre à jour régulièrement : pip install -U langchain langchain-core langgraph
[ ] Tester un nouveau modèle Ollama : ollama pull llama3.2:3b ou mistral:7b
```

---

*Cette liste est à jour en mai 2026. L'écosystème LangChain évolue rapidement — vérifie toujours les dates de publication des ressources avant de les suivre.*


## Ajouts de la partie 2 (06/12/2026)
- **Chunking** : `notebooks/jour2/05b_chunking_lab.ipynb` (code complet) : rejouez-le sur vos propres documents et vos propres questions. Doc : https://docs.langchain.com/oss/python/integrations/splitters
- **LangGraph** : `notebooks/jour2/07b_langgraph.ipynb`. Doc : https://docs.langchain.com/oss/python/langgraph/overview
- **Langfuse** : `notebooks/jour2/10b_langfuse_intro.ipynb` (code complet) et le kit d'exploration `langfuse-explorer` (Langfuse auto-hébergé avec 7 jours de traces de démonstration, 33 missions guidées ; Docker et 8 Go de RAM) : demandez-le au formateur. Doc : https://langfuse.com/docs
