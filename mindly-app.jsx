import { useState, useEffect, useRef } from "react";

// ── Palette & design tokens ──────────────────────────────────────────────────
const C = {
  bg:      "#0D0F14",
  card:    "#13161E",
  card2:   "#1A1E29",
  border:  "#252A38",
  accent:  "#7C6BFF",
  accentL: "#A99BFF",
  accentD: "#4F40CC",
  teal:    "#2DD4BF",
  coral:   "#FF6B6B",
  amber:   "#F59E0B",
  txt:     "#F0EEF8",
  txt2:    "#8B8FA8",
  txt3:    "#4A4E63",
  success: "#22C55E",
  premium: "#F59E0B",
};

const globalStyles = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300&family=DM+Serif+Display:ital@0;1&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${C.bg}; color: ${C.txt}; font-family: 'DM Sans', sans-serif; -webkit-font-smoothing: antialiased; }
  ::-webkit-scrollbar { width: 0; }
  button { font-family: inherit; cursor: pointer; border: none; background: none; color: inherit; }
  input, textarea { font-family: inherit; }

  @keyframes fadeUp   { from { opacity:0; transform:translateY(18px);} to { opacity:1; transform:none;} }
  @keyframes fadeIn   { from { opacity:0; } to { opacity:1; } }
  @keyframes pulse    { 0%,100%{transform:scale(1);} 50%{transform:scale(1.06);} }
  @keyframes shimmer  { 0%{background-position:-200% 0;} 100%{background-position:200% 0;} }
  @keyframes breatheIn  { 0%{transform:scale(1);opacity:.5;} 50%{transform:scale(1.35);opacity:1;} 100%{transform:scale(1);opacity:.5;} }
  @keyframes ripple   { from{transform:scale(0.8);opacity:.8;} to{transform:scale(2.4);opacity:0;} }
  @keyframes spin     { to { transform: rotate(360deg); } }
  @keyframes slideIn  { from{transform:translateX(100%);} to{transform:translateX(0);} }
  @keyframes slideOut { from{transform:translateX(0);} to{transform:translateX(-40px); opacity:0;} }

  .fade-up  { animation: fadeUp .45s cubic-bezier(.22,1,.36,1) both; }
  .fade-in  { animation: fadeIn .35s ease both; }
  .slide-in { animation: slideIn .35s cubic-bezier(.22,1,.36,1) both; }

  .glow-btn {
    background: linear-gradient(135deg, ${C.accent}, ${C.accentD});
    color: #fff;
    border-radius: 16px;
    font-size: 15px;
    font-weight: 600;
    padding: 15px 28px;
    width: 100%;
    transition: transform .15s, box-shadow .15s;
    box-shadow: 0 4px 24px ${C.accent}55;
    letter-spacing: .01em;
  }
  .glow-btn:hover  { transform: translateY(-1px); box-shadow: 0 8px 32px ${C.accent}88; }
  .glow-btn:active { transform: translateY(1px); box-shadow: 0 2px 12px ${C.accent}44; }
  .glow-btn:disabled { opacity: .5; transform: none; cursor: not-allowed; }

  .ghost-btn {
    border: 1px solid ${C.border};
    border-radius: 14px;
    font-size: 14px;
    font-weight: 500;
    padding: 12px 20px;
    width: 100%;
    color: ${C.txt2};
    transition: border-color .2s, color .2s, background .2s;
    background: transparent;
  }
  .ghost-btn:hover { border-color: ${C.accent}88; color: ${C.txt}; background: ${C.accent}11; }

  .card {
    background: ${C.card};
    border: 1px solid ${C.border};
    border-radius: 20px;
    padding: 20px;
  }
  .chip {
    display: inline-flex; align-items: center; gap: 6px;
    background: ${C.card2}; border: 1px solid ${C.border};
    border-radius: 30px; padding: 6px 14px;
    font-size: 13px; font-weight: 500; color: ${C.txt2};
    cursor: pointer; transition: all .2s;
  }
  .chip.active, .chip:hover {
    border-color: ${C.accent}88; color: ${C.txt};
    background: ${C.accent}18;
  }
  .dot { width:8px; height:8px; border-radius:50%; }
`;

// ── Helpers ──────────────────────────────────────────────────────────────────
const useStorage = (key, def) => {
  const [val, setVal] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : def; } catch { return def; }
  });
  const set = (v) => { setVal(v); try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };
  return [val, set];
};

const today = () => new Date().toISOString().split("T")[0];
const fmtTime = (d) => new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const MOODS = [
  { label: "Awful",   emoji: "😔", color: C.coral,   val: 1 },
  { label: "Low",     emoji: "😕", color: "#F97316", val: 2 },
  { label: "Okay",    emoji: "😐", color: C.amber,   val: 3 },
  { label: "Good",    emoji: "😊", color: C.teal,    val: 4 },
  { label: "Great",   emoji: "😄", color: C.success, val: 5 },
];

const TOPICS = [
  { id: "anxiety",    label: "Anxiety",     icon: "🌊", desc: "Calm racing thoughts" },
  { id: "sleep",      label: "Sleep",       icon: "🌙", desc: "Wind down peacefully" },
  { id: "focus",      label: "Focus",       icon: "🎯", desc: "Sharpen your mind" },
  { id: "stress",     label: "Stress",      icon: "🧘", desc: "Release tension" },
  { id: "gratitude",  label: "Gratitude",   icon: "🌸", desc: "Shift perspective" },
  { id: "confidence", label: "Confidence",  icon: "⚡", desc: "Build self-belief" },
];

const JOURNAL_PROMPTS = [
  "What's one thing that went well today, however small?",
  "What emotion showed up most today? Where did you feel it in your body?",
  "What would you tell a friend going through what you're experiencing?",
  "What are you grateful for right now, in this exact moment?",
  "What do you need more of this week? Less of?",
];

// ── Claude API call ──────────────────────────────────────────────────────────
const callClaude = async (messages, system) => {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system,
      messages,
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.content.map(b => b.text || "").join("");
};

const SYSTEM = `You are Mindly, a warm, concise AI wellness companion. You guide brief (5–10 min) mental wellness micro-sessions via text.

