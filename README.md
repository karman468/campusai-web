# CampusAI: Ask your campus anything.

A RAG-based university chatbot. It answers student questions (syllabus, rules, fees, schedules, policies) from a knowledge base built from the university's own PDFs, and shows which document, page and chunk each answer came from.

**Live demo:** _add link after deploying_  
**Screenshot:** _drop a screenshot or GIF here: `![CampusAI demo](docs/demo.gif)`_

## How it works

```
PDFs → text chunking (with overlap) → sentence-transformer embeddings
     → FAISS vector index → top-k retrieval → LLM answers from retrieved text only
     → answer + source citations (file, page, chunk)
```

If the answer isn't in the documents, the model is instructed to say so instead of guessing.

## Tech stack

- **Backend:** FastAPI, pypdf, sentence-transformers (all-MiniLM-L6-v2), FAISS, Anthropic API
- **Frontend:** React, Vite, Tailwind CSS, GSAP + ScrollTrigger, Three.js, Lenis

## Features

- Grounded answers with clickable source chips (PDF, page, chunk)
- PDF drag-and-drop upload; the index grows without retraining
- FAISS index saved to and loaded from disk
- Chat falls back to a demo answer if the backend is offline
- Awwwards-style UI: 3D neural orb, scroll-pinned pipeline, horizontal showcase, custom cursor
- Responsive, keyboard accessible, respects `prefers-reduced-motion`

## Run locally

**Backend**
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # add your ANTHROPIC_API_KEY
uvicorn main:app --reload
```

**Frontend**
```bash
cd frontend
cp .env.example .env
npm install
npm run dev                     # http://localhost:5173
```

Upload a PDF in the demo section, then ask a question about it.

## API

| Endpoint | Description |
|----------|-------------|
| `POST /upload` | Upload a PDF; it is chunked, embedded and added to the index |
| `POST /chat` | `{ "question": "..." }` returns `{ answer, sources[] }` |
| `GET /health` | Status and number of indexed chunks |

## Customize

- Colors: CSS variables in `frontend/src/index.css`
- Copy and sections: `frontend/src/App.jsx`
- 3D scene: `frontend/src/Orb.jsx`
- Chunk size, overlap and top-k: constants at the top of `backend/main.py`

## Author

Karmanjot Singh · B.E. CSE (AI), Chitkara University
