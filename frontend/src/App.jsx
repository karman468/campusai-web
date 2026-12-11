import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import Orb from "./Orb.jsx";
import Chat from "./Chat.jsx";
gsap.registerPlugin(ScrollTrigger);

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STEPS = ["Upload PDFs", "Chunk text", "Embed (MiniLM)", "FAISS search", "LLM reads top-k", "Answer + sources"];
const STACK = ["FASTAPI", "FAISS", "SENTENCE-TRANSFORMERS", "RAG", "LLM"];
const TECH = [["FastAPI", "Python API: /upload and /chat."], ["FAISS", "Vector index, saved to disk."],
  ["MiniLM", "sentence-transformers turns text into vectors."], ["LLM API", "Writes the answer from retrieved text only."], ["React", "Vite, Tailwind, GSAP, Three.js frontend."]];
const PROBLEM = "Every answer a student needs is buried in a PDF nobody can find. Fees in one file, rules in another, the schedule in a third. CampusAI reads them all, and tells you exactly where it looked.";

function Cursor() {
  const dot = useRef(), ring = useRef(), [label, setLabel] = useState("");
  useEffect(() => {
    const mv = (e) => { gsap.to(dot.current, { x: e.clientX, y: e.clientY, duration: 0.05 });
      gsap.to(ring.current, { x: e.clientX, y: e.clientY, duration: 0.35 }); };
    const over = (e) => { const t = e.target.closest("a,button,label,[data-cursor]");
      ring.current.classList.toggle("hot", !!t); gsap.to(ring.current, { scale: t ? 1.6 : 1, duration: 0.25 });
      setLabel(t ? t.dataset.cursor || "" : ""); };
    addEventListener("mousemove", mv); addEventListener("mouseover", over);
    return () => { removeEventListener("mousemove", mv); removeEventListener("mouseover", over); };
  }, []);
  return <><div ref={dot} className="cursor-dot" /><div ref={ring} className="cursor-ring">{label}</div></>;
}

function Magnetic({ children, className = "", ...p }) {
  const ref = useRef();
  const move = (e) => { const b = ref.current.getBoundingClientRect();
    gsap.to(ref.current, { x: (e.clientX - b.left - b.width / 2) * 0.35, y: (e.clientY - b.top - b.height / 2) * 0.35, duration: 0.3 }); };
  const leave = () => gsap.to(ref.current, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1,.4)" });
  return <a ref={ref} onMouseMove={move} onMouseLeave={leave} className={`glow inline-block rounded-full px-10 py-5 bg-[linear-gradient(135deg,#FF0033,#B00020)] font-bold transition-shadow ${className}`} {...p}>{children}</a>;
}

function Preloader({ done }) {
  const num = useRef(), wrap = useRef();
  useEffect(() => {
    const o = { v: 0 };
    gsap.timeline({ onComplete: done })
      .to(o, { v: 100, duration: reduced ? 0.2 : 2, ease: "power2.inOut", onUpdate: () => (num.current.textContent = Math.round(o.v)) })
      .to(wrap.current, { yPercent: -100, duration: 0.9, ease: "power4.inOut" });
  }, []);
  return <div ref={wrap} className="fixed inset-0 z-[95] bg-black grid place-items-end p-8" role="status" aria-label="Loading">
    <div className="display text-[28vw] leading-none bg-clip-text text-transparent bg-[linear-gradient(135deg,#FF0033,#B00020)]"><span ref={num}>0</span>%</div></div>;
}

function Tilt({ children, className = "" }) {
  const ref = useRef();
  const move = (e) => { const b = ref.current.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
    gsap.to(ref.current, { rotateY: x * 14, rotateX: -y * 14, transformPerspective: 800, duration: 0.3 });
    ref.current.style.setProperty("--g", `radial-gradient(circle at ${(x + 0.5) * 100}% ${(y + 0.5) * 100}%, rgba(255,255,255,.14), transparent 55%)`); };
  const leave = () => { gsap.to(ref.current, { rotateX: 0, rotateY: 0, duration: 0.6 }); ref.current.style.setProperty("--g", "none"); };
  return <div ref={ref} onMouseMove={move} onMouseLeave={leave} className={`glass gborder glow rounded-3xl ${className}`} style={{ backgroundImage: "var(--g)" }}>{children}</div>;
}

