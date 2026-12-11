# CampusAI
## Run
Backend: `cd backend && python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt && cp .env.example .env` (add your key), then `uvicorn main:app --reload`
Frontend: `cd frontend && cp .env.example .env && npm install && npm run dev` (http://localhost:5173)
Upload PDFs via the demo drop zone (POST /upload), then ask questions (POST /chat). If the backend is off, the demo uses a mock answer.
## Customize
- Colors: `:root` vars + gradient in `src/index.css` (search `#FF0033`/`#B00020` in components)
- Text: `STEPS`, `PROBLEM`, `features` in `App.jsx`; university name in the hero paragraph
- 3D scene: `src/Orb.jsx` (particle count `n`, orb detail, colors, rotation speeds)