Rules:
- Keep every reply under 80 words. Short, human, warm.
- Never give medical advice. If someone seems in crisis, gently suggest professional help.
- Use gentle questions to move sessions forward.
- End each reply with either a short question OR a simple exercise (breathing, grounding, reframing).
- Be real, not robotic. A friend who happens to know about wellness.
- When a session starts, briefly acknowledge the topic and ask one opening question.`;

// ── Phone Shell ──────────────────────────────────────────────────────────────
const Phone = ({ children }) => (
  <div style={{
    display: "flex", justifyContent: "center", alignItems: "center",
    minHeight: "100vh", padding: "20px",
    background: `radial-gradient(ellipse at 30% 20%, ${C.accent}22 0%, transparent 50%),
                 radial-gradient(ellipse at 70% 80%, ${C.teal}11 0%, transparent 50%),
                 ${C.bg}`,
  }}>
    <div style={{
      width: 390, minHeight: 844,
      background: C.bg,
      borderRadius: 48,
      overflow: "hidden",
      position: "relative",
      border: `1px solid ${C.border}`,
      boxShadow: `0 40px 120px #000a, 0 0 0 1px ${C.accent}22`,
      display: "flex", flexDirection: "column",
    }}>
      {/* Notch */}
      <div style={{
        position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)",
        width: 126, height: 34, background: "#000",
        borderRadius: "0 0 22px 22px", zIndex: 100,
      }} />
      {/* Status bar */}
      <div style={{
        height: 50, display: "flex", alignItems: "flex-end", justifyContent: "space-between",
        padding: "0 28px 8px", fontSize: 12, fontWeight: 600, color: C.txt2, flexShrink: 0,
      }}>
        <span>9:41</span>
        <span style={{ display: "flex", gap: 4, alignItems: "center" }}>
          <span>●●●</span><span>WiFi</span><span>🔋</span>
        </span>
      </div>
      {/* Content */}
      <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        {children}
      </div>
    </div>
  </div>
);

// ── Onboarding ───────────────────────────────────────────────────────────────
const Onboarding = ({ onDone }) => {
  const [step, setStep] = useState(0);
  const slides = [
    {
      icon: "🌿",
      title: "Your daily\nwellness ritual",
      sub: "5-minute AI-guided sessions built around how you actually feel today.",
    },
    {
      icon: "🧠",
      title: "Backed by\nreal science",
      sub: "CBT, mindfulness, and positive psychology — delivered in plain language.",
    },
    {
      icon: "🔒",
      title: "Private by\ndesign",
      sub: "Your sessions stay on your device. We never share or sell your data.",
    },
  ];
  const s = slides[step];
  return (
    <div style={{ flex:1, display:"flex", flexDirection:"column", padding:"40px 28px 32px" }}>
      <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center", alignItems:"center", textAlign:"center", gap:24 }}>
        <div style={{ fontSize:72, lineHeight:1 }} className="fade-up">{s.icon}</div>
        <h1 style={{
          fontFamily:"'DM Serif Display', serif", fontSize:36, lineHeight:1.15,
          whiteSpace:"pre-line", color:C.txt,
        }} className="fade-up" key={step}>{s.title}</h1>
        <p style={{ fontSize:16, color:C.txt2, lineHeight:1.6, maxWidth:280 }} className="fade-up">{s.sub}</p>
        {/* Dots */}
        <div style={{ display:"flex", gap:8 }}>
          {slides.map((_,i) => (
            <div key={i} style={{
              width: i===step ? 20 : 8, height:8, borderRadius:4,
              background: i===step ? C.accent : C.border,
              transition:"all .3s",
            }} />
          ))}
        </div>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        <button className="glow-btn" onClick={() => step < 2 ? setStep(step+1) : onDone()}>
          {step < 2 ? "Continue" : "Get started — it's free"}
        </button>
        {step < 2 && (
          <button className="ghost-btn" onClick={onDone}>Skip</button>
        )}
      </div>
    </div>
  );
};

// ── Bottom Nav ───────────────────────────────────────────────────────────────
const NAV = [
  { id:"home",    label:"Home",    icon:"🏡" },
  { id:"session", label:"Session", icon:"✨" },
  { id:"journal", label:"Journal", icon:"📓" },
  { id:"profile", label:"Profile", icon:"👤" },
];

const BottomNav = ({ tab, setTab }) => (
  <div style={{
    height:74, display:"flex", alignItems:"center",
    borderTop:`1px solid ${C.border}`,
    background: C.bg, flexShrink:0,
    paddingBottom:8,
  }}>
    {NAV.map(n => (
      <button key={n.id} onClick={() => setTab(n.id)} style={{
        flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3,
        padding:"8px 0",
        transition:"opacity .15s",
        opacity: tab===n.id ? 1 : 0.45,
      }}>
        <span style={{ fontSize:20 }}>{n.icon}</span>
        <span style={{ fontSize:11, fontWeight:600, color: tab===n.id ? C.accent : C.txt2 }}>{n.label}</span>
        {tab===n.id && <div style={{ width:4, height:4, borderRadius:2, background:C.accent, marginTop:1 }}/>}
      </button>
    ))}
  </div>
);