export default function App() {
  const [ready, setReady] = useState(false), [tech, setTech] = useState(0);
  const root = useRef();

  useEffect(() => {
    if (!ready) return;
    const lenis = new Lenis(); lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    if (reduced) return () => lenis.destroy();
    const ctx = gsap.context(() => {
      gsap.utils.toArray(".reveal").forEach((el) => gsap.fromTo(el, { clipPath: "inset(10% 5% 0% 5% round 4rem)" },
        { clipPath: "inset(0% 0% 0% 0% round 0rem)", ease: "none", scrollTrigger: { trigger: el, start: "top 100%", end: "top 35%", scrub: true } }));
      gsap.from(".hero-char", { yPercent: 110, stagger: 0.04, duration: 1, ease: "power4.out" });
      gsap.from(".hero-fade", { opacity: 0, y: 30, delay: 0.6, stagger: 0.15 });
      gsap.to(".hero-title", { yPercent: -25, scrollTrigger: { trigger: "#hero", scrub: true, start: "top top", end: "bottom top" } });
      gsap.to(".word", { opacity: 1, stagger: 1, scrollTrigger: { trigger: "#problem", start: "top 60%", end: "bottom 60%", scrub: true } });
      const steps = gsap.utils.toArray(".step");
      gsap.set(steps, { opacity: 0.15 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: "#how", pin: true, scrub: 1, start: "top top", end: "+=2400" } });
      tl.to(".line", { scaleX: 1, duration: steps.length });
      steps.forEach((s, i) => tl.to(s, { opacity: 1, scale: 1.04, duration: 0.4 }, i));
      const track = document.querySelector("#track");
      if (innerWidth >= 768) gsap.to(track, { x: () => -(track.scrollWidth - innerWidth + 80), ease: "none",
        scrollTrigger: { trigger: "#features", pin: true, scrub: 1, end: () => "+=" + track.scrollWidth } });
    }, root);
    return () => { ctx.revert(); lenis.destroy(); };
  }, [ready]);

  const split = (t) => t.split("").map((c, i) => <span key={i} className="inline-block overflow-hidden align-bottom"><span className="hero-char inline-block">{c}</span></span>);
  const features = [["Grounded answers", "Replies come only from retrieved text. No guessing."], ["Source citations", "Every answer names the PDF and page."],
    ["Fast vector search", "FAISS returns the top chunks in milliseconds."], ["PDF knowledge base", "Handbooks, syllabi, fee notices: all of it."], ["Easy to update", "Drop in a new PDF. The index grows, nothing retrains."]];

  return (
    <div ref={root}>
      <a href="#demo" className="skip">Skip to chat</a><div className="grain" /><Cursor />
      {!ready && <Preloader done={() => setReady(true)} />}

      <header id="hero" className="relative h-screen overflow-hidden grid items-end p-6 md:p-12">
        <div className="blob -top-40 -left-40" /><Orb />
        <h1 className="hero-title display relative uppercase leading-[0.8] text-[clamp(4rem,12vw,12rem)]" aria-label="CampusAI">{split("CAMPUSAI")}</h1>
        <div className="relative flex flex-wrap items-center justify-between gap-6 mt-6">
          <p className="hero-fade text-[#A1A1A1] text-lg max-w-sm">Ask your campus anything. Answers from Chitkara University's own documents, with receipts.</p>
          <Magnetic href="#demo" data-cursor="ASK" className="hero-fade">Try the Chatbot</Magnetic>
        </div>
      </header>

      <main id="main">
      <div className="overflow-hidden border-y border-white/10 py-5 bg-[#0A0A0A]" aria-hidden="true">
        <div className="marquee">{[...Array(2)].map((_, k) => <div key={k} className="flex shrink-0">{[...STACK, ...STACK].map((s, i) =>
          <span key={i} className="display outline text-5xl px-8">{s} <span className="text-[#FF0033]">•</span></span>)}</div>)}</div>
      </div>

      <section id="problem" className="px-6 md:px-12 py-40 max-w-6xl">
        <p className="display text-[clamp(1.8rem,4.5vw,4.5rem)] leading-[1.1]">{PROBLEM.split(" ").map((w, i) => <span key={i} className="word opacity-20 mr-[0.25em] inline-block">{w}</span>)}</p>
      </section>

      <section id="how" className="relative min-h-screen px-6 md:px-12 flex flex-col justify-center overflow-hidden bg-[#0A0A0A]">
        <div className="blob top-0 right-0" />
        <h2 className="display outline uppercase text-[clamp(3rem,8vw,8rem)] leading-none mb-16">How it works</h2>
        <div className="relative"><div className="absolute top-6 left-0 right-0 h-px bg-white/10" />
          <div className="line absolute top-6 left-0 right-0 h-px bg-[#FF0033] origin-left scale-x-0 shadow-[0_0_14px_#FF0033]" />
          <ol className="relative grid grid-cols-2 md:grid-cols-6 gap-4 pt-12">
            {STEPS.map((s, i) => <li key={s} className="step"><Tilt className="p-5 h-36 flex flex-col justify-between"><span className="text-[#FF0033] display text-2xl">{i + 1}</span><span className="font-medium text-sm">{s}</span></Tilt></li>)}
          </ol></div>
      </section>

      <section id="features" className="md:h-screen overflow-hidden flex items-center">
        <div id="track" className="flex flex-col md:flex-row gap-8 px-6 md:px-12 items-stretch">
          <h2 className="display uppercase leading-[0.85] text-[clamp(3rem,9vw,9rem)] shrink-0 self-center pr-10">Built<br /><span className="outline">to be</span><br />trusted</h2>
          {features.map(([t, d], i) => <Tilt key={t} className={`shrink-0 w-full md:w-[26vw] p-8 flex flex-col justify-end ${i % 2 ? "md:h-[55vh] self-start md:mt-16" : "md:h-[65vh] self-end md:mb-16"} ${i === 1 ? "rounded-tl-[6rem]" : ""}`}>
            <h3 className="text-3xl">{t}</h3><p className="text-[#A1A1A1] mt-3 text-sm">{d}</p></Tilt>)}
        </div>
      </section>

      <section id="demo" className="reveal relative px-4 md:px-12 py-32 bg-black">
        <div className="blob top-1/3 -right-40" />
        <h2 className="display uppercase text-[clamp(2.5rem,7vw,7rem)] leading-none mb-12 relative">Ask it <span className="outline">live</span></h2>
        <div className="relative"><Chat /></div>
      </section>

      <section id="tech" className="reveal relative px-6 md:px-12 py-28 bg-[#0A0A0A] overflow-hidden">
        <div className="blob top-0 left-1/4" />
        <h2 className="display uppercase text-[clamp(2.5rem,7vw,7rem)] leading-none mb-12 relative">The <span className="outline">stack</span></h2>
        <div className="orbit-ring" role="list" aria-label="Technology stack">
          <div className="absolute inset-0 m-auto w-40 h-40 rounded-full grid place-items-center text-center p-4 bg-[linear-gradient(135deg,#FF0033,#B00020)] shadow-[0_0_100px_rgba(255,0,51,.5)] display text-lg">{TECH[tech][0]}<span className="block text-[11px] font-medium leading-snug mt-1">{TECH[tech][1]}</span></div>
          {TECH.map(([n], i) => <button key={n} role="listitem" style={{ "--i": i }} data-cursor="VIEW" onMouseEnter={() => setTech(i)} onFocus={() => setTech(i)} onClick={() => setTech(i)}
            className={`orbit-item glass glow ${tech === i ? "border-[#FF0033]" : ""}`}>{n}</button>)}
        </div>
      </section>

      <section id="arch" className="reveal px-6 md:px-12 py-24 bg-black">
        <h2 className="display uppercase text-4xl mb-10">Architecture</h2>
        <svg viewBox="0 0 900 120" className="w-full" role="img" aria-label="PDF to chunks to embeddings to FAISS to LLM to answer">
          <defs><linearGradient id="g"><stop offset="0" stopColor="#FF0033" /><stop offset="1" stopColor="#B00020" /></linearGradient></defs>
          {["PDF", "Chunks", "Embed", "FAISS", "LLM", "Answer"].map((t, i) => <g key={t}>
            <rect x={i * 150 + 5} y="35" width="110" height="50" rx="25" fill="none" stroke="url(#g)" strokeWidth="1.5" />
            <text x={i * 150 + 60} y="66" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">{t}</text>
            {i < 5 && <line x1={i * 150 + 115} y1="60" x2={i * 150 + 155} y2="60" stroke="#FF0033" strokeWidth="2" strokeDasharray="6 6"><animate attributeName="stroke-dashoffset" from="24" to="0" dur="1s" repeatCount="indefinite" /></line>}</g>)}
        </svg>
        <p className="text-[#A1A1A1] mt-6 text-sm">Built with FastAPI · FAISS · sentence-transformers · an LLM API · React.</p>
      </section>

      </main>

      <footer className="px-6 md:px-12 pt-32 pb-10 overflow-hidden">
        <a href="mailto:you@example.com" className="display uppercase block text-[clamp(4rem,14vw,14rem)] leading-[0.85] hover:text-transparent hover:[-webkit-text-stroke:2px_#FF0033] transition-all">Let's talk</a>
        <div className="flex flex-wrap justify-between items-center gap-6 mt-16 text-[#A1A1A1]">
          <nav className="flex gap-8"><a className="hover:text-[#FF0033]" href="https://github.com/">GitHub</a><a className="hover:text-[#FF0033]" href="https://linkedin.com/">LinkedIn</a><a className="hover:text-[#FF0033]" href="mailto:you@example.com">Email</a></nav>
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="glow border border-white/20 rounded-full px-6 py-3 text-white">Back to top</button>
        </div>
      </footer>
    </div>
  );
}
