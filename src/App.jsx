import { useState, useEffect, useCallback, useRef } from "react";

const MODES = {
  focus: { label: "Focus", duration: 25 * 60, color: "#E8453C" },
  short: { label: "Short Break", duration: 5 * 60, color: "#2EC4B6" },
  long: { label: "Long Break", duration: 15 * 60, color: "#7B68EE" },
};

const fmt = (s) => {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};

/* ── Circular Progress Ring ─────────────────────────── */
function Ring({ progress, color, size = 280, stroke = 6 }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - progress);
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.4s ease, stroke 0.6s ease" }} />
    </svg>
  );
}

/* ── Particle Background ──────────────────────────── */
function Particles({ color }) {
  const canvasRef = useRef(null);
  const particles = useRef([]);
  const animRef = useRef();
  const colorRef = useRef(color);
  colorRef.current = color;

  useEffect(() => {
    const cvs = canvasRef.current;
    const ctx = cvs.getContext("2d");
    let w = (cvs.width = window.innerWidth);
    let h = (cvs.height = window.innerHeight);

    const N = 60;
    particles.current = Array.from({ length: N }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 2 + 1, a: Math.random() * 0.25 + 0.05,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const c = colorRef.current;
      particles.current.forEach((p) => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = c + Math.round(p.a * 255).toString(16).padStart(2, "0");
        ctx.fill();
      });
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const dx = particles.current[i].x - particles.current[j].x;
          const dy = particles.current[i].y - particles.current[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(particles.current[i].x, particles.current[i].y);
            ctx.lineTo(particles.current[j].x, particles.current[j].y);
            const alpha = Math.round((1 - dist / 120) * 30).toString(16).padStart(2, "0");
            ctx.strokeStyle = c + alpha;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    const onResize = () => { w = cvs.width = window.innerWidth; h = cvs.height = window.innerHeight; };
    window.addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(animRef.current); window.removeEventListener("resize", onResize); };
  }, []);

  return <canvas ref={canvasRef} style={{ position: "fixed", inset: 0, zIndex: 0 }} />;
}

/* ── Task Item ─────────────────────────────────────── */
function TaskItem({ task, onToggle, onDelete }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
      background: task.done ? "rgba(46,196,182,0.08)" : "rgba(255,255,255,0.04)",
      borderRadius: 10, transition: "all 0.3s ease",
      borderLeft: task.done ? "3px solid #2EC4B6" : "3px solid rgba(255,255,255,0.1)",
    }}>
      <button onClick={() => onToggle(task.id)} style={{
        width: 22, height: 22, borderRadius: 6,
        border: task.done ? "none" : "2px solid rgba(255,255,255,0.2)",
        background: task.done ? "#2EC4B6" : "transparent", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "all 0.2s ease", flexShrink: 0,
      }}>
        {task.done && <span style={{ color: "#0a0a0f", fontSize: 13, fontWeight: 700 }}>✓</span>}
      </button>
      <span style={{
        flex: 1, fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "#ccc",
        textDecoration: task.done ? "line-through" : "none",
        opacity: task.done ? 0.5 : 1, transition: "all 0.3s",
      }}>{task.text}</span>
      <button onClick={() => onDelete(task.id)} style={{
        background: "none", border: "none", color: "rgba(255,255,255,0.2)",
        cursor: "pointer", fontSize: 16, padding: 4, lineHeight: 1, borderRadius: 4,
      }} onMouseOver={e => e.target.style.color = "#E8453C"}
         onMouseOut={e => e.target.style.color = "rgba(255,255,255,0.2)"}>×</button>
    </div>
  );
}

