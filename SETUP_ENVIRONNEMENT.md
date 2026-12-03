# Préparer son poste — Formation « Intégrez un LLM dans votre application avec LangChain »

> À faire **avant le premier jour**. Ça prend environ 30 à 45 minutes, surtout à cause des téléchargements (environ 8 Go).
> Si quelque chose bloque, ce n'est pas grave : notez le message d'erreur, on le règle ensemble le matin du jour 1.

## 1. Ce qu'il faut installer

| Outil | Version | Lien |
|---|---|---|
| Docker Desktop (Windows / macOS) ou Docker Engine (Linux) | récente, avec **Docker Compose v2** | https://www.docker.com/products/docker-desktop/ |
| Visual Studio Code | récente | https://code.visualstudio.com/ |
| Extension VS Code **Dev Containers** | — | `ms-vscode-remote.remote-containers` |
| Git (facultatif) | — | https://git-scm.com/ |

**Matériel conseillé** : 16 Go de RAM, 15 Go d'espace disque libre. Un GPU n'est pas obligatoire : tout fonctionne sur CPU, mais plus lentement.

Sous **Windows** : dans Docker Desktop, activez WSL 2 (*Settings → General → Use the WSL 2 based engine*). Donnez au moins 8 Go de RAM à Docker.

## 2. Démarrer l'environnement

```bash
# Dans le dossier StudentWorkspace reçu
cd infrastructure
docker compose up -d --build
```

Le premier démarrage :
1. construit l'image Python 3.12 avec LangChain (environ 5 à 10 minutes) ;
2. télécharge les modèles Ollama `gemma3:4b` (chat et RAG) et `llama3.2:3b` (agents et outils), soit environ 5,3 Go ;
3. démarre JupyterLab sur **http://localhost:8888**.

Pour suivre l'avancement :
```bash
docker compose logs -f ollama-init     # téléchargement des modèles
docker compose ps                      # tous les services doivent être "running"/"healthy"
```

**Variante VS Code** : ouvrez le dossier `StudentWorkspace` dans VS Code, puis choisissez **« Reopen in Container »**.

## 3. Vérifier que tout fonctionne (2 minutes)

Dans JupyterLab, ouvrez un nouveau notebook et exécutez :

```python
import os
from langchain_ollama import ChatOllama

llm = ChatOllama(model="gemma3:4b", base_url=os.environ["OLLAMA_HOST"])
print(llm.invoke("Dis bonjour en une phrase.").content)
```

Une phrase s'affiche ? **Vous êtes prêt.** Le premier appel peut prendre 10 à 30 secondes, le temps que le modèle se charge en mémoire.

## 4. Problèmes fréquents

| Symptôme | Solution |
|---|---|
| `port is already allocated` (8888, 8501 ou 11434) | Un autre programme utilise ce port. Fermez-le, ou modifiez le port côté gauche dans `docker-compose.yml`. |
| `ollama-init` reste longtemps « running » | C'est le téléchargement des modèles. Patientez et suivez `docker compose logs -f ollama-init`. |
| `model "gemma3:4b" not found` | `docker exec -it formation-ollama ollama pull gemma3:4b` |
| Réponses très lentes (plus de 60 s) | Machine sans GPU ou avec peu de RAM. Fermez les autres applications et augmentez la RAM allouée à Docker. |
| Proxy d'entreprise | Configurez le proxy dans Docker Desktop (*Settings → Resources → Proxies*). |

## 5. (Facultatif) Clés API cloud

Le module 2b montre le même code avec Anthropic ou OpenAI. **Ce n'est pas obligatoire** : sans clé, ces cellules sont simplement ignorées.
Si vous avez une clé, créez un fichier `.env` à la racine du workspace :

```
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
```

Ne commitez jamais ce fichier : il est déjà listé dans `.gitignore`.
