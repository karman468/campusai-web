// Live demo: POST /chat with mock fallback, streamed text, source chips, PDF drop zone.
import { useRef, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
const SUGGEST = ["What is the attendance policy?", "Explain the exam rules", "How are fees structured?"];
const MOCK = {
  answer: "Students need at least 75% attendance to sit end-semester exams. Shortfalls need a condonation request to the Dean [1]. (Demo answer: backend offline.)",
  sources: [{ file: "Student_Handbook.pdf", page: 14, chunk: 38, snippet: "A minimum of 75% attendance in each course is required to appear in the end-semester examination..." }],
};

export default function Chat() {
  const [msgs, setMsgs] = useState([{ role: "bot", text: "Ask me about syllabus, rules, fees or schedules.", sources: [] }]);
  const [busy, setBusy] = useState(false), [input, setInput] = useState("");
  const [up, setUp] = useState({ state: "idle", pct: 0, name: "" }), [open, setOpen] = useState(null);
  const end = useRef(null);
  const scrollEnd = () => end.current?.scrollIntoView({ block: "nearest" });

  async function ask(q) {
    if (!q.trim() || busy) return;
    setInput(""); setBusy(true);
    setMsgs((m) => [...m, { role: "user", text: q }]); setTimeout(scrollEnd, 50);
    let data;
    try {
      const res = await fetch(`${API}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q }) });
      if (!res.ok) throw new Error(); data = await res.json();
    } catch { await new Promise((r) => setTimeout(r, 900)); data = MOCK; }
    setMsgs((m) => [...m, { role: "bot", text: "", sources: data.sources }]);
    for (let i = 1; i <= data.answer.length; i += 3) {   // streaming effect
      await new Promise((r) => setTimeout(r, 16));
      setMsgs((m) => { const c = [...m]; c[c.length - 1] = { ...c[c.length - 1], text: data.answer.slice(0, i) }; return c; }); scrollEnd();
    }
    setMsgs((m) => { const c = [...m]; c[c.length - 1].text = data.answer; return [...c]; }); setBusy(false);
  }

  function upload(file) {
    if (!file || !file.name.toLowerCase().endsWith(".pdf")) return setUp({ state: "error", pct: 0, name: "Only PDF files" });
    setUp({ state: "up", pct: 0, name: file.name });
    const fd = new FormData(); fd.append("file", file);
    const x = new XMLHttpRequest(); x.open("POST", `${API}/upload`);
    x.upload.onprogress = (e) => setUp((u) => ({ ...u, pct: Math.round((e.loaded / e.total) * 90) }));
    x.onload = () => setUp({ state: x.status < 300 ? "done" : "error", pct: 100, name: file.name });
    x.onerror = () => { let p = 0; const t = setInterval(() => { p += 10; setUp({ state: p >= 100 ? "done" : "up", pct: p, name: file.name + " (demo)" }); if (p >= 100) clearInterval(t); }, 120); };
    x.send(fd);
  }

  return (
    <div className="gborder glass rounded-3xl p-4 md:p-8 shadow-[0_0_120px_rgba(255,0,51,.18)] grid lg:grid-cols-[1fr_320px] gap-6">
      <div className="flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto pr-2 space-y-4" aria-live="polite">
          {msgs.map((m, i) => (
            <div key={i} className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed animate-[pop_.35s_ease] ${m.role === "user" ? "ml-auto text-white bg-[linear-gradient(135deg,#FF0033,#B00020)]" : "bg-white/5 border border-white/10 text-[#e5e5e5]"}`}>
              {m.text}
              {m.sources?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">
                {m.sources.map((s, j) => (
                  <button key={j} onClick={() => setOpen(open === `${i}-${j}` ? null : `${i}-${j}`)} aria-expanded={open === `${i}-${j}`}
                    className="text-xs border border-[#FF0033]/60 rounded-full px-3 py-1 hover:bg-[#FF0033]/20 transition">{s.file} · p.{s.page} · chunk {s.chunk}</button>))}
              </div>}
              {m.sources?.map((s, j) => open === `${i}-${j}` && <p key={j} className="mt-2 text-xs text-[#A1A1A1] border-l-2 border-[#FF0033] pl-3">{s.snippet}</p>)}
            </div>))}
          {busy && msgs[msgs.length - 1].role === "user" && <div className="flex gap-1 px-4 py-3" aria-label="Thinking">
            {[0, 1, 2].map((d) => <span key={d} className="w-2 h-2 rounded-full bg-[#FF0033] animate-bounce" style={{ animationDelay: `${d * 0.15}s` }} />)}</div>}
          <div ref={end} />
        </div>
        <div className="flex flex-wrap gap-2 my-3">{SUGGEST.map((s) => <button key={s} onClick={() => ask(s)} data-cursor="ASK" className="text-xs text-[#A1A1A1] border border-white/15 rounded-full px-3 py-1 hover:text-white hover:border-[#FF0033] transition">{s}</button>)}</div>
        <div className="flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ask(input)} aria-label="Your question"
            placeholder="Ask your campus anything…" className="flex-1 bg-black/60 border border-white/15 rounded-full px-5 py-3 text-sm focus:border-[#FF0033] outline-none" />
          <button onClick={() => ask(input)} disabled={busy} data-cursor="ASK" className="glow rounded-full px-6 bg-[linear-gradient(135deg,#FF0033,#B00020)] disabled:opacity-50 transition">Send</button>
        </div>
      </div>
      <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}
        className="border border-dashed border-white/25 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-[#FF0033] transition">
        <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => upload(e.target.files[0])} />
        <span className="display text-xl">Drop a PDF</span>
        <span className="text-xs text-[#A1A1A1] mt-2">or click to browse. It joins the knowledge base.</span>
        {up.state !== "idle" && <div className="w-full mt-6">
          <div className="h-1.5 bg-white/10 rounded"><div className="h-full rounded bg-[linear-gradient(90deg,#FF0033,#B00020)] transition-all" style={{ width: `${up.pct}%` }} /></div>
          <p className="text-xs mt-2 text-[#A1A1A1] break-all">{up.state === "done" ? `Indexed: ${up.name}` : up.state === "error" ? `Failed: ${up.name}` : `Embedding ${up.name}… ${up.pct}%`}</p></div>}
      </label>
      <style>{`@keyframes pop{from{opacity:0;transform:translateY(12px) scale(.97)}}`}</style>
    </div>
  );
}