// ── Home ─────────────────────────────────────────────────────────────────────
const Home = ({ moods, setTab, isPremium }) => {
  const recent = [...moods].reverse().slice(0, 7);
  const todayMood = moods.find(m => m.date === today());
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div style={{ flex:1, overflowY:"auto", padding:"20px 20px 0" }}>
      {/* Header */}
      <div style={{ marginBottom:28 }} className="fade-up">
        <p style={{ fontSize:14, color:C.txt2, marginBottom:4 }}>{greeting} 👋</p>
        <h2 style={{ fontFamily:"'DM Serif Display', serif", fontSize:30, lineHeight:1.2 }}>
          How are you<br />doing today?
        </h2>
      </div>

      {/* Streak */}
      <div className="card fade-up" style={{
        marginBottom:16, display:"flex", alignItems:"center", gap:14,
        background:`linear-gradient(135deg, ${C.accent}22, ${C.card})`,
        borderColor: `${C.accent}44`,
      }}>
        <div style={{
          width:48, height:48, borderRadius:14, background:`${C.accent}22`,
          display:"flex", alignItems:"center", justifyContent:"center", fontSize:24,
        }}>🔥</div>
        <div>
          <p style={{ fontWeight:600, fontSize:16 }}>
            {moods.length > 0 ? `${moods.length}-day streak` : "Start your streak!"}
          </p>
          <p style={{ fontSize:13, color:C.txt2 }}>
            {moods.length > 0 ? "Keep showing up for yourself" : "Log your first mood today"}
          </p>
        </div>
      </div>

      {/* Mood this week */}
      <div className="card fade-up" style={{ marginBottom:16 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <p style={{ fontWeight:600, fontSize:15 }}>This week</p>
          <span style={{ fontSize:12, color:C.txt2 }}>7 days</span>
        </div>
        <div style={{ display:"flex", alignItems:"flex-end", gap:6, height:70 }}>
          {Array.from({length:7}).map((_,i) => {
            const d = new Date(); d.setDate(d.getDate() - (6-i));
            const ds = d.toISOString().split("T")[0];
            const m = moods.find(x => x.date === ds);
            const h = m ? (m.mood/5)*60 : 6;
            const col = m ? (MOODS.find(x=>x.val===m.mood)||{color:C.border}).color : C.border;
            return (
              <div key={i} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
                <div style={{
                  width:"100%", height:h, borderRadius:6, background:col,
                  opacity: m ? 1 : 0.25, transition:"height .5s",
                }} />
                <span style={{ fontSize:10, color:C.txt3 }}>
                  {["S","M","T","W","T","F","S"][d.getDay()]}
                </span>
              </div>
            );
          })}
        </div>
        {!isPremium && (
          <button onClick={()=>setTab("profile")} style={{
            marginTop:12, fontSize:12, color:C.premium, background:`${C.premium}18`,
            border:`1px solid ${C.premium}44`, borderRadius:10, padding:"6px 12px", width:"100%",
          }}>✨ Unlock full history with Premium</button>
        )}
      </div>

      {/* Quick actions */}
      <p style={{ fontWeight:600, fontSize:15, marginBottom:12 }} className="fade-up">Quick actions</p>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:24 }} className="fade-up">
        {[
          { label:"Start session",  icon:"🧘", color:C.accent,  action:()=>setTab("session") },
          { label:"Write journal",  icon:"✍️", color:C.teal,    action:()=>setTab("journal") },
          { label:"Log mood",       icon:"😊", color:C.coral,   action:()=>setTab("home") },
          { label:"Breathe",        icon:"🌬️", color:C.amber,   action:()=>setTab("session") },
        ].map(a => (
          <button key={a.label} onClick={a.action} style={{
            background:C.card, border:`1px solid ${C.border}`, borderRadius:16,
            padding:"16px 14px", textAlign:"left",
            display:"flex", flexDirection:"column", gap:8,
            transition:"border-color .2s, transform .15s",
          }}
          onMouseOver={e=>{e.currentTarget.style.borderColor=`${a.color}66`;e.currentTarget.style.transform="scale(1.02)";}}
          onMouseOut={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.transform="scale(1)";}}>
            <span style={{ fontSize:24 }}>{a.icon}</span>
            <span style={{ fontSize:13, fontWeight:600, color:C.txt }}>{a.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// ── Mood Logger (modal overlay) ──────────────────────────────────────────────
const MoodLogger = ({ onSave, initial }) => {
  const [sel, setSel] = useState(initial || null);
  const [note, setNote] = useState("");
  return (
    <div style={{ padding:"0 20px 20px" }}>
      <p style={{ fontSize:14, color:C.txt2, marginBottom:20, textAlign:"center" }}>
        Tap to log how you're feeling right now
      </p>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:24 }}>
        {MOODS.map(m => (
          <button key={m.val} onClick={()=>setSel(m.val)} style={{
            display:"flex", flexDirection:"column", alignItems:"center", gap:6,
            padding:"10px 8px", borderRadius:16, border:`2px solid`,
            borderColor: sel===m.val ? m.color : "transparent",
            background: sel===m.val ? `${m.color}22` : "transparent",
            transition:"all .2s", flex:1,
          }}>
            <span style={{ fontSize:28 }}>{m.emoji}</span>
            <span style={{ fontSize:10, fontWeight:600, color:sel===m.val?m.color:C.txt3 }}>{m.label}</span>
          </button>
        ))}
      </div>
      {sel && (
        <div className="fade-up">
          <textarea
            value={note} onChange={e=>setNote(e.target.value)}
            placeholder="What's on your mind? (optional)"
            style={{
              width:"100%", background:C.card2, border:`1px solid ${C.border}`,
              borderRadius:14, padding:"14px 16px", color:C.txt, fontSize:14,
              resize:"none", minHeight:90, marginBottom:14, outline:"none",
              lineHeight:1.6,
            }}
          />
          <button className="glow-btn" onClick={()=>onSave(sel, note)}>
            Save mood ✓
          </button>
        </div>
      )}
    </div>
  );
};

// ── Session Screen ────────────────────────────────────────────────────────────
const SessionScreen = ({ isPremium, sessionsToday, onSessionComplete }) => {
  const [phase, setPhase]   = useState("pick");  // pick | chat | breathe | done
  const [topic, setTopic]   = useState(null);
  const [msgs, setMsgs]     = useState([]);
  const [input, setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const [breathStep, setBreathStep] = useState(0); // 0=inhale 1=hold 2=exhale
  const chatRef = useRef(null);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [msgs, loading]);

  // Breathing exercise timer
  useEffect(() => {
    if (phase !== "breathe") return;
    const timings = [4000, 7000, 8000];
    const timer = setTimeout(() => setBreathStep(s => (s+1)%3), timings[breathStep]);
    return () => clearTimeout(timer);
  }, [phase, breathStep]);

  const startSession = async (t) => {
    if (!isPremium && sessionsToday >= 1) { setPhase("locked"); return; }
    setTopic(t);
    setPhase("chat");
    setLoading(true);
    try {
      const reply = await callClaude(
        [{ role:"user", content:`I want to work on: ${t.label}. ${t.desc}.` }],
        SYSTEM
      );
      setMsgs([{ role:"assistant", content:reply, ts: Date.now() }]);
    } catch {
      setMsgs([{ role:"assistant", content:`Hey, I'm Mindly 🌿 I'm here to help with ${t.label.toLowerCase()}. How are you feeling about it right now?`, ts: Date.now() }]);
    }
    setLoading(false);
  };

  const sendMsg = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role:"user", content:input.trim(), ts: Date.now() };
    const newMsgs = [...msgs, userMsg];
    setMsgs(newMsgs);
    setInput("");
    setLoading(true);
    try {
      const reply = await callClaude(
        newMsgs.map(m => ({ role:m.role, content:m.content })),
        SYSTEM
      );
      setMsgs(m => [...m, { role:"assistant", content:reply, ts: Date.now() }]);
    } catch {
      setMsgs(m => [...m, { role:"assistant", content:"I'm here with you. Take a breath — what's coming up for you right now?", ts: Date.now() }]);
    }
    setLoading(false);
  };

  const BREATH_LABELS = ["Breathe in…", "Hold…", "Breathe out…"];
  const BREATH_SIZES  = [1.35, 1.35, 1.0];
  const BREATH_COLORS = [C.accent, C.teal, C.coral];

  if (phase === "breathe") return (
    <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:40, padding:32 }}>
      <h2 style={{ fontFamily:"'DM Serif Display', serif", fontSize:28, textAlign:"center" }}>4-7-8 Breathing</h2>
      <div style={{ position:"relative", width:180, height:180, display:"flex", alignItems:"center", justifyContent:"center" }}>
        <div style={{
          position:"absolute", inset:0, borderRadius:"50%",
          border:`2px solid ${BREATH_COLORS[breathStep]}44`,
          transform:`scale(${BREATH_SIZES[breathStep]})`,
          transition:"all 1s ease",
        }}/>
        <div style={{
          width:130, height:130, borderRadius:"50%",
          background:`${BREATH_COLORS[breathStep]}22`,
          border:`2px solid ${BREATH_COLORS[breathStep]}88`,
          display:"flex", alignItems:"center", justifyContent:"center",
          transform:`scale(${BREATH_SIZES[breathStep]})`,
          transition:"all 1s ease",
        }}>
          <span style={{ fontSize:36 }}>
            {breathStep===0?"🌬️":breathStep===1?"⏸️":"😮‍💨"}
          </span>
        </div>
      </div>
      <div>
        <p style={{ fontSize:22, fontWeight:600, textAlign:"center", color:BREATH_COLORS[breathStep] }}>
          {BREATH_LABELS[breathStep]}
        </p>
        <p style={{ fontSize:13, color:C.txt2, textAlign:"center", marginTop:6 }}>
          {breathStep===0?"4 seconds":breathStep===1?"Hold 7 seconds":"Exhale 8 seconds"}
        </p>
      </div>
      <button className="ghost-btn" style={{ maxWidth:220 }} onClick={()=>setPhase("pick")}>Done</button>
    </div>
  );

  if (phase === "locked") return (
    <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:32, gap:20, textAlign:"center" }}>
      <div style={{ fontSize:60 }}>✨</div>
      <h2 style={{ fontFamily:"'DM Serif Display', serif", fontSize:28 }}>You've used your free session today</h2>
      <p style={{ color:C.txt2, lineHeight:1.6 }}>Upgrade to Premium for unlimited daily sessions, full mood history, and guided journals.</p>
      <button className="glow-btn" style={{ background:`linear-gradient(135deg, ${C.premium}, #F97316)`, boxShadow:`0 4px 24px ${C.premium}55`, maxWidth:260 }}>
        Upgrade — $4.99/mo
      </button>
      <button className="ghost-btn" style={{ maxWidth:260 }} onClick={()=>setPhase("pick")}>Maybe later</button>
    </div>
  );

  if (phase === "pick") return (
    <div style={{ flex:1, overflowY:"auto", padding:"20px 20px 0" }}>
      <div style={{ marginBottom:24 }} className="fade-up">
        <h2 style={{ fontFamily:"'DM Serif Display', serif", fontSize:28, marginBottom:6 }}>Start a session</h2>
        <p style={{ color:C.txt2, fontSize:14 }}>Choose what you'd like to work on today</p>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:20 }} className="fade-up">
        {TOPICS.map(t => (
          <button key={t.id} onClick={()=>startSession(t)} style={{
            background:C.card, border:`1px solid ${C.border}`,
            borderRadius:18, padding:"18px 14px",
            display:"flex", flexDirection:"column", gap:8, textAlign:"left",
            transition:"all .2s",
          }}
          onMouseOver={e=>{e.currentTarget.style.borderColor=`${C.accent}66`;e.currentTarget.style.background=`${C.accent}11`;}}
          onMouseOut={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.background=C.card;}}>
            <span style={{ fontSize:28 }}>{t.icon}</span>
            <span style={{ fontSize:14, fontWeight:600 }}>{t.label}</span>
            <span style={{ fontSize:12, color:C.txt2 }}>{t.desc}</span>
          </button>
        ))}
      </div>
      <button className="ghost-btn" style={{ marginBottom:20 }} onClick={()=>setPhase("breathe")}>
        🌬️ Just breathe (4-7-8 technique)
      </button>
      {!isPremium && (
        <p style={{ fontSize:12, color:C.txt3, textAlign:"center", paddingBottom:16 }}>
          Free: 1 session/day · {sessionsToday >= 1 ? "Used today" : "1 remaining"}
        </p>
      )}
    </div>
  );

  if (phase === "chat") return (
    <div style={{ flex:1, display:"flex", flexDirection:"column" }}>
      {/* Chat header */}
      <div style={{
        padding:"14px 20px", borderBottom:`1px solid ${C.border}`,
        display:"flex", alignItems:"center", gap:12,
      }}>
        <button onClick={()=>{setPhase("pick");setMsgs([]);}} style={{ fontSize:20 }}>←</button>
        <div style={{
          width:36, height:36, borderRadius:12,
          background:`linear-gradient(135deg, ${C.accent}, ${C.teal})`,
          display:"flex", alignItems:"center", justifyContent:"center", fontSize:18,
        }}>🌿</div>
        <div>
          <p style={{ fontWeight:600, fontSize:14 }}>Mindly · {topic?.label}</p>
          <div style={{ display:"flex", alignItems:"center", gap:4 }}>
            <div className="dot" style={{ background:C.success, animation:"pulse 2s infinite" }}/>
            <span style={{ fontSize:11, color:C.success }}>Active session</span>
          </div>
        </div>
        <button onClick={()=>{onSessionComplete();setPhase("pick");setMsgs([]);}} style={{
          marginLeft:"auto", fontSize:12, color:C.txt2, background:C.card2,
          border:`1px solid ${C.border}`, borderRadius:10, padding:"6px 12px",
        }}>End</button>
      </div>

      {/* Messages */}
      <div ref={chatRef} style={{ flex:1, overflowY:"auto", padding:"16px 16px 8px", display:"flex", flexDirection:"column", gap:10 }}>
        {msgs.map((m, i) => (
          <div key={i} style={{
            display:"flex", justifyContent: m.role==="user" ? "flex-end" : "flex-start",
            animation:"fadeUp .3s ease both",
          }}>
            {m.role==="assistant" && (
              <div style={{
                width:28, height:28, borderRadius:9, flexShrink:0,
                background:`linear-gradient(135deg, ${C.accent}, ${C.teal})`,
                display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:14, marginRight:8, alignSelf:"flex-end",
              }}>🌿</div>
            )}
            <div style={{
              maxWidth:"75%", padding:"12px 16px", borderRadius:18,
              borderBottomLeftRadius: m.role==="assistant" ? 6 : 18,
              borderBottomRightRadius: m.role==="user" ? 6 : 18,
              background: m.role==="user"
                ? `linear-gradient(135deg, ${C.accent}, ${C.accentD})`
                : C.card,
              border: m.role==="assistant" ? `1px solid ${C.border}` : "none",
              fontSize:14, lineHeight:1.6, color:C.txt,
            }}>
              {m.content}
              <div style={{ fontSize:10, color: m.role==="user" ? "#ffffff88" : C.txt3, marginTop:4 }}>
                {fmtTime(m.ts)}
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display:"flex", gap:4, padding:"14px 16px", background:C.card, borderRadius:18, borderBottomLeftRadius:6, width:72, border:`1px solid ${C.border}` }}>
            {[0,1,2].map(i=>(
              <div key={i} style={{
                width:7, height:7, borderRadius:"50%", background:C.txt2,
                animation:`pulse 1.2s ${i*0.2}s ease-in-out infinite`,
              }}/>
            ))}
          </div>
        )}
      </div>

      {/* Input */}
      <div style={{ padding:"12px 16px", borderTop:`1px solid ${C.border}`, display:"flex", gap:10 }}>
        <input
          value={input}
          onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&sendMsg()}
          placeholder="Share what's on your mind…"
          style={{
            flex:1, background:C.card2, border:`1px solid ${C.border}`,
            borderRadius:14, padding:"12px 16px", color:C.txt, fontSize:14, outline:"none",
          }}
        />
        <button onClick={sendMsg} disabled={!input.trim()||loading} style={{
          width:46, height:46, borderRadius:14, flexShrink:0,
          background: input.trim() && !loading
            ? `linear-gradient(135deg, ${C.accent}, ${C.accentD})`
            : C.card2,
          border:`1px solid ${C.border}`,
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:18, transition:"all .2s",
        }}>→</button>
      </div>
    </div>
  );
};

