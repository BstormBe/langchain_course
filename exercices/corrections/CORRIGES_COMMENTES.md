# Corrigés commentés des exercices (ex01 à ex10)

Les corrections complètes sont dans `exercices/corrections/` (Python) et `notebooks_js/corrections/` (JavaScript). Cette page résume, pour chaque exercice, ce qui était attendu, les points qui comptent dans le code, les erreurs qu'on rencontre le plus souvent et ce qu'il faut en retenir.

Les sorties d'un LLM changent d'une exécution à l'autre, même à `temperature=0`. Comparez la **structure** de votre code et le **comportement** obtenu, pas le texte exact des réponses. Les sorties citées ci-dessous viennent de notre propre test des corrections (Ollama, `gemma3:4b` et `llama3.2:3b`, sur CPU).

**Avant de relancer les corrections**
- Démarrer la stack : `docker compose up -d` dans `infrastructure/`, puis vérifier que `gemma3:4b` et `llama3.2:3b` sont présents (`docker exec formation-ollama ollama list`). L'ex07 a besoin de `llama3.2:3b`.
- Exécuter une fois le notebook `notebooks/jour1/05_ingestion_pdf_md.ipynb` : il construit l'index `data/chroma_db_v2` que rechargent ex04 et ex10. Sans lui, ces deux exercices répondent « je n'ai pas l'information ».

---

## ex01 — Première chaîne LCEL (M1)

**Attendu** : `chain = prompt | llm | parser` avec un `ChatPromptTemplate` (rôle de rédacteur de tickets, 2 phrases au plus, variable `{description}`), `ChatOllama(model="gemma3:4b")` et `StrOutputParser`. Trois reformulations courtes.

**Points clés**
1. Le pipe `|` compose la chaîne : pas de trois appels successifs (`llm.invoke(prompt.format(...))`).
2. La variable du prompt s'appelle `description` et le dict passé à `invoke` a la même clé.
3. L'URL d'Ollama vient de `os.environ["OLLAMA_HOST"]`, pas d'un `localhost` écrit en dur.
4. Bonus : `chain.stream(...)` avec `print(chunk, end="", flush=True)`.

**Erreurs fréquentes**

| Symptôme | Cause | Solution |
|---|---|---|
| `KeyError` ou « missing variables » | Clé du dict différente de la variable du prompt | Comparer `prompt.input_variables` et le dict |
| `Connection refused` | `localhost:11434` en dur dans le conteneur | Utiliser `OLLAMA_HOST` : dans le réseau Docker, Ollama est un autre conteneur |
| Réponse de 5 lignes | Contrainte de longueur absente ou placée dans le message `human` | La mettre dans le message `system` |
| Le résultat est un `AIMessage` | Parser oublié | Ajouter `StrOutputParser()` |

**À retenir** : `|` est l'opérateur `__or__` redéfini par les Runnables. `batch` exécute plusieurs entrées en parallèle. `stream` ne change rien à la chaîne, mais tout à l'expérience utilisateur.

**Exemple de sortie** : « Le réseau Wi-Fi est inaccessible dans la salle de réunion 4 pour 5 utilisateurs. Redémarrage de l'équipement effectué sans succès. » Le modèle écrit parfois « le client » alors qu'il s'agit d'un collègue : un prompt système plus précis règle ce genre d'écart.

---

## ex02 — Extracteur JSON (M2)

**Attendu** : `JsonOutputParser`, avec `format_instructions` injecté par `.partial(...)`. Le résultat est un `dict` avec les clés `nom_demandeur`, `service`, `mots_cles` et `sentiment`.

