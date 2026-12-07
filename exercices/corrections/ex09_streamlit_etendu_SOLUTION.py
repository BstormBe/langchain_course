"""
Solution 09 — App Streamlit étendue.

3 ajouts demandés :
1. Bouton "Effacer la conversation" dans la sidebar.
2. Sources affichées dans un st.expander pour chaque réponse.
3. Compteur de questions dans la session.

Lancement :
    streamlit run ex09_streamlit_etendu_SOLUTION.py --server.address=0.0.0.0
"""
import os

import streamlit as st
from langchain_ollama import ChatOllama
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "http://localhost:11434")
PERSIST_DIR = "/workspace/data/chroma_db_demo"


@st.cache_resource
def get_embeddings():
    return HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2",
        model_kwargs={"device": "cpu"},
        encode_kwargs={"normalize_embeddings": True},
    )


@st.cache_resource
def get_vectorstore():
    # Construit l'index (via examples/demo_rag_quickstart.py) s'il est absent ou vide
    import sys
    sys.path.insert(0, "/workspace/examples")
    from demo_rag_quickstart import build_index
    return build_index()


def get_llm(temperature: float):
    return ChatOllama(model="gemma3:4b", base_url=OLLAMA_HOST, temperature=temperature)


def answer_with_sources(question: str, k: int, temperature: float):
    """Retourne (réponse, liste de docs sources) — le retriever est appelé séparément
    pour pouvoir afficher les sources dans l'UI."""
    retriever = get_vectorstore().as_retriever(search_kwargs={"k": k})
    sources = retriever.invoke(question)
    context = "\n\n".join(
        f"[{d.metadata.get('source', '?')}] {d.page_content}" for d in sources
    )

    llm = get_llm(temperature)
    prompt = ChatPromptTemplate.from_messages([
        ("system",
         "Tu es l'assistant support. Réponds en t'appuyant sur le contexte. "
         "Si ce n'est pas dedans, dis-le.\n\nContexte :\n{context}"),
        ("human", "{question}"),
    ])
    chain = prompt | llm | StrOutputParser()
    reponse = chain.invoke({"context": context, "question": question})
    return reponse, sources


def main():
    st.set_page_config(page_title="Assistant Support — Étendu", page_icon="🛠️", layout="wide")
    st.title("🛠️ Assistant Support Technique — Local + Étendu")

    # === SIDEBAR ===
    with st.sidebar:
        st.header("Paramètres")
        k = st.slider("k (nb docs récupérés)", 1, 6, 3)
        temperature = st.slider("Température LLM", 0.0, 1.0, 0.0, 0.1)
        st.divider()

        # AJOUT 3 : compteur de questions.
        # On réserve sa place ici, mais on l'affiche en fin de script : la sidebar
        # est dessinée AVANT le traitement de la question, donc un st.metric posé
        # ici afficherait toujours une question de retard.
        compteur = st.empty()

        # AJOUT 1 : bouton effacer
        if st.button("🗑️ Effacer la conversation", use_container_width=True):
            st.session_state.messages = []
            st.session_state.nb_questions = 0
            st.rerun()

    # === INIT SESSION ===
    if "messages" not in st.session_state:
        st.session_state.messages = []
    if "nb_questions" not in st.session_state:
        st.session_state.nb_questions = 0

    # === HISTORIQUE ===
    for msg in st.session_state.messages:
        with st.chat_message(msg["role"]):
            st.markdown(msg["content"])
            # AJOUT 2 : afficher les sources si elles existent
            if "sources" in msg and msg["sources"]:
                with st.expander(f"📚 Sources utilisées ({len(msg['sources'])} docs)"):
                    for i, src in enumerate(msg["sources"]):
                        st.markdown(f"**[{i+1}] {src['source']}**")
                        st.caption(src["content"])

    # === INPUT ===
    if user_input := st.chat_input("Pose ta question support…"):
        # Incrément du compteur
        st.session_state.nb_questions += 1

        st.session_state.messages.append({"role": "user", "content": user_input})
        with st.chat_message("user"):
            st.markdown(user_input)

        with st.chat_message("assistant"):
            with st.spinner("Recherche dans la KB et génération de la réponse…"):
                reponse, docs = answer_with_sources(user_input, k=k, temperature=temperature)
            st.markdown(reponse)
            sources_serialisables = [
                {"source": d.metadata.get("source", "?"), "content": d.page_content[:200] + "…"}
                for d in docs
            ]
            with st.expander(f"📚 Sources utilisées ({len(sources_serialisables)} docs)"):
                for i, src in enumerate(sources_serialisables):
                    st.markdown(f"**[{i+1}] {src['source']}**")
                    st.caption(src["content"])

        st.session_state.messages.append({
            "role": "assistant",
            "content": reponse,
            "sources": sources_serialisables,
        })

    # Affichage du compteur APRÈS l'incrément éventuel (voir la place réservée dans la sidebar)
    compteur.metric("Questions posées", st.session_state.nb_questions)


if __name__ == "__main__":
    main()