// ── Journal ──────────────────────────────────────────────────────────────────
const JournalScreen = ({ isPremium, entries, onSave }) => {
  const [view, setView]   = useState("list");
  const [text, setText]   = useState("");
  const [prompt, setPrompt] = useState(null);

  const newEntry = () => {
    const p = JOURNAL_PROMPTS[Math.floor(Math.random()*JOURNAL_PROMPTS.length)];
    setPrompt(p);
    setText("");
    setView("write");
  };

  if (view === "write") return (
    <div style={{ flex:1, display:"flex", flexDirection:"column" }}>
      <div style={{ padding:"14px 20px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:12 }}>
        <button onClick={()=>setView("list")} style={{ fontSize:20 }}>←</button>
        <p style={{ fontWeight:600, fontSize:15 }}>New entry</p>
        <button onClick={()=>{if(text.trim()){onSave(text, prompt);setView("list");}}} style={{
          marginLeft:"auto", fontSize:13, color:C.accent, fontWeight:600,
          opacity: text.trim() ? 1 : 0.4,
        }}>Save</button>
      </div>
      <div style={{ flex:1, display:"flex", flexDirection:"column", padding:20, gap:16 }}>
        {prompt && (
          <div style={{
            background:`${C.accent}18`, border:`1px solid ${C.accent}44`,
            borderRadius:14, padding:"14px 16px",
          }}>
            <p style={{ fontSize:11, fontWeight:600, color:C.accentL, textTransform:"uppercase", letterSpacing:".08em", marginBottom:6 }}>Prompt</p>
            <p style={{ fontSize:14, color:C.txt, lineHeight:1.6 }}>{prompt}</p>
          </div>
        )}
        <textarea
          value={text}
          onChange={e=>setText(e.target.value)}
          autoFocus
          placeholder="Start writing…"
          style={{
            flex:1, background:"transparent", border:"none",
            color:C.txt, fontSize:15, lineHeight:1.8,
            resize:"none", outline:"none",
            fontFamily:"'DM Sans', sans-serif",
          }}
        />
      </div>
    </div>
  );

  return (
    <div style={{ flex:1, overflowY:"auto", padding:"20px 20px 0" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }} className="fade-up">
        <h2 style={{ fontFamily:"'DM Serif Display', serif", fontSize:28 }}>Journal</h2>
        <button onClick={isPremium ? newEntry : ()=>{}} style={{
          width:38, height:38, borderRadius:12,
          background:`linear-gradient(135deg, ${C.accent}, ${C.accentD})`,
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:20, boxShadow:`0 4px 16px ${C.accent}55`,
        }}>+</button>
      </div>

      {!isPremium && (
        <div className="card fade-up" style={{
          marginBottom:16, textAlign:"center",
          background:`linear-gradient(135deg, ${C.premium}18, ${C.card})`,
          borderColor:`${C.premium}44`,
        }}>
          <p style={{ fontSize:24, marginBottom:8 }}>📓</p>
          <p style={{ fontWeight:600, marginBottom:6 }}>Journal is a Premium feature</p>
          <p style={{ fontSize:13, color:C.txt2, marginBottom:14 }}>Upgrade to unlock guided journaling with AI-powered prompts.</p>
          <button style={{
            background:`linear-gradient(135deg, ${C.premium}, #F97316)`,
            color:"#fff", borderRadius:12, padding:"10px 24px",
            fontSize:14, fontWeight:600, boxShadow:`0 4px 20px ${C.premium}44`,
          }}>Upgrade to Premium · $4.99/mo</button>
        </div>
      )}

      {isPremium && entries.length === 0 && (
        <div style={{ textAlign:"center", padding:"60px 0", color:C.txt2 }}>
          <p style={{ fontSize:40, marginBottom:16 }}>✍️</p>
          <p style={{ fontSize:16, marginBottom:8 }}>Your journal is empty</p>
          <p style={{ fontSize:13 }}>Tap + to write your first entry</p>
        </div>
      )}

      {isPremium && entries.map((e, i) => (
        <div key={i} className="card fade-up" style={{ marginBottom:12 }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
            <span style={{ fontSize:12, color:C.txt2 }}>{new Date(e.ts).toLocaleDateString("en-US", {weekday:"short", month:"short", day:"numeric"})}</span>
            <span style={{ fontSize:12, color:C.txt3 }}>{fmtTime(e.ts)}</span>
          </div>
          {e.prompt && <p style={{ fontSize:12, color:C.accentL, marginBottom:6 }}>💭 {e.prompt}</p>}
          <p style={{ fontSize:14, lineHeight:1.6, color:C.txt2 }}>
            {e.text.length > 120 ? e.text.slice(0,120)+"…" : e.text}
          </p>
        </div>
      ))}
      <div style={{ height:20 }} />
    </div>
  );
};

// ── Profile ──────────────────────────────────────────────────────────────────
const ProfileScreen = ({ isPremium, setIsPremium, moods }) => {
  const [showPaywall, setShowPaywall] = useState(false);

  const stats = [
    { label:"Sessions",   val: moods.length, icon:"🧘" },
    { label:"Mood avg",   val: moods.length ? (moods.reduce((a,m)=>a+m.mood,0)/moods.length).toFixed(1) : "—", icon:"😊" },
    { label:"Streak",     val:`${moods.length}d`, icon:"🔥" },
  ];

  if (showPaywall) return (
    <div style={{ flex:1, overflowY:"auto", padding:20 }}>
      <button onClick={()=>setShowPaywall(false)} style={{ fontSize:20, marginBottom:20 }}>←</button>
      <div style={{ textAlign:"center", marginBottom:32 }}>
        <div style={{
          width:80, height:80, borderRadius:24, margin:"0 auto 16px",
          background:`linear-gradient(135deg, ${C.premium}, #F97316)`,
          display:"flex", alignItems:"center", justifyContent:"center", fontSize:36,
        }}>✨</div>
        <h2 style={{ fontFamily:"'DM Serif Display', serif", fontSize:30, marginBottom:8 }}>Mindly Premium</h2>
        <p style={{ color:C.txt2, fontSize:15 }}>Everything you need to build a lasting wellness habit</p>
      </div>
      {[
        "Unlimited AI sessions every day",
        "Full 30-day mood history & insights",
        "Guided journal with AI prompts",
        "Priority AI response speed",
        "New features first",
      ].map(f => (
        <div key={f} style={{ display:"flex", alignItems:"center", gap:12, marginBottom:14 }}>
          <div style={{ width:24, height:24, borderRadius:8, background:`${C.success}22`, display:"flex", alignItems:"center", justifyContent:"center", color:C.success, fontSize:14, flexShrink:0 }}>✓</div>
          <span style={{ fontSize:15 }}>{f}</span>
        </div>
      ))}
      <div style={{ marginTop:32, marginBottom:16 }}>
        <button className="glow-btn" style={{ background:`linear-gradient(135deg, ${C.premium}, #F97316)`, boxShadow:`0 4px 24px ${C.premium}55`, marginBottom:10 }}
          onClick={()=>{setIsPremium(true);setShowPaywall(false);}}>
          Start free 7-day trial
        </button>
        <p style={{ fontSize:12, color:C.txt3, textAlign:"center" }}>Then $4.99/month · Cancel anytime</p>
      </div>
      <button className="ghost-btn" onClick={()=>setShowPaywall(false)}>Maybe later</button>
    </div>
  );

  return (
    <div style={{ flex:1, overflowY:"auto", padding:"20px 20px 0" }}>
      {/* Avatar */}
      <div style={{ display:"flex", alignItems:"center", gap:16, marginBottom:28 }} className="fade-up">
        <div style={{
          width:60, height:60, borderRadius:20,
          background:`linear-gradient(135deg, ${C.accent}, ${C.teal})`,
          display:"flex", alignItems:"center", justifyContent:"center", fontSize:28,
        }}>🌿</div>
        <div>
          <p style={{ fontWeight:600, fontSize:17 }}>Welcome back</p>
          <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:3 }}>
            <div style={{
              background: isPremium ? `${C.premium}22` : `${C.accent}22`,
              border:`1px solid ${isPremium ? C.premium : C.accent}44`,
              borderRadius:20, padding:"3px 10px",
              fontSize:12, fontWeight:600,
              color: isPremium ? C.premium : C.accent,
            }}>{isPremium ? "✨ Premium" : "Free plan"}</div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:20 }} className="fade-up">
        {stats.map(s=>(
          <div key={s.label} style={{
            background:C.card, border:`1px solid ${C.border}`, borderRadius:16, padding:"14px 12px", textAlign:"center",
          }}>
            <p style={{ fontSize:22, marginBottom:4 }}>{s.icon}</p>
            <p style={{ fontSize:22, fontWeight:600 }}>{s.val}</p>
            <p style={{ fontSize:11, color:C.txt2, marginTop:2 }}>{s.label}</p>
          </div>
        ))}
      </div>

      {!isPremium && (
        <button onClick={()=>setShowPaywall(true)} className="card fade-up" style={{
          width:"100%", textAlign:"left", marginBottom:16, cursor:"pointer",
          background:`linear-gradient(135deg, ${C.premium}22, ${C.card})`,
          borderColor:`${C.premium}44`,
          display:"flex", alignItems:"center", gap:14,
        }}>
          <div style={{ fontSize:28 }}>✨</div>
          <div>
            <p style={{ fontWeight:600, fontSize:15, color:C.premium }}>Upgrade to Premium</p>
            <p style={{ fontSize:13, color:C.txt2 }}>Unlimited sessions · Full history · Journal</p>
          </div>
          <span style={{ marginLeft:"auto", color:C.txt3 }}>→</span>
        </button>
      )}

      {isPremium && (
        <div className="card fade-up" style={{ marginBottom:16, borderColor:`${C.premium}44`, background:`${C.premium}11` }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <span style={{ fontSize:24 }}>✨</span>
            <div>
              <p style={{ fontWeight:600, color:C.premium }}>Premium active</p>
              <p style={{ fontSize:13, color:C.txt2 }}>All features unlocked · $4.99/mo</p>
            </div>
            <button onClick={()=>setIsPremium(false)} style={{ marginLeft:"auto", fontSize:12, color:C.txt3 }}>Cancel</button>
          </div>
        </div>
      )}

      {/* Settings rows */}
      {[
        { label:"Notifications",   icon:"🔔", sub:"Daily 8:00 AM reminder" },
        { label:"Privacy",         icon:"🔒", sub:"Your data stays on device" },
        { label:"About Mindly",    icon:"ℹ️",  sub:"Version 1.0.0" },
      ].map(r => (
        <div key={r.label} className="card fade-up" style={{ marginBottom:10, display:"flex", alignItems:"center", gap:14, cursor:"pointer" }}>
          <span style={{ fontSize:22 }}>{r.icon}</span>
          <div>
            <p style={{ fontWeight:500, fontSize:14 }}>{r.label}</p>
            <p style={{ fontSize:12, color:C.txt2 }}>{r.sub}</p>
          </div>
          <span style={{ marginLeft:"auto", color:C.txt3 }}>→</span>
        </div>
      ))}

      <p style={{ fontSize:12, color:C.txt3, textAlign:"center", padding:"20px 0 32px" }}>
        Mindly is not a substitute for professional mental health care.
      </p>
    </div>
  );
};

