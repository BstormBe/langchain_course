"""
BONUS — RAG sur un vrai rapport PDF long (Stanford HAI « AI Index Report 2024 »).

Version modernisée de PyAssist.py (Drive › 6_Intégrez… › Workspace › Exemples › Exemple_1) :
- URL Ollama lue dans OLLAMA_HOST (plus d'IP Docker en dur)
- modèle gemma3:4b + embeddings HuggingFace (pas de modèle nomic-embed-text à télécharger en plus)
- index Chroma persistant, recréé seulement s'il n'existe pas

Pré-requis : copier le PDF (Drive › … › Exemple_1 › document › hai_ai-index-report-2024-smaller2.pdf, ~24 Mo)
dans data/rapport/ puis :
    python examples/bonus_rag_rapport_pdf.py
    python examples/bonus_rag_rapport_pdf.py "What is the estimated training cost of GPT-4?"

Intérêt pédagogique (M5 / M10) : un document de 500 pages, des chiffres précis à retrouver,
des tableaux mal extraits par pypdf → montre les limites du chunking naïf et l'intérêt
d'afficher les sources récupérées.
"""
import os
import sys
import time
from pathlib import Path

from langchain_chroma import Chroma
from langchain_community.document_loaders import PyPDFLoader
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnablePassthrough
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_ollama import ChatOllama
from langchain_text_splitters import RecursiveCharacterTextSplitter

OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "http://localhost:11434")
ROOT = Path(__file__).resolve().parents[1]
PDF_PATH = ROOT / "data/rapport/hai_ai-index-report-2024-smaller2.pdf"
DB_PATH = ROOT / "data/chroma_db_rapport"


def format_docs(docs):
    return "\n\n".join(d.page_content for d in docs)


def construire_index(embeddings):
    if DB_PATH.exists():
        print("Index existant trouvé, chargement…")
        return Chroma(persist_directory=str(DB_PATH), embedding_function=embeddings)
    if not PDF_PATH.exists():
        sys.exit(f"PDF introuvable : {PDF_PATH} (voir l'en-tête du script)")
    t0 = time.perf_counter()
    docs = PyPDFLoader(str(PDF_PATH)).load()
    splits = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200).split_documents(docs)
    print(f"{len(docs)} pages → {len(splits)} chunks, calcul des embeddings…")
    vs = Chroma.from_documents(splits, embedding=embeddings, persist_directory=str(DB_PATH))
    print(f"Index créé en {time.perf_counter() - t0:.0f}s")
    return vs


def main(question: str) -> None:
    llm = ChatOllama(model="gemma3:4b", base_url=OLLAMA_HOST, temperature=0)
    embeddings = HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2",
        model_kwargs={"device": "cpu"},
        encode_kwargs={"normalize_embeddings": True},
    )
    retriever = construire_index(embeddings).as_retriever(search_kwargs={"k": 7})

    prompt = ChatPromptTemplate.from_template(
        "Tu es un extracteur de données strict. Utilise UNIQUEMENT le contexte.\n"
        'Si l\'information n\'y est pas, réponds exactement : "DONNÉE INTROUVABLE DANS LE DOCUMENT".\n\n'
        "CONTEXTE :\n{context}\n\nQUESTION : {question}\nRÉPONSE :"
    )
    chain = {"context": retriever | format_docs, "question": RunnablePassthrough()} | prompt | llm | StrOutputParser()

    t0 = time.perf_counter()
    print(f"\nQuestion : {question}\nRéponse  : {chain.invoke(question)}  ({time.perf_counter() - t0:.0f}s)")

    print("\n--- Sources récupérées ---")
    for i, d in enumerate(retriever.invoke(question), 1):
        print(f"[{i}] page {d.metadata.get('page', '?')} : {d.page_content[:150]!r}…")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "What are the top takeaways of the report?")