**Points clés**
1. `type(result)` est `dict`, pas `str`.
2. `{format_instructions}` est présent dans le prompt **et** rempli (`.partial` ou à l'`invoke`).
3. Les 4 valeurs possibles de `sentiment` sont listées dans le prompt.
4. Bonus : sur un email sans nom, `nom_demandeur` vaut `None`.

**Erreurs fréquentes**

| Symptôme | Cause | Solution |
|---|---|---|
| « missing variables {'format_instructions'} » | Variable déclarée mais jamais remplie | `.partial(format_instructions=parser.get_format_instructions())` |
| `OutputParserException: Invalid json output` | Texte autour du JSON, ou JSON tronqué | Insister sur « réponds STRICTEMENT en JSON » ; en production, `try/except` ou `with_structured_output` (M8) |
| `KeyError` sur une clé | Le modèle a renommé une clé (`nom` au lieu de `nom_demandeur`) | `JsonOutputParser` ne valide **pas** le schéma : c'est le rôle de Pydantic (M8) |
| Un exemple JSON dans le prompt casse le template | `{` et `}` lus comme des variables | Les doubler : `{{` et `}}` |

**À retenir** : le parser garantit un JSON valide, pas la présence des 4 clés. Pour un schéma garanti : `PydanticOutputParser` ou `with_structured_output` (M8).

**Exemple de sortie** : `{"nom_demandeur": "Marie Dupont", "service": "Comptabilité", "mots_cles": ["Excel", "plante", "Bilan_Q1_2026.xlsx", "reporting trimestriel"], "sentiment": "urgent"}`. Au bonus, `nom_demandeur` vaut bien `null`, mais `service` vaut « Outlook » : le modèle remplit le champ plutôt que de mettre `null`. Remède : définir le champ dans le prompt (« le service de l'entreprise du demandeur, null s'il n'est pas mentionné »).

---

## ex03 — Recherche naïve contre recherche sémantique (M3)

**Attendu** : une fonction de recherche naïve (mots ou sous-chaîne), une collection Chroma, `similarity_search_with_score`, et la comparaison des deux méthodes sur les 3 requêtes.

**Points clés**
1. La même instance d'embeddings sert à l'indexation et à la requête.
2. `similarity_search_with_score` renvoie une **distance** (plus petit = plus proche) ; `similarity_search_with_relevance_scores` renvoie une pertinence entre 0 et 1 (plus grand = mieux).
3. Bonus : le rappel est calculé sur le top 3.

**Erreurs fréquentes**

| Symptôme | Cause | Solution |
|---|---|---|
| Le nombre de documents double à chaque relance | `Chroma.from_documents` ajoute à une collection existante | Collection neuve, IDs fixes, ou `delete_collection()` |
| Résultats triés à l'envers | Distance confondue avec une similarité | Voir le point 2 |
| La recherche naïve trouve n'importe quoi | Les mots vides (« mon », « le », « du ») comptent comme des correspondances | C'est précisément la limite que l'exercice montre |

**À retenir** : le modèle `all-MiniLM-L6-v2` est entraîné sur de l'anglais ; sur du français, il est approximatif. Un modèle multilingue (`paraphrase-multilingual-MiniLM-L12-v2`) ferait mieux. La recherche sémantique gagne sur les paraphrases, la recherche par mots sur les identifiants exacts (codes d'erreur, références) ; en production, on combine les deux (recherche hybride).

**Exemple de sortie** : rappel sur le top 3 : sémantique 3/3, naïve 1/3. Mais les bons documents n'arrivent pas toujours en 1re position (2e pour l'écran, 3e pour le mot de passe). Distances observées entre 0,77 et 1,42.

---

## ex04 — Premier RAG (M4)

**Attendu** : recharger `data/chroma_db_v2` (collection `support_kb_full`), retriever à `k=3`, prompt qui impose de répondre **uniquement** à partir du contexte, sources affichées, refus sur la question piège.

**Points clés**
1. Même modèle d'embedding qu'à l'indexation (`all-MiniLM-L6-v2`, `normalize_embeddings=True`) et même `collection_name`.
2. Les documents sont **formatés** en texte (`format_docs`) avant d'être injectés. Injecter la liste brute de `Document` fonctionne mais pollue le prompt.
3. Les sources (`metadata["source"]`) sont affichées pour chaque question.
4. Le prompt système contient une consigne de refus explicite.
5. Bonus : le chronométrage montre que le LLM prend l'essentiel du temps.

**Erreurs fréquentes**

| Symptôme | Cause | Solution |
|---|---|---|
| « Index chargé : 0 chunks » | Mauvais `collection_name` ou `persist_directory`, ou module 5 pas exécuté | Vérifier les deux ; exécuter le notebook 05 |
| Réponses hors sujet | Embedding différent de celui de l'indexation | Même modèle des deux côtés |
| Le LLM invente le numéro du PDG | Consigne de refus absente ou trop faible | Imposer la phrase de refus mot pour mot |
| `TypeError` dans la chaîne | `{"context": retriever, ...}` invoqué avec un dict au lieu de la question | Passer la question en chaîne, ou utiliser `itemgetter("question")` |

**À retenir** : les sources permettent de vérifier d'où vient la réponse. Le temps passe dans le LLM (17 à 32 s par question sur CPU), pas dans le retriever (une fraction de seconde).

