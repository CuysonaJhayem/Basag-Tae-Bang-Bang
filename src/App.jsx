import { useState, useEffect, useRef, useCallback } from "react";
import { FRIENDS, LOGO_IMG } from "./friends.js";

// ─── Constants ──────────────────────────────────────────────
const GAME_WIDTH  = 390;
const GAME_HEIGHT = 700;
const BASE_SIZE   = 72;   // normal target size
const BOSS_SIZE   = 140;  // BOSS target size
const MAX_LIVES   = 3;
const BOSS_EVERY  = 200;  // spawn boss every N points

// Funny taunts (appear on screen while playing)
const TAUNTS = [
  "Come on, come on! You missed again!",
  "Ha! You can't hit me! 😏",
  "Get a better job! 😂",
  "Whatever, dude! 🤣",
  "Thanks for the poop! 💩",
  "So pathetic! 😭",
  "This round's mine! ✌️",
  "What are you doing? HAHA",
  "Still on wave 1 and tired already? 😂",
];

// Roast lines per miss (escaped face)
const MISS_ROASTS = [
  "ESCAPED! 💨",
  "Run run! 🏃",
  "FREE PASS! 😂",
  "You couldn't catch up! 🤡",
  "PATHETIC! You let it go! 😤",
];

// Emoji splash effects
const SPLATS = ["💩", "💥", "🤣", "😂", "☠️", "🤮", "💢"];

// Wheel slice colors
const WHEEL_COLORS = ["#ff2d78", "#ff9900", "#00ff88", "#00bfff", "#ffe600"];

function randomBetween(a, b) { return a + Math.random() * (b - a); }

let idCounter = 0;
function makeTarget(friend, speedMult, isBoss = false) {
  const size = isBoss ? BOSS_SIZE : BASE_SIZE;
  return {
    id: idCounter++,
    x: randomBetween(20, GAME_WIDTH - size - 20),
    y: -size - 10,
    vy: isBoss ? 1.8 : randomBetween(2.2, 3.8) * speedMult,
    friend,
    isBoss,
    bossHitsLeft: isBoss ? 3 : 1,   // boss needs 3 taps
    size,
    hit: false,
    splat: false,
    splatTimer: 0,
    wobble: 0,
  };
}