// ── App Root ─────────────────────────────────────────────────────────────────
export default function App() {
  const [onboarded, setOnboarded]   = useStorage("mindly_onboarded", false);
  const [isPremium, setIsPremium]   = useStorage("mindly_premium", false);
  const [moods, setMoods]           = useStorage("mindly_moods", []);
  const [journals, setJournals]     = useStorage("mindly_journals", []);
  const [sessCount, setSessCount]   = useStorage("mindly_sess_today", { date:"", count:0 });
  const [tab, setTab]               = useState("home");
  const [showMoodModal, setShowMoodModal] = useState(false);

  // Reset session count daily
  const sessionsToday = sessCount.date === today() ? sessCount.count : 0;
  const addSession = () => {
    const c = sessCount.date === today() ? sessCount.count + 1 : 1;
    setSessCount({ date: today(), count: c });
  };

  const saveMood = (val, note) => {
    const entry = { mood:val, note, date:today(), ts:Date.now() };
    setMoods(prev => {
      const filtered = prev.filter(m => m.date !== today());
      return [...filtered, entry];
    });
    setShowMoodModal(false);
  };

  const saveJournal = (text, prompt) => {
    setJournals(prev => [{ text, prompt, ts:Date.now() }, ...prev]);
  };

  const todayMood = moods.find(m => m.date === today());

  return (
    <>
      <style>{globalStyles}</style>
      <Phone>
        {!onboarded ? (
          <Onboarding onDone={() => setOnboarded(true)} />
        ) : (
          <>
            {/* Mood log modal */}
            {showMoodModal && (
              <div style={{
                position:"absolute", inset:0, background:"#000a", zIndex:50,
                display:"flex", flexDirection:"column", justifyContent:"flex-end",
              }} onClick={e=>e.target===e.currentTarget&&setShowMoodModal(false)}>
                <div style={{
                  background:C.bg, borderRadius:"24px 24px 0 0",
                  border:`1px solid ${C.border}`, padding:"20px 0 32px",
                  animation:"fadeUp .3s cubic-bezier(.22,1,.36,1) both",
                }}>
                  <div style={{ width:40, height:4, borderRadius:2, background:C.border, margin:"0 auto 20px" }}/>
                  <p style={{ fontSize:18, fontWeight:600, textAlign:"center", marginBottom:20, paddingLeft:20 }}>Log your mood</p>
                  <MoodLogger onSave={saveMood} initial={todayMood?.mood} />
                </div>
              </div>
            )}

            {/* Floating mood button on home */}
            {tab === "home" && !showMoodModal && (
              <div style={{
                position:"absolute", bottom:90, right:20, zIndex:40,
              }}>
                <button onClick={()=>setShowMoodModal(true)} style={{
                  width:52, height:52, borderRadius:18,
                  background:`linear-gradient(135deg, ${C.accent}, ${C.accentD})`,
                  boxShadow:`0 4px 20px ${C.accent}66`,
                  fontSize:24, display:"flex", alignItems:"center", justifyContent:"center",
                  animation: todayMood ? "none" : "pulse 2.5s ease-in-out infinite",
                }}>😊</button>
              </div>
            )}

            {/* Main content */}
            <div style={{ flex:1, overflow:"hidden", display:"flex", flexDirection:"column" }}>
              {tab === "home"    && <Home moods={moods} setTab={setTab} isPremium={isPremium} />}
              {tab === "session" && (
                <SessionScreen
                  isPremium={isPremium}
                  sessionsToday={sessionsToday}
                  onSessionComplete={addSession}
                />
              )}
              {tab === "journal" && (
                <JournalScreen
                  isPremium={isPremium}
                  entries={journals}
                  onSave={saveJournal}
                />
              )}
              {tab === "profile" && (
                <ProfileScreen
                  isPremium={isPremium}
                  setIsPremium={setIsPremium}
                  moods={moods}
                />
              )}
            </div>

            <BottomNav tab={tab} setTab={setTab} />
          </>
        )}
      </Phone>
    </>
  );
}