**Exemple de sortie** : index de 21 chunks ; la question piège déclenche bien « Je n'ai pas cette information dans la documentation interne. » Deux réponses imparfaites sont instructives :
- **MFA** : le modèle répond sur la **réinscription** d'un appareil, pas sur l'activation, et un des 3 chunks vient de `kb_reseau.md`. Le retriever (un chunk hors sujet) et le LLM (réponse partielle) ont tous deux leur part.
- **VPN** : la réponse s'arrête à la 1re vérification alors que le chunk contient la suite. Le petit modèle résume trop ; demander « toutes les étapes, dans l'ordre » aide.

---

## ex05 — Ingestion robuste et IDs stables (M5)

**Attendu** : une fonction `ingest(data_dir, persist_dir)` qui charge MD et PDF, découpe (800 / 100), calcule un ID MD5 par chunk, n'insère que les nouveaux chunks et retrouve le même total à la 2e exécution.

**Points clés**
1. L'ID est calculé sur le **contenu** (`hashlib.md5(chunk.page_content.encode()).hexdigest()`), pas avec un compteur ou `uuid4`.
2. Les IDs sont **passés** à Chroma (`ids=...`).
3. La 2e exécution donne le même total : c'est le critère de réussite.
4. Bonus : le compromis `chunk_size` (petit = précis mais sans contexte ; gros = contexte riche mais dilué et coûteux en tokens).

**Erreurs fréquentes**

| Symptôme | Cause | Solution |
|---|---|---|
| Le total double | Pas d'`ids`, ou `uuid4()` | ID déterministe calculé sur le contenu |
| Erreur ou avertissement d'ID en double | Deux chunks identiques dans le même lot, ou réinsertion d'IDs existants | Dédoublonner les IDs ; filtrer ceux qui existent déjà, comme dans la correction |
| « 0 PDF » | Normal : `data/support_kb` ne contient que 4 fichiers `.md` | Pour tester le PDF, déposer un PDF de votre choix dans le dossier |
| Avertissement « langchain-community is being sunset » | Les loaders viennent encore de `langchain_community` | Sans effet sur l'exercice |

**Attention** : `add_documents(ids=...)` ne fait **pas** d'upsert, d'où le filtrage des IDs déjà présents. Un vrai upsert passe par `vectorstore._collection.upsert(...)`. La correction vide l'index au départ pour que la 1re exécution insère vraiment les chunks.

**Pour aller plus loin** : si vous corrigez une faute dans `kb_reseau.md`, les chunks modifiés changent de hash et sont insérés… mais les **anciens** restent dans l'index. Il faut aussi supprimer les IDs qui ont disparu.

**Exemple de sortie** : 4 MD + 0 PDF, 16 chunks. 1re exécution : « 0 déjà présents / 16 à insérer » ; 2e exécution : « 16 déjà présents / 0 à insérer », total 16 = 16. Bonus : 43 chunks à 300 caractères, 9 à 1500 ; à 1500, le 2e résultat pour « VPN GlobalProtect échec » parle de création de compte : le contexte est dilué.

---

## ex06 — Détection d'intention par few-shot (M6)

**Attendu** : `FewShotChatMessagePromptTemplate` avec les 5 exemples en paires human / ai, un seul mot en sortie, au moins 4 bonnes réponses sur 5.

**Points clés**
1. Les exemples passent par `FewShotChatMessagePromptTemplate`, pas collés dans une chaîne de caractères.
2. La sortie est normalisée (`strip().lower()`, ponctuation retirée) avant la comparaison.
3. Le message système liste les 3 intentions.
4. Bonus : zero-shot et few-shot comparés sur les mêmes phrases.

**Erreurs fréquentes**

| Symptôme | Cause | Solution |
|---|---|---|
| Sortie « L'intention est : panne. » | Pas de contrainte de format, ou pas de normalisation | Consigne « un seul mot » et normalisation |
| `KeyError: 'phrase'` | Clés des exemples différentes de celles de l'`example_prompt` | Mêmes noms de variables partout |
| Score de 2/5 | Exemples peu variés ou mal étiquetés | Au moins un exemple par classe |

**À retenir** : les paires human / ai fonctionnent mieux qu'une liste dans le message système, parce que le modèle imite un dialogue. Le few-shot stabilise surtout le **format** de la sortie.

**Exemple de sortie** : few-shot 5/5, zero-shot 3/5. Si vous obtenez 5/5 en zero-shot, c'est possible : les sorties varient, et l'écart se creuse sur des tâches métier plus ambiguës.

---

## ex07 — Agent avec outil SLA (M7)

**Attendu** : 3 outils `@tool` avec des docstrings précises, `create_agent(model=llm, tools=..., system_prompt=...)` sur `llama3.2:3b`, trace des appels avec `agent.stream(..., stream_mode="values")`. La 3e question doit déclencher 2 outils.

