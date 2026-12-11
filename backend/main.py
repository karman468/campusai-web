"""CampusAI backend: PDFs -> chunks -> embeddings -> FAISS -> top-k -> grounded LLM answer."""
import os, json, pickle
from pathlib import Path
import faiss, numpy as np
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pypdf import PdfReader
from sentence_transformers import SentenceTransformer
import anthropic

load_dotenv()
DATA = Path("data"); DATA.mkdir(exist_ok=True)
INDEX_PATH, META_PATH = DATA / "index.faiss", DATA / "chunks.pkl"
CHUNK, OVERLAP, TOP_K = 800, 150, 4

app = FastAPI(title="CampusAI")
app.add_middleware(CORSMiddleware, allow_origins=[os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")],
                   allow_methods=["*"], allow_headers=["*"])
embedder = SentenceTransformer("all-MiniLM-L6-v2")
llm = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY
index = faiss.read_index(str(INDEX_PATH)) if INDEX_PATH.exists() else faiss.IndexFlatIP(384)
chunks = pickle.loads(META_PATH.read_bytes()) if META_PATH.exists() else []

def split(text: str):
    step = CHUNK - OVERLAP
    return [text[i:i + CHUNK] for i in range(0, max(len(text), 1), step) if text[i:i + CHUNK].strip()]

def embed(texts):
    return np.asarray(embedder.encode(texts, normalize_embeddings=True), dtype="float32")

def save():
    faiss.write_index(index, str(INDEX_PATH)); META_PATH.write_bytes(pickle.dumps(chunks))

@app.post("/upload")
async def upload(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Upload a PDF file.")
    path = DATA / file.filename; path.write_bytes(await file.read())
    new, n = [], 0
    for p, page in enumerate(PdfReader(path).pages, start=1):
        for c in split(page.extract_text() or ""):
            n += 1
            new.append({"source": file.filename, "page": p, "chunk": n, "text": c})
    if not new:
        raise HTTPException(422, "No readable text found in this PDF.")
    index.add(embed([c["text"] for c in new])); chunks.extend(new); save()
    return {"file": file.filename, "chunks": len(new), "total_chunks": len(chunks)}

class Query(BaseModel):
    question: str

@app.post("/chat")
def chat(q: Query):
    if not chunks:
        return {"answer": "The knowledge base is empty. Upload a university PDF first.", "sources": []}
    _, ids = index.search(embed([q.question]), min(TOP_K, len(chunks)))
    hits = [chunks[i] for i in ids[0] if i >= 0]
    context = "\n\n".join(f"[{i+1}] ({h['source']}, p.{h['page']})\n{h['text']}" for i, h in enumerate(hits))
    msg = llm.messages.create(
        model=os.getenv("LLM_MODEL", "claude-sonnet-5-5"), max_tokens=700,
        system="You are CampusAI. Answer ONLY from the numbered context. Cite like [1]. "
               "If the context lacks the answer, say you could not find it in the documents.",
        messages=[{"role": "user", "content": f"Context:\n{context}\n\nQuestion: {q.question}"}])
    return {"answer": msg.content[0].text,
            "sources": [{"file": h["source"], "page": h["page"], "chunk": h.get("chunk", 0), "snippet": h["text"][:260]} for h in hits]}

@app.get("/health")
def health(): return {"ok": True, "chunks": len(chunks)}
