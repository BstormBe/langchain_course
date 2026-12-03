"""
Démo LIVE — Agent avec tools : crée des tickets via langage naturel.

L'agent dispose de :
- creer_ticket : crée un ticket dans le système (simulé)
- chercher_kb  : cherche dans la base de connaissances support
- heure        : retourne l'heure actuelle

Usage :
    python demo_agent_tools.py
    python demo_agent_tools.py "Mon imprimante est en panne, crée un ticket"
"""
import os
import sys
from datetime import datetime

from langchain_ollama import ChatOllama
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
from langchain_core.tools import tool
from langchain.agents import create_agent

OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "http://localhost:11434")
# gemma3 ne supporte pas le tool calling -> modèle dédié aux agents
TOOL_MODEL = os.environ.get("OLLAMA_TOOL_MODEL", "llama3.2:3b")
PERSIST_DIR = "/workspace/data/chroma_db_demo"


# ============================================================
# Tools
# ============================================================
@tool
def creer_ticket(titre: str, categorie: str, priorite: str) -> str:
    """Crée un ticket dans le système de ticketing (simulé).
    Paramètres :
    - titre : résumé court du problème
    - categorie : 'materiel', 'logiciel', 'reseau', 'compte'
    - priorite : 'P1' (critique), 'P2' (haute), 'P3' (moyenne), 'P4' (basse)
    Retourne l'ID du ticket créé."""
    ticket_id = f"TICK-{datetime.now().strftime('%Y%m%d%H%M%S')}"
    print(f"\n  [TICKETING] {ticket_id} | {priorite} | {categorie} | {titre}\n")
    return f"Ticket {ticket_id} créé avec priorité {priorite}, catégorie {categorie}."


@tool
def chercher_kb(question: str) -> str:
    """Cherche dans la base de connaissances support et retourne les passages
    les plus pertinents. À utiliser pour répondre à des questions techniques."""
    embeddings = HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2",
        model_kwargs={"device": "cpu"},
        encode_kwargs={"normalize_embeddings": True},
    )
    from demo_rag_quickstart import build_index   # construit l'index s'il est vide
    vs = build_index()
    docs = vs.similarity_search(question, k=2)
    if not docs:
        return "Aucune information pertinente trouvée dans la KB."
    return "\n\n---\n\n".join(d.page_content for d in docs)


@tool
def heure() -> str:
    """Retourne la date et l'heure actuelles. Sans paramètre."""
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


TOOLS = [creer_ticket, chercher_kb, heure]


# ============================================================
# Agent
# ============================================================
SYSTEM_PROMPT = (
    "Tu es l'assistant support technique de l'entreprise. Tu peux :\n"
    "- chercher dans la base de connaissances pour répondre à des questions techniques,\n"
    "- créer un ticket de support quand l'utilisateur le demande,\n"
    "- retourner l'heure actuelle.\n\n"
    "Sois concis. Quand tu crées un ticket, propose toujours une priorité justifiée."
)


def build_agent():
    llm = ChatOllama(model=TOOL_MODEL, base_url=OLLAMA_HOST, temperature=0)
    return create_agent(model=llm, tools=TOOLS, system_prompt=SYSTEM_PROMPT)


def main(question: str) -> None:
    agent = build_agent()
    dernier = None
    # stream_mode="values" : état complet à chaque étape (équivalent verbose=True)
    for etat in agent.stream(
        {"messages": [("user", question)]},
        config={"recursion_limit": 10},
        stream_mode="values",
    ):
        dernier = etat["messages"][-1]
        if getattr(dernier, "tool_calls", None):
            for tc in dernier.tool_calls:
                print(f"  -> {tc['name']}({tc['args']})")
        elif dernier.type == "tool":
            print(f"  <- {dernier.name} : {str(dernier.content)[:200]}")
    print("\n" + "=" * 60)
    print("RÉPONSE FINALE :")
    print(dernier.content)
    print("=" * 60)


if __name__ == "__main__":
    q = sys.argv[1] if len(sys.argv) > 1 else (
        "Mon Outlook plante au démarrage avec un message de profil corrompu. "
        "Cherche d'abord dans la KB ce qu'il faut faire, puis crée un ticket P3 "
        "catégorie 'logiciel' si la solution ne fonctionne pas."
    )
    main(q)