**Points clés**
1. Le modèle est `llama3.2:3b` (`OLLAMA_TOOL_MODEL`) : `gemma3:4b` ne gère pas les outils.
2. Chaque docstring dit **quand** appeler l'outil et décrit ses paramètres ; la grille SLA y figure.
3. Les paramètres sont typés (`priorite: str`).
4. Un garde-fou `recursion_limit` est passé dans la config.
5. Bonus : `escalader_ticket(ticket_id, raison)` est appelé avec les bons arguments.

**Erreurs fréquentes**

| Symptôme | Cause | Solution |
|---|---|---|
| « gemma3:4b does not support tools » | Mauvais modèle | `llama3.2:3b` |
| `ImportError` sur `AgentExecutor` ou `create_tool_calling_agent` | API LangChain 0.x vue dans un tutoriel | `from langchain.agents import create_agent` |
| L'agent répond sans appeler d'outil | Docstring vague, ou question ambiguë | Préciser la docstring ; lire la trace |
| `GraphRecursionError` | L'agent boucle | `recursion_limit` et docstring plus explicite |
| Une réponse d'outil manque dans la trace | En `stream_mode="values"`, chaque état contient tout l'historique : n'afficher que le dernier message en perd quand 2 outils sont appelés en parallèle | Afficher tous les **nouveaux** messages de chaque état, comme dans la correction |

**À retenir (le message le plus important de la formation)** : les outils renvoient des valeurs justes, **le modèle peut les déformer**. Relisez la trace : quel outil a été appelé, qu'a-t-il renvoyé, que dit la réponse finale ? Le LLM décide, le code valide. Pour une valeur critique, affichez le résultat de l'outil tel quel au lieu de le faire reformuler.

**Exemple de sortie**
- **Question 1 (P1)** : l'outil renvoie + 1 h ; le modèle répond « dans les **2 heures** » avec une heure fausse. Faux deux fois, de façon reproductible.
- **Question 2 (réseau)** : correct, 1 ticket, TICK-1006.
- **Question 3 (P3)** : les 2 outils sont appelés et leurs réponses sont visibles dans la trace, mais la réponse finale **inverse** l'échéance et l'heure actuelle. La trace permet de le prouver.
- **Bonus** : `escalader_ticket` est appelé avec TICK-12345 et une raison pertinente. Le modèle ajoute « je vais informer l'équipe support », ce qu'aucun outil ne fait : encore une invention.

Pour comparer, posez la même question à un modèle cloud (module 02b).

---

## ex08 — Rapport d'incident validé par Pydantic (M8)

**Attendu** : un modèle `RapportIncident` avec `Literal` et `Field(ge=, le=, min_length=, max_length=)`, branché par `llm.with_structured_output(RapportIncident)`. Le résultat est une instance de `RapportIncident`.

**Points clés**
1. Toutes les contraintes de l'énoncé sont codées : titre de 100 caractères au plus, `Literal["P1", "P2"]`, au moins 1 service, au moins 1 utilisateur, 3 à 5 actions, délai entre 0,5 et 48 h.
2. Chaque champ a une `description` : c'est ce que lit le modèle.
3. Le résultat est une instance (`type(rapport).__name__ == "RapportIncident"`), pas un dict.
4. Bonus : la `ValidationError` est capturée et ses erreurs affichées champ par champ.

**Erreurs fréquentes**

| Symptôme | Cause | Solution |
|---|---|---|
| Import de `pydantic.v1` ou `langchain_core.pydantic_v1` | Ancien tutoriel | Pydantic v2 directement : `from pydantic import BaseModel, Field` |
| `min_items` refusé | Syntaxe Pydantic v1 | `min_length` et `max_length` sur les listes |
| `ValidationError` sur `actions_immediates` | Le modèle n'a produit que 2 actions | Préciser « 3 à 5 actions » dans la `description` ; c'est la validation qui fait son travail |
| Le résultat est un `dict` | Schéma JSON passé au lieu de la classe | Passer la classe Pydantic |

**Le bonus** : demander au LLM un rapport « sans utilisateur impacté » ne déclenche pas forcément d'erreur, parce que le modèle **invente** un incident plausible avec 1 utilisateur. La correction ajoute donc une démonstration certaine : `RapportIncident.model_validate(...)` sur un dict fautif, qui produit 5 erreurs (sévérité P3, aucun service, 0 utilisateur, 1 seule action, délai de 100 h).

**À retenir** : un rapport valide n'est pas un rapport vrai. Pydantic garantit la **forme**, pas les **faits** ; les faits se vérifient contre le texte source, ou par un humain.