// ─── SpinWheel Component ────────────────────────────────────
function SpinWheel({ onResult }) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning]   = useState(false);
  const [winner, setWinner]       = useState(null);
  const [countdown, setCountdown] = useState(null);
  const revealTextRef = useRef(
    TAUNTS[Math.floor(Math.random() * TAUNTS.length)]
  );

  const spin = () => {
    if (spinning || winner) return;
    setSpinning(true);

    const totalSlices = FRIENDS.length;
    const sliceDeg    = 360 / totalSlices;

    // Pick a random winner slice
    const winnerIdx   = Math.floor(Math.random() * totalSlices);
    // The wheel pointer is at the TOP (270° in SVG, i.e. 12 o'clock).
    // Slice i occupies [ i*sliceDeg, (i+1)*sliceDeg ) starting from 0° (3 o'clock).
    // We want the middle of winnerIdx's slice to land at the top (−90° relative to 3 o'clock).
    // Offset = 270 − (winnerIdx * sliceDeg + sliceDeg/2)
    const finalAngle  = 5 * 360 + (270 - (winnerIdx * sliceDeg + sliceDeg / 2));

    setRotation(finalAngle);

    // Spin takes 4 s (CSS transition), then reveal
    setTimeout(() => {
      setSpinning(false);
      const chosen = FRIENDS[winnerIdx];
      setWinner(chosen);

      let count = 3;
      setCountdown(count);
      const iv = setInterval(() => {
        count--;
        if (count <= 0) {
          clearInterval(iv);
          onResult(chosen);
        } else {
          setCountdown(count);
        }
      }, 1000);
    }, 4200);
  };

  const sliceDeg = 360 / FRIENDS.length;

  const slicePath = (i) => {
    const cx = 130, cy = 130, r = 123;
    const a1 = ((i * sliceDeg) - 90) * Math.PI / 180;
    const a2 = (((i + 1) * sliceDeg) - 90) * Math.PI / 180;
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
    const large = sliceDeg > 180 ? 1 : 0;
    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
  };

  const labelPos = (i) => {
    const cx = 130, cy = 130;
    const mid = ((i + 0.5) * sliceDeg - 90) * Math.PI / 180;
    return { x: cx + 74 * Math.cos(mid), y: cy + 74 * Math.sin(mid), angle: (i + 0.5) * sliceDeg - 90 };
  };

  return (
    <div style={{
      position: "absolute", inset: 0,
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      gap: 18, padding: 20,
      background: "linear-gradient(160deg, #1a0a2e 0%, #0d1b2a 40%, #0a1a0a 100%)",
    }}>
      <div style={{ color: "#ffe600", fontSize: 30, textShadow: "0 0 20px #ff9900", textAlign: "center", lineHeight: 1.2 }}>
        🎡 SPIN THE WHEEL!
      </div>
      <div style={{ color: "#ccc", fontSize: 14, fontFamily: "sans-serif", textAlign: "center" }}>
        Who gets the <span style={{ color: "#ff2d78" }}>💩 TAE</span> tonight?
      </div>

      {/* Wheel container */}
      <div style={{ position: "relative", width: 280, height: 280 }}>
        {/* Pointer ▼ */}
        <div style={{
          position: "absolute", top: -20, left: "50%",
          transform: "translateX(-50%)",
          fontSize: 28, color: "#ffe600",
          textShadow: "0 0 10px #ffe600",
          zIndex: 10,
        }}>▼</div>

        {/* Spinning disc */}
        <div style={{
          width: 280, height: 280, borderRadius: "50%",
          border: "5px solid #ffe600",
          boxShadow: "0 0 30px #ffe60088",
          transform: `rotate(${rotation}deg)`,
          transition: spinning
            ? "transform 4s cubic-bezier(0.17, 0.67, 0.08, 0.99)"
            : "none",
          position: "relative",
        }}>
          <svg width="260" height="260" viewBox="0 0 260 260" style={{ position: "absolute", top: 10, left: 10 }}>
            {FRIENDS.map((f, i) => {
              const { x, y, angle } = labelPos(i);
              return (
                <g key={f.name}>
                  <path d={slicePath(i)} fill={WHEEL_COLORS[i % WHEEL_COLORS.length]} stroke="#111" strokeWidth="1.5" />
                  <text
                    x={x} y={y}
                    textAnchor="middle" dominantBaseline="middle"
                    fill="#fff" fontSize="12" fontWeight="bold"
                    fontFamily="sans-serif"
                    transform={`rotate(${angle + 90}, ${x}, ${y})`}
                  >{f.name}</text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Hub */}
        <div style={{
          position: "absolute", top: "50%", left: "50%",
          transform: "translate(-50%, -50%)",
          width: 40, height: 40, borderRadius: "50%",
          background: "#ffe600",
          boxShadow: "0 0 16px #ffe600",
          zIndex: 5, fontSize: 20,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>💩</div>
      </div>

      {/* Winner card */}
      {winner && (
        <div style={{
          background: "#00000099",
          border: `3px solid ${FRIENDS.find(f => f.name === winner.name)?.color || "#ffe600"}`,
          borderRadius: 20, padding: "16px 28px", textAlign: "center",
          animation: "pulse 0.6s infinite",
        }}>
          <div style={{ color: "#fff", fontSize: 15, fontFamily: "sans-serif" }}>
            🎯 The victim:
          </div>
          <div style={{ color: "#ffe600", fontSize: 32, fontWeight: "bold", letterSpacing: 1 }}>
            {winner.name} 😂
          </div>
          <div style={{ color: "#aaa", fontSize: 13, fontFamily: "sans-serif", marginTop: 4 }}>
            {revealTextRef.current}
          </div>
          {countdown !== null && (
            <div style={{
              color: "#ff2d78", fontSize: 48,
              textShadow: "0 0 20px #ff2d78",
              marginTop: 6, fontWeight: "bold",
            }}>{countdown}</div>
          )}
        </div>
      )}

      {/* Spin button */}
      {!spinning && !winner && (
        <button onClick={spin} style={{
          background: "linear-gradient(135deg, #ff2d78, #ff9900)",
          border: "none", color: "#fff",
          fontSize: 24, fontFamily: "'Impact','Arial Black',sans-serif",
          padding: "14px 52px", borderRadius: 50,
          cursor: "pointer",
          boxShadow: "0 0 24px #ff2d78aa",
          letterSpacing: 2,
        }}>🎡 SPIN!</button>
      )}

      {spinning && !winner && (
        <div style={{ color: "#ffe600", fontSize: 18, fontFamily: "sans-serif", animation: "pulse 0.5s infinite" }}>
          Spinning... 🤣
        </div>
      )}
    </div>
  );
}

// ─── Reveal Screen ───────────────────────────────────────────
function RevealScreen({ friend, onDone }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setTick(t => t + 1), 120);
    return () => clearInterval(iv);
  }, []);

  const shake = tick % 2 === 0 ? -4 : 4;

  return (
    <div style={{
      position: "absolute", inset: 0,
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      gap: 20, padding: 24,
      background: "linear-gradient(160deg, #1a0010 0%, #0a0a1e 100%)",
    }}>
      <div style={{ color: "#ff2d78", fontSize: 28, textAlign: "center", textShadow: "0 0 20px #ff2d78" }}>
        ☠️ YOU'VE BEEN CHOSEN!
      </div>
      <div style={{
        width: 160, height: 160, borderRadius: "50%",
        border: `5px solid ${friend.color}`,
        overflow: "hidden",
        boxShadow: `0 0 40px ${friend.color}88`,
        transform: `translateX(${shake}px)`,
      }}>
        <img src={friend.img} alt={friend.name}
          style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      <div style={{ textAlign: "center" }}>
        <div style={{ color: "#ffe600", fontSize: 38, fontWeight: "bold", letterSpacing: 1 }}>
          {friend.name}
        </div>
        <div style={{ color: "#aaa", fontSize: 15, fontFamily: "sans-serif", marginTop: 6 }}>
          Everyone's gonna target you! 😂💩
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, fontSize: 36 }}>
        {"💩💥💩💥💩".split("").map((c, i) => (
          <span key={i} style={{ animation: `pop 0.6s ${i * 0.12}s both` }}>{c}</span>
        ))}
      </div>
      <button onClick={onDone} style={{
        background: "linear-gradient(135deg, #ff2d78, #ff9900)",
        border: "none", color: "#fff",
        fontSize: 22, fontFamily: "'Impact','Arial Black',sans-serif",
        padding: "14px 48px", borderRadius: 50,
        cursor: "pointer",
        boxShadow: "0 0 24px #ff2d78aa",
        letterSpacing: 2,
        marginTop: 8,
      }}>💩 LET'S GO!</button>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────
export default function App() {
  const [phase, setPhase]           = useState("menu");
  const [score, setScore]           = useState(0);
  const [lives, setLives]           = useState(MAX_LIVES);
  const [targets, setTargets]       = useState([]);
  const [effects, setEffects]       = useState([]);
  const [hiScore, setHiScore]       = useState(0);
  const [wave, setWave]             = useState(1);
  const [taunt, setTaunt]           = useState(null);
  const [missText, setMissText]     = useState(null);
  const [bossActive, setBossActive] = useState(false);
  const [victim, setVictim]         = useState(null);   // the spin wheel winner
  const [totalHits, setTotalHits]   = useState(0);      // how many times victim got tae'd

  const frameRef        = useRef();
  const lastSpawnRef    = useRef(0);
  const tickRef         = useRef(0);
  const scoreRef        = useRef(0);
  const livesRef        = useRef(MAX_LIVES);
  const waveRef         = useRef(1);
  const targetsRef      = useRef([]);
  const phaseRef        = useRef("menu");
  const bossThreshRef   = useRef(BOSS_EVERY);
  const bossActiveRef   = useRef(false);
  const totalHitsRef    = useRef(0);
  const tauntTimerRef   = useRef(null);

  const spawnInterval = () => Math.max(800, 2000 - waveRef.current * 110);
  const speedMult     = () => 1 + (waveRef.current - 1) * 0.18;

  // ── Taunt ticker ──────────────────────────────────────
  const showTaunt = useCallback(() => {
    const msg = TAUNTS[Math.floor(Math.random() * TAUNTS.length)];
    setTaunt(msg);
    clearTimeout(tauntTimerRef.current);
    tauntTimerRef.current = setTimeout(() => setTaunt(null), 2200);
  }, []);

  // ── Game loop ─────────────────────────────────────────
  const tick = useCallback((victimFriend) => {
    if (phaseRef.current !== "playing") return;
    tickRef.current++;
    const now = Date.now();

    // Show taunt every ~400 ticks
    if (tickRef.current % 420 === 0) showTaunt();

    // Spawn target
    if (now - lastSpawnRef.current > spawnInterval()) {
      lastSpawnRef.current = now;

      // Boss round?
      const spawnBoss = scoreRef.current >= bossThreshRef.current && !bossActiveRef.current;
      if (spawnBoss) {
        bossThreshRef.current += BOSS_EVERY;
        bossActiveRef.current = true;
        setBossActive(true);
      }
      const newTarget = makeTarget(victimFriend, speedMult(), spawnBoss);
      targetsRef.current = [...targetsRef.current, newTarget];
    }

    let lostLife = false;

    const next = targetsRef.current
      .map(t => {
        if (t.splat) return { ...t, splatTimer: t.splatTimer + 1 };
        const ny = t.y + t.vy;
        if (ny > GAME_HEIGHT + 10) {
          lostLife = true;
          if (t.isBoss) { bossActiveRef.current = false; setBossActive(false); }
          // Show miss roast
          const roast = MISS_ROASTS[Math.floor(Math.random() * MISS_ROASTS.length)];
          setMissText(roast);
          setTimeout(() => setMissText(null), 1500);
          return null;
        }
        return { ...t, y: ny, wobble: Math.sin(tickRef.current * 0.12 + t.id) * 6 };
      })
      .filter(Boolean)
      .filter(t => !(t.splat && t.splatTimer > 22));

    targetsRef.current = next;

    if (lostLife) {
      livesRef.current = Math.max(0, livesRef.current - 1);
      setLives(livesRef.current);
      if (livesRef.current <= 0) {
        phaseRef.current = "gameover";
        setPhase("gameover");
        setHiScore(h => Math.max(h, scoreRef.current));
        setTotalHits(totalHitsRef.current);
        return;
      }
    }

    const newWave = Math.floor(scoreRef.current / 150) + 1;
    if (newWave !== waveRef.current) { waveRef.current = newWave; setWave(newWave); }

    setTargets([...targetsRef.current]);
    frameRef.current = requestAnimationFrame(() => tick(victimFriend));
  }, [showTaunt]);

  // ── Start game (called after reveal) ─────────────────
  const startGame = useCallback((chosenFriend) => {
    cancelAnimationFrame(frameRef.current);
    idCounter         = 0;
    scoreRef.current  = 0;
    livesRef.current  = MAX_LIVES;
    waveRef.current   = 1;
    targetsRef.current = [];
    lastSpawnRef.current = Date.now();
    tickRef.current   = 0;
    bossThreshRef.current = BOSS_EVERY;
    bossActiveRef.current = false;
    totalHitsRef.current  = 0;
    setScore(0);
    setLives(MAX_LIVES);
    setWave(1);
    setTargets([]);
    setEffects([]);
    setBossActive(false);
    setTaunt(null);
    setMissText(null);
    setTotalHits(0);
    phaseRef.current = "playing";
    setPhase("playing");
    frameRef.current = requestAnimationFrame(() => tick(chosenFriend));
  }, [tick]);

  useEffect(() => () => {
    cancelAnimationFrame(frameRef.current);
    clearTimeout(tauntTimerRef.current);
  }, []);

  // ── Tap handler ───────────────────────────────────────
  const handleTap = useCallback((e) => {
    if (phaseRef.current !== "playing") return;
    const rect  = e.currentTarget.getBoundingClientRect();
    const scaleX = GAME_WIDTH  / rect.width;
    const scaleY = GAME_HEIGHT / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top)  * scaleY;

    let didHit = false;

    targetsRef.current = targetsRef.current.map(t => {
      if (t.splat || t.hit) return t;
      const tx   = t.x + t.size / 2 + t.wobble;
      const ty   = t.y + t.size / 2;
      const dist = Math.hypot(cx - tx, cy - ty);
      if (dist < t.size / 1.5) {
        didHit = true;
        const newHitsLeft = t.bossHitsLeft - 1;
        const pts = t.isBoss ? (newHitsLeft <= 0 ? 50 : 15) : 10;
        scoreRef.current += pts;
        setScore(scoreRef.current);

        if (newHitsLeft > 0) {
          // Boss still alive, flash it
          const eid = Date.now() + Math.random();
          setEffects(ef => [...ef, { id: eid, x: tx, y: ty, emoji: "💥", pts }]);
          setTimeout(() => setEffects(ef => ef.filter(e => e.id !== eid)), 600);
          return { ...t, bossHitsLeft: newHitsLeft };
        }

        // Fully hit
        totalHitsRef.current++;
        const splatEmoji = SPLATS[Math.floor(Math.random() * SPLATS.length)];
        const eid = Date.now() + Math.random();
        setEffects(ef => [...ef, { id: eid, x: tx, y: ty, emoji: splatEmoji, pts }]);
        setTimeout(() => setEffects(ef => ef.filter(e => e.id !== eid)), 700);

        if (t.isBoss) { bossActiveRef.current = false; setBossActive(false); }
        return { ...t, hit: true, splat: true, splatTimer: 0 };
      }
      return t;
    });
    if (didHit) setTargets([...targetsRef.current]);
  }, []);

  // ── Back to menu ──────────────────────────────────────
  const goMenu = () => {
    cancelAnimationFrame(frameRef.current);
    phaseRef.current = "menu";
    setPhase("menu");
    setVictim(null);
  };

  // ── Helpers ───────────────────────────────────────────
  const heartRow = Array.from({ length: MAX_LIVES }, (_, i) => i < lives ? "❤️" : "🖤");
  const roastGameOver = () => {
    if (totalHits === 0) return `You didn't hit even once! 😭`;
    if (totalHits < 5)  return `${totalHits} hits only? Pathetic! 😤`;
    if (totalHits < 15) return `${totalHits} hits! Not bad, okay! 😂`;
    return `${totalHits} hits! ABSOLUTELY NASTY! 🏆💩`;
  };

  // ═══════════════════════════════════════════════════════
  return (
    <div style={{
      width: "100vw", height: "100vh",
      background: "#0a0a0f",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "'Impact', 'Arial Black', cursive",
      overflow: "hidden",
      userSelect: "none",
      touchAction: "manipulation",
    }}>
      <div style={{
        width: GAME_WIDTH, height: GAME_HEIGHT,
        position: "relative", overflow: "hidden",
        maxWidth: "100vw", maxHeight: "100vh",
        background: "linear-gradient(160deg, #1a0a2e 0%, #0d1b2a 40%, #0a1a0a 100%)",
        border: "3px solid #ff2d78",
        boxShadow: "0 0 40px #ff2d7888, inset 0 0 60px #00000088",
      }}>

        {/* BG grid */}
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: "linear-gradient(#ff2d7811 1px,transparent 1px),linear-gradient(90deg,#ff2d7811 1px,transparent 1px)",
          backgroundSize: "40px 40px", pointerEvents: "none",
        }} />

        {/* ===== MENU ===== */}
        {phase === "menu" && (
          <div style={{
            position: "absolute", inset: 0,
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            gap: 22, padding: 20,
          }}>
            <img src={LOGO_IMG} alt="logo" style={{
              width: 90, height: 90, borderRadius: 16,
              border: "3px solid #ffe600", boxShadow: "0 0 18px #ffe60088",
              objectFit: "cover",
            }} />
            <div style={{
              fontSize: 50, lineHeight: 1.1, textAlign: "center",
              color: "#ffe600",
              textShadow: "0 0 20px #ff9900, 4px 4px 0 #ff2d78",
              letterSpacing: 2,
            }}>
              💩 BASAG TAE<br />BANG BANG! 💥
            </div>
            <div style={{ color: "#aaa", fontSize: 15, textAlign: "center", lineHeight: 1.6, fontFamily: "sans-serif" }}>
              Spin the wheel → <span style={{ color: "#ff2d78" }}>pick the victim</span><br />
              Then <span style={{ color: "#ffe600" }}>throw 💩 poop at them!</span>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
              {FRIENDS.map(f => (
                <div key={f.name} style={{ textAlign: "center" }}>
                  <div style={{
                    width: 54, height: 54, borderRadius: "50%",
                    border: `3px solid ${f.color}`,
                    overflow: "hidden",
                    boxShadow: `0 0 12px ${f.color}aa`,
                  }}>
                    <img src={f.img} alt={f.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                  <div style={{ color: "#ffe600", fontSize: 12, marginTop: 4, fontFamily: "sans-serif" }}>{f.name}</div>
                </div>
              ))}
            </div>
            <button
              onClick={() => setPhase("spinning")}
              style={{
                background: "linear-gradient(135deg, #ff2d78, #ff9900)",
                border: "none", color: "#fff",
                fontSize: 24, fontFamily: "inherit",
                padding: "14px 48px", borderRadius: 50,
                cursor: "pointer",
                boxShadow: "0 0 24px #ff2d78aa",
                letterSpacing: 2,
                animation: "pulse 1.2s infinite",
              }}>🎡 PLAY NOW!</button>
            {hiScore > 0 && (
              <div style={{ color: "#ffe600", fontSize: 18 }}>🏆 Hi-Score: {hiScore}</div>
            )}
          </div>
        )}

        {/* ===== SPIN WHEEL ===== */}
        {phase === "spinning" && (
          <SpinWheel
            onResult={(chosen) => {
              setVictim(chosen);
              setPhase("reveal");
            }}
          />
        )}

        {/* ===== REVEAL ===== */}
        {phase === "reveal" && victim && (
          <RevealScreen
            friend={victim}
            onDone={() => startGame(victim)}
          />
        )}

        {/* ===== PLAYING ===== */}
        {phase === "playing" && (
          <>
            {/* HUD */}
            <div style={{
              position: "absolute", top: 0, left: 0, right: 0,
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "10px 16px",
              background: "linear-gradient(180deg,#00000099 0%,transparent 100%)",
              zIndex: 10,
            }}>
              <div style={{ color: "#ffe600", fontSize: 22, textShadow: "0 0 10px #ff9900" }}>
                💩 {score}
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ color: "#ff2d78", fontSize: 13, fontFamily: "sans-serif" }}>Wave {wave}</div>
                {bossActive && (
                  <div style={{ color: "#ff2d78", fontSize: 11, animation: "pulse 0.4s infinite", fontFamily: "sans-serif" }}>
                    👹 BOSS!
                  </div>
                )}
              </div>
              <div style={{ fontSize: 18 }}>{heartRow.join(" ")}</div>
            </div>

            {/* Victim label */}
            {victim && (
              <div style={{
                position: "absolute", bottom: 12, left: "50%",
                transform: "translateX(-50%)",
                background: "#00000099",
                border: `1.5px solid ${victim.color}`,
                borderRadius: 20, padding: "4px 16px",
                color: victim.color, fontSize: 13, fontFamily: "sans-serif",
                zIndex: 10, whiteSpace: "nowrap",
              }}>
                🎯 Target: <strong>{victim.name}</strong>
              </div>
            )}

            {/* Taunt overlay */}
            {taunt && (
              <div style={{
                position: "absolute", top: 60, left: "50%",
                transform: "translateX(-50%)",
                background: "#ff2d78cc",
                borderRadius: 12, padding: "6px 18px",
                color: "#fff", fontSize: 14, fontFamily: "sans-serif",
                zIndex: 20, whiteSpace: "nowrap",
                animation: "pop 0.3s both",
                textAlign: "center",
              }}>{taunt}</div>
            )}

            {/* Miss text */}
            {missText && (
              <div style={{
                position: "absolute", bottom: 80, left: "50%",
                transform: "translateX(-50%)",
                background: "#ff990099",
                borderRadius: 12, padding: "6px 18px",
                color: "#fff", fontSize: 14, fontFamily: "sans-serif",
                zIndex: 20, whiteSpace: "nowrap",
                animation: "pop 0.3s both",
              }}>{missText}</div>
            )}

            {/* Game canvas */}
            <div
              style={{ position: "absolute", inset: 0, cursor: "crosshair" }}
              onClick={handleTap}
            >
              {targets.map(t => (
                <div key={t.id} style={{
                  position: "absolute",
                  left: t.x + t.wobble,
                  top: t.y,
                  width: t.size,
                  height: t.size + 24,
                }}>
                  {/* Poop emoji (below face) */}
                  <div style={{
                    position: "absolute", bottom: 0, left: "50%",
                    transform: "translateX(-50%)",
                    fontSize: t.isBoss ? 80 : 52, lineHeight: 1,
                    filter: t.splat ? "grayscale(1)" : "none",
                    opacity: t.splat ? 0.35 : 1,
                    transition: "opacity 0.2s",
                  }}>💩</div>

                  {/* Face (above poop) */}
                  {!t.splat && (
                    <div style={{
                      position: "absolute", top: 0, left: "50%",
                      transform: "translateX(-50%)",
                      width: t.size - (t.isBoss ? 10 : 20),
                      height: t.size - (t.isBoss ? 10 : 20),
                      borderRadius: "50%",
                      overflow: "hidden",
                      border: t.isBoss
                        ? `4px solid #ff2d78`
                        : `2.5px solid ${victim?.color || "#ffe600"}`,
                      boxShadow: t.isBoss
                        ? "0 0 20px #ff2d7888"
                        : `0 0 10px ${victim?.color || "#ffe600"}99`,
                    }}>
                      <img
                        src={t.friend.img}
                        alt={t.friend.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    </div>
                  )}

                  {/* Boss HP pips */}
                  {t.isBoss && !t.splat && (
                    <div style={{
                      position: "absolute", top: -18, left: "50%",
                      transform: "translateX(-50%)",
                      display: "flex", gap: 4,
                    }}>
                      {Array.from({ length: 3 }, (_, i) => (
                        <div key={i} style={{
                          width: 10, height: 10, borderRadius: "50%",
                          background: i < t.bossHitsLeft ? "#ff2d78" : "#444",
                          boxShadow: i < t.bossHitsLeft ? "0 0 6px #ff2d78" : "none",
                        }} />
                      ))}
                    </div>
                  )}

                  {/* Boss label */}
                  {t.isBoss && !t.splat && (
                    <div style={{
                      position: "absolute", top: t.size - 8, left: "50%",
                      transform: "translateX(-50%)",
                      color: "#ff2d78", fontSize: 12, whiteSpace: "nowrap",
                      fontFamily: "sans-serif", animation: "pulse 0.5s infinite",
                    }}>👹 BOSS +50</div>
                  )}

                  {/* Splat flash */}
                  {t.splat && (
                    <div style={{
                      position: "absolute", top: -10, left: "50%",
                      transform: `translateX(-50%) scale(${1 + t.splatTimer * 0.05})`,
                      fontSize: t.isBoss ? 60 : 36,
                      opacity: Math.max(0, 1 - t.splatTimer / 22),
                    }}>💥</div>
                  )}

                  {/* Name tag */}
                  {!t.splat && !t.isBoss && (
                    <div style={{
                      position: "absolute", top: t.size - 14, left: "50%",
                      transform: "translateX(-50%)",
                      color: "#ffe600", fontSize: 10, whiteSpace: "nowrap",
                      background: "#00000099", borderRadius: 6, padding: "1px 5px",
                      fontFamily: "sans-serif",
                    }}>{t.friend.name}</div>
                  )}
                </div>
              ))}

              {/* Hit effects */}
              {effects.map(ef => (
                <div key={ef.id} style={{
                  position: "absolute",
                  left: ef.x - 24, top: ef.y - 24,
                  zIndex: 20, pointerEvents: "none",
                }}>
                  <div style={{ fontSize: 42, animation: "pop 0.6s forwards" }}>{ef.emoji}</div>
                  {ef.pts && (
                    <div style={{
                      color: "#ffe600", fontSize: 18, fontWeight: "bold",
                      fontFamily: "sans-serif", textAlign: "center",
                      animation: "floatUp 0.7s forwards",
                    }}>+{ef.pts}</div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {/* ===== GAME OVER ===== */}
        {phase === "gameover" && victim && (
          <div style={{
            position: "absolute", inset: 0,
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            gap: 16, padding: 24,
            background: "linear-gradient(160deg,#1a0010cc,#0a0a1ecc)",
          }}>
            <div style={{ fontSize: 56 }}>😵</div>
            <div style={{
              color: "#ff2d78", fontSize: 36,
              textShadow: "0 0 20px #ff2d78", textAlign: "center",
            }}>
              GAME OVER!
            </div>
            <div style={{ color: "#ffe600", fontSize: 24 }}>Score: {score}</div>
            {score >= hiScore && score > 0 && (
              <div style={{ color: "#00ff88", fontSize: 20, animation: "pulse 1s infinite" }}>
                🏆 NEW HI-SCORE!
              </div>
            )}
            {score < hiScore && (
              <div style={{ color: "#aaa", fontSize: 16, fontFamily: "sans-serif" }}>
                🏆 Best: {hiScore}
              </div>
            )}

            {/* Victim summary card */}
            <div style={{
              background: "#00000099",
              border: `2px solid ${victim.color}`,
              borderRadius: 16, padding: "12px 20px",
              textAlign: "center",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{
                  width: 54, height: 54, borderRadius: "50%",
                  overflow: "hidden", border: `3px solid ${victim.color}`,
                }}>
                  <img src={victim.img} alt={victim.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
                <div style={{ textAlign: "left" }}>
                  <div style={{ color: "#ffe600", fontSize: 18 }}>{victim.name}</div>
                  <div style={{ color: "#fff", fontSize: 13, fontFamily: "sans-serif" }}>
                    💩 Hit {totalHits} times!
                  </div>
                </div>
              </div>
              <div style={{ color: "#aaa", fontSize: 12, fontFamily: "sans-serif", marginTop: 8 }}>
                {roastGameOver()}
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginTop: 4 }}>
              <button onClick={() => startGame(victim)} style={{
                background: "linear-gradient(135deg,#ff2d78,#ff9900)",
                border: "none", color: "#fff",
                fontSize: 20, fontFamily: "inherit",
                padding: "12px 28px", borderRadius: 50,
                cursor: "pointer", boxShadow: "0 0 18px #ff2d7888",
              }}>🔄 Retry!</button>
              <button onClick={() => { setPhase("spinning"); setVictim(null); }} style={{
                background: "linear-gradient(135deg,#00bfff,#00ff88)",
                border: "none", color: "#111",
                fontSize: 20, fontFamily: "inherit",
                padding: "12px 28px", borderRadius: 50,
                cursor: "pointer", boxShadow: "0 0 18px #00ff8888",
              }}>🎡 New Game!</button>
              <button onClick={goMenu} style={{
                background: "transparent",
                border: "2px solid #ff2d78", color: "#ff2d78",
                fontSize: 20, fontFamily: "inherit",
                padding: "12px 28px", borderRadius: 50,
                cursor: "pointer",
              }}>🏠 Menu</button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse   { 0%,100%{transform:scale(1)}     50%{transform:scale(1.07)} }
        @keyframes pop     { 0%{transform:scale(0.3);opacity:1} 70%{transform:scale(1.4);opacity:0.8} 100%{transform:scale(1.8);opacity:0} }
        @keyframes floatUp { 0%{transform:translateY(0);opacity:1} 100%{transform:translateY(-50px);opacity:0} }
      `}</style>
    </div>
  );
}
