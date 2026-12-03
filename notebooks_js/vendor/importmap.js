/* Généré par tools/js_vendor/build.mjs — ne pas modifier à la main.
 * Versions : @langchain/anthropic@1.6.6, @langchain/classic@1.0.62, @langchain/community@1.1.29, @langchain/core@1.5.1, @langchain/langgraph@1.7.5, @langchain/ollama@1.3.1, @langchain/openai@1.8.5, @langchain/textsplitters@1.0.2, langchain@1.6.8, zod@4.6.7
 */
(function () {
  var imports = {
    "@huggingface/transformers": "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js",
    "pdfjs-dist": "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs",
    "pdf-parse": "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs",
    "@langchain/core/prompts": "./core-prompts.js",
    "@langchain/core/output_parsers": "./core-output_parsers.js",
    "@langchain/core/runnables": "./core-runnables.js",
    "@langchain/core/messages": "./core-messages.js",
    "@langchain/core/documents": "./core-documents.js",
    "@langchain/core/tools": "./core-tools.js",
    "@langchain/core/callbacks/base": "./core-callbacks-base.js",
    "@langchain/core/callbacks/manager": "./core-callbacks-manager.js",
    "@langchain/core/caches": "./core-caches.js",
    "@langchain/core/embeddings": "./core-embeddings.js",
    "@langchain/core/vectorstores": "./core-vectorstores.js",
    "@langchain/core/retrievers": "./core-retrievers.js",
    "@langchain/core/example_selectors": "./core-example_selectors.js",
    "@langchain/core/chat_history": "./core-chat_history.js",
    "@langchain/core/language_models/chat_models": "./core-chat_models.js",
    "@langchain/core/outputs": "./core-outputs.js",
    "@langchain/core/tracers/console": "./core-tracers-console.js",
    "@langchain/community/document_loaders/web/pdf": "./community-web_pdf.js",
    "@langchain/ollama": "./ollama.js",
    "@langchain/anthropic": "./anthropic.js",
    "@langchain/openai": "./openai.js",
    "@langchain/textsplitters": "./textsplitters.js",
    "@langchain/classic/vectorstores/memory": "./classic-memory_vectorstore.js",
    "@langchain/community/embeddings/huggingface_transformers": "./community-hf_transformers.js",
    "@langchain/langgraph": "./langgraph.js",
    "langchain": "./langchain.js",
    "langchain/chat_models/universal": "./langchain-chat_models_universal.js",
    "zod": "./zod.js"
  };
  var base = document.currentScript.src;
  for (var k in imports) imports[k] = new URL(imports[k], base).href;
  var s = document.createElement("script");
  s.type = "importmap";
  s.textContent = JSON.stringify({ imports: imports });
  document.currentScript.after(s);
})();