/* ── Main App ──────────────────────────────────────── */
export default function App() {
  const [mode, setMode] = useState("focus");
  const [timeLeft, setTimeLeft] = useState(MODES.focus.duration);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [tasks, setTasks] = useState([
    { id: 1, text: "Review project proposal", done: false },
    { id: 2, text: "Prepare demo slides", done: false },
    { id: 3, text: "Reply to team messages", done: true },
  ]);
  const [newTask, setNewTask] = useState("");
  const intervalRef = useRef(null);

  const cfg = MODES[mode];
  const progress = 1 - timeLeft / cfg.duration;

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            if (mode === "focus") setSessions((s) => s + 1);
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, mode]);

  const switchMode = useCallback((m) => {
    setMode(m); setTimeLeft(MODES[m].duration); setRunning(false);
  }, []);

  const toggleTimer = () => setRunning((r) => !r);
  const resetTimer = () => { setRunning(false); setTimeLeft(cfg.duration); };

  const addTask = () => {
    if (!newTask.trim()) return;
    setTasks((t) => [...t, { id: Date.now(), text: newTask.trim(), done: false }]);
    setNewTask("");
  };
  const toggleTask = (id) => setTasks((t) => t.map((x) => x.id === id ? { ...x, done: !x.done } : x));
  const deleteTask = (id) => setTasks((t) => t.filter((x) => x.id !== id));

  const doneTasks = tasks.filter((t) => t.done).length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=DM+Sans:wght@400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0a0a0f; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.04); } }
        .mode-btn { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: #888; padding: 8px 18px; border-radius: 8px; cursor: pointer; font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 500; transition: all 0.3s ease; }
        .mode-btn:hover { background: rgba(255,255,255,0.08); color: #bbb; }
        .mode-btn.active { color: #fff; border-color: transparent; }
        .ctrl-btn { width: 52px; height: 52px; border-radius: 14px; border: none; cursor: pointer; font-size: 18px; display: flex; align-items: center; justify-content: center; transition: all 0.25s ease; }
        .ctrl-btn:hover { transform: scale(1.08); }
        .ctrl-btn:active { transform: scale(0.96); }
      `}</style>

      <Particles color={cfg.color} />

      <div style={{
        minHeight: "100vh", width: "100%",
        display: "flex", justifyContent: "center", alignItems: "flex-start",
        padding: "40px 20px", position: "relative",
        fontFamily: "'DM Sans', sans-serif",
      }}>
        {/* Ambient glow */}
        <div style={{
          position: "fixed", top: "-30%", left: "50%", transform: "translateX(-50%)",
          width: 600, height: 600, borderRadius: "50%",
          background: `radial-gradient(circle, ${cfg.color}12 0%, transparent 70%)`,
          transition: "background 0.8s ease", pointerEvents: "none", zIndex: 0,
        }} />

        <div style={{
          display: "flex", gap: 32, maxWidth: 840, width: "100%", position: "relative", zIndex: 1,
          flexWrap: "wrap", justifyContent: "center",
          animation: "fadeUp 0.6s ease-out",
        }}>

          {/* ── Left: Timer ─────────────────────── */}
          <div style={{
            flex: "1 1 360px", maxWidth: 420, display: "flex", flexDirection: "column",
            alignItems: "center", gap: 28,
          }}>
            <div style={{ textAlign: "center" }}>
              <h1 style={{
                fontFamily: "'Space Mono', monospace", fontSize: 22, fontWeight: 700,
                color: "#fff", letterSpacing: 3, marginBottom: 4, textTransform: "uppercase",
              }}>Focus Flow</h1>
              <p style={{ fontSize: 12, color: "#555", letterSpacing: 1 }}>DEEP WORK TIMER</p>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              {Object.entries(MODES).map(([key, val]) => (
                <button key={key} className={`mode-btn ${mode === key ? "active" : ""}`}
                  style={mode === key ? { background: val.color + "20", borderColor: val.color + "40" } : {}}
                  onClick={() => switchMode(key)}>{val.label}</button>
              ))}
            </div>

            <div style={{
              position: "relative", width: 280, height: 280,
              animation: running ? "pulse 3s ease-in-out infinite" : "none",
            }}>
              <Ring progress={progress} color={cfg.color} />
              <div style={{
                position: "absolute", inset: 0, display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
              }}>
                <span style={{
                  fontFamily: "'Space Mono', monospace", fontSize: 56, fontWeight: 700,
                  color: "#fff", letterSpacing: 4, lineHeight: 1,
                }}>{fmt(timeLeft)}</span>
                <span style={{
                  fontSize: 11, color: cfg.color, fontWeight: 600, letterSpacing: 2,
                  marginTop: 8, textTransform: "uppercase", opacity: 0.8,
                }}>{running ? "In Progress" : timeLeft === 0 ? "Done!" : "Ready"}</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <button className="ctrl-btn" onClick={resetTimer} style={{
                background: "rgba(255,255,255,0.06)", color: "#888",
              }}>↺</button>
              <button className="ctrl-btn" onClick={toggleTimer} style={{
                width: 64, height: 64, borderRadius: 18,
                background: cfg.color, color: "#fff", fontSize: 20,
                boxShadow: running ? `0 0 30px ${cfg.color}40` : "none",
              }}>{running ? "❚❚" : "▶"}</button>
              <button className="ctrl-btn" onClick={() => {
                setRunning(false);
                const nextMode = mode === "focus" ? "short" : "focus";
                switchMode(nextMode);
              }} style={{
                background: "rgba(255,255,255,0.06)", color: "#888",
              }}>⏭</button>
            </div>

            <div style={{
              display: "flex", gap: 6, alignItems: "center",
              padding: "10px 20px", borderRadius: 10,
              background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)",
            }}>
              {[...Array(4)].map((_, i) => (
                <div key={i} style={{
                  width: 10, height: 10, borderRadius: "50%",
                  background: i < (sessions % 4) ? cfg.color : "rgba(255,255,255,0.1)",
                  transition: "background 0.3s ease",
                }} />
              ))}
              <span style={{ fontSize: 12, color: "#555", marginLeft: 8, fontFamily: "'Space Mono', monospace" }}>
                {sessions} session{sessions !== 1 ? "s" : ""}
              </span>
            </div>
          </div>

          {/* ── Right: Tasks ─────────────────────── */}
          <div style={{
            flex: "1 1 320px", maxWidth: 380,
            background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 16, padding: 24, display: "flex", flexDirection: "column", gap: 18,
            backdropFilter: "blur(20px)",
            animation: "fadeUp 0.6s ease-out 0.15s both",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{
                fontFamily: "'Space Mono', monospace", fontSize: 14, fontWeight: 700,
                color: "#fff", letterSpacing: 2, textTransform: "uppercase",
              }}>Tasks</h2>
              <span style={{ fontSize: 12, color: "#555", fontFamily: "'Space Mono', monospace" }}>
                {doneTasks}/{tasks.length}
              </span>
            </div>

            <div style={{
              height: 3, borderRadius: 2, background: "rgba(255,255,255,0.06)", overflow: "hidden",
            }}>
              <div style={{
                height: "100%", borderRadius: 2,
                width: tasks.length ? `${(doneTasks / tasks.length) * 100}%` : "0%",
                background: `linear-gradient(90deg, ${cfg.color}, #2EC4B6)`,
                transition: "width 0.4s ease",
              }} />
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <input value={newTask} onChange={(e) => setNewTask(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTask()}
                placeholder="Add a task..."
                style={{
                  flex: 1, padding: "10px 14px", borderRadius: 10,
                  background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                  color: "#ddd", fontSize: 13, fontFamily: "'DM Sans', sans-serif",
                  outline: "none", transition: "border-color 0.2s",
                }}
                onFocus={(e) => e.target.style.borderColor = cfg.color + "60"}
                onBlur={(e) => e.target.style.borderColor = "rgba(255,255,255,0.08)"}
              />
              <button onClick={addTask} style={{
                width: 40, height: 40, borderRadius: 10, border: "none",
                background: cfg.color, color: "#fff", fontSize: 18,
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                transition: "transform 0.2s",
              }} onMouseOver={e => e.target.style.transform = "scale(1.08)"}
                 onMouseOut={e => e.target.style.transform = "scale(1)"}>+</button>
            </div>

            <div style={{
              display: "flex", flexDirection: "column", gap: 8,
              overflowY: "auto", maxHeight: 280, paddingRight: 4,
            }}>
              {tasks.length === 0 && (
                <p style={{ color: "#444", fontSize: 13, textAlign: "center", padding: 20 }}>
                  No tasks yet — add one above
                </p>
              )}
              {tasks.map((task) => (
                <TaskItem key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} />
              ))}
            </div>

            <div style={{
              marginTop: "auto", display: "grid", gridTemplateColumns: "1fr 1fr",
              gap: 10, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.05)",
            }}>
              <div style={{
                padding: "12px 14px", borderRadius: 10,
                background: "rgba(232,69,60,0.06)", textAlign: "center",
              }}>
                <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 22, color: "#E8453C", fontWeight: 700 }}>
                  {sessions * 25}
                </div>
                <div style={{ fontSize: 10, color: "#666", letterSpacing: 1, marginTop: 2, textTransform: "uppercase" }}>
                  Minutes
                </div>
              </div>
              <div style={{
                padding: "12px 14px", borderRadius: 10,
                background: "rgba(46,196,182,0.06)", textAlign: "center",
              }}>
                <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 22, color: "#2EC4B6", fontWeight: 700 }}>
                  {doneTasks}
                </div>
                <div style={{ fontSize: 10, color: "#666", letterSpacing: 1, marginTop: 2, textTransform: "uppercase" }}>
                  Completed
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