**Exemple de sortie** : objet valide, P1, « Comptabilité », 30 utilisateurs, 2 à 4 h. Mais le responsable est « Analyste d'Incidents IT - [Votre Nom] » au lieu de l'équipe Infrastructure, et une action ajoute une notification de la direction que le texte ne mentionne pas.

---

## ex09 — Étendre l'app Streamlit (M9)

**Attendu** : une copie de `examples/demo_streamlit_app.py` avec un bouton « Effacer la conversation » dans la sidebar, les sources de chaque réponse dans un `st.expander`, et un compteur de questions.

**Points clés**
1. Le bouton vide `st.session_state.messages`, remet le compteur à 0 et appelle `st.rerun()`.
2. Les sources affichées sont **celles passées au LLM** : le retriever est appelé une seule fois et ses documents servent au contexte comme à l'affichage.
3. Les sources sont stockées dans l'historique (`messages`) pour réapparaître après un rerun.
4. Le compteur est initialisé une seule fois (`if "nb_questions" not in st.session_state`) et **affiché après l'incrément**.
5. Les objets coûteux (embeddings, vectorstore) sont sous `@st.cache_resource`.

**Erreurs fréquentes**

| Symptôme | Cause | Solution |
|---|---|---|
| Le compteur reste à 0 ou 1 | Variable Python au lieu de `st.session_state` | Streamlit réexécute tout le script à chaque interaction |
| Le compteur a une question de retard | Affiché dans la sidebar **avant** l'incrément, qui a lieu plus bas | `compteur = st.sidebar.empty()` en haut, `compteur.metric(...)` en fin de script |
| Les sources disparaissent à la question suivante | Affichées mais pas stockées dans l'historique | Les mettre dans le dict du message |
| `AttributeError` sur `st.session_state.messages` | Lecture avant initialisation | Initialiser en haut du script |
| App inaccessible depuis le navigateur | Lancée sans `--server.address=0.0.0.0` | Reprendre la commande de l'énoncé |

**À retenir** : Streamlit réexécute le script de haut en bas à chaque clic ; tout ce qui doit survivre va dans `st.session_state`. Afficher les sources, c'est donner à l'utilisateur le moyen de vérifier.

**Lancer la correction** : `streamlit run exercices/corrections/ex09_streamlit_etendu_SOLUTION.py --server.address=0.0.0.0` dans le conteneur. Après 2 questions puis « Effacer », le compteur affiche 1, 2, puis 0, et 3 sources apparaissent dans l'expander.

---

## ex10 — Évaluation automatique du RAG (M10)

**Attendu** : un jeu d'évaluation annoté (mots-clés attendus et interdits), recall, hallucination et temps par question, un tableau récapitulatif et un score global. Bonus : sauvegarde JSON horodatée.

**Points clés**
1. La boucle tourne sans intervention, sur toutes les questions.
2. La comparaison des mots-clés ignore la casse (`.lower()` des deux côtés).
3. Le recall gère une liste de mots attendus vide (pas de division par zéro).
4. Le tableau a une ligne par question et une colonne par métrique.
5. Le jeu contient au moins une question **hors base** pour mesurer le refus.

**Erreurs fréquentes**

| Symptôme | Cause | Solution |
|---|---|---|
| `ZeroDivisionError` | Liste de mots attendus vide | Recall à 1 par convention si la liste est vide |
| Recall à 0 alors que la réponse est bonne | Casse ou accents différents | Normaliser avant de comparer |
| Le refus est « détecté » partout | Mot-clé trop commun (« pas » figure dans presque toute phrase) | Imposer une phrase de refus exacte et chercher « pas cette information », « documentation interne » |
| L'évaluation prend plusieurs minutes | Normal sur CPU : 15 à 45 s par question | Limiter à 5-7 questions pour itérer vite |

**À retenir** : pour savoir si passer `chunk_size` de 800 à 300 améliore le RAG, relancez l'évaluation et comparez les deux JSON horodatés : c'est tout l'intérêt du harnais. Pour aller plus loin : questions dont la réponse tient dans un seul chunk, ou juge LLM (`ragas`, `deepeval`).

**Exemple de sortie** : recall moyen 1,00, 0 % d'hallucination, 15 à 45 s par question. Chaque exécution écrit un fichier `data/eval_<date>.json`.

---

## Défis des notebooks

Le défi de `notebooks/jour2/07b_langgraph.ipynb` (ajouter une branche `reinitialiser` qui court-circuite le RAG pour les mots de passe) est corrigé dans le notebook du kit : la cellule « DÉFI — Correction » suit l'énoncé. Tous les notebooks du kit contiennent leur code complet.
