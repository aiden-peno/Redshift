import { useState, useEffect, useRef } from "react";

function wavelengthToRGB(wl) {
  let r, g, b;
  if (wl >= 380 && wl < 440) { r = -(wl - 440) / 60; g = 0; b = 1; }
  else if (wl >= 440 && wl < 490) { r = 0; g = (wl - 440) / 50; b = 1; }
  else if (wl >= 490 && wl < 510) { r = 0; g = 1; b = -(wl - 510) / 20; }
  else if (wl >= 510 && wl < 580) { r = (wl - 510) / 70; g = 1; b = 0; }
  else if (wl >= 580 && wl < 645) { r = 1; g = -(wl - 645) / 65; b = 0; }
  else if (wl >= 645 && wl <= 780) { r = 1; g = 0; b = 0; }
  else { r = 0.3; g = 0; b = 0.5; }
  let alpha = 1;
  if (wl < 420) alpha = 0.3 + 0.7 * (wl - 380) / 40;
  else if (wl > 700) alpha = 0.3 + 0.7 * (780 - wl) / 80;
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255), a: alpha };
}

function toCSS({ r, g, b, a = 1 }) {
  return `rgba(${r},${g},${b},${a})`;
}

// ── BIG STRETCH WAVE ─────────────────────────────────────────────────────────
function StretchWave({ expansion }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const tRef = useRef(0);
  const expansionRef = useRef(expansion);
  expansionRef.current = expansion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 660, H = 190;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const draw = () => {
      tRef.current += 0.008;
      const t = tRef.current;
      const exp = expansionRef.current;
      ctx.clearRect(0, 0, W, H);

      const baseWl = 480;
      const observedWl = Math.min(780, baseWl * exp);
      const col = wavelengthToRGB(observedWl);
      const baseCol = wavelengthToRGB(baseWl);

      const amplitude = 52;
      const cy = H / 2 - 14;
      const margin = 30;
      const availW = W - margin * 2;
      const baseCycles = 3;
      const cycles = baseCycles / exp;
      const waveLen = availW / cycles;
      const baseWaveLen = availW / baseCycles;

      // Reference (emitted) wave — dashed, faint
      ctx.beginPath();
      ctx.setLineDash([4, 7]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = toCSS({ ...baseCol, a: 0.22 });
      for (let x = 0; x <= availW; x++) {
        const y = cy + amplitude * 0.75 * Math.sin(((x - t * 52) / baseWaveLen) * Math.PI * 2);
        x === 0 ? ctx.moveTo(margin + x, y) : ctx.lineTo(margin + x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Observed wave — glow layers
      for (let glow = 3; glow >= 0; glow--) {
        ctx.beginPath();
        ctx.lineWidth = glow === 0 ? 3.5 : glow * 8;
        ctx.strokeStyle = toCSS({ ...col, a: glow === 0 ? col.a : 0.045 / glow });
        for (let x = 0; x <= availW; x++) {
          const y = cy + amplitude * Math.sin(((x - t * 52) / waveLen) * Math.PI * 2);
          x === 0 ? ctx.moveTo(margin + x, y) : ctx.lineTo(margin + x, y);
        }
        ctx.stroke();
      }

      // Wavelength bracket — fixed at centre of canvas
      const bStart = margin + (availW / 2) - waveLen / 2;
      const bEnd = bStart + waveLen;
      const bY = cy + amplitude + 26;
      const tickH = 9;

      if (bEnd < W - 4 && bStart > 0) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = toCSS({ ...col, a: 0.8 });

        // Bracket line
        ctx.beginPath();
        ctx.moveTo(bStart, bY);
        ctx.lineTo(bEnd, bY);
        ctx.stroke();

        // Ticks
        [bStart, bEnd].forEach(bx => {
          ctx.beginPath();
          ctx.moveTo(bx, bY - tickH / 2);
          ctx.lineTo(bx, bY + tickH / 2);
          ctx.stroke();
        });

        // Arrowheads
        ctx.beginPath();
        ctx.moveTo(bStart, bY); ctx.lineTo(bStart + 10, bY - 5);
        ctx.moveTo(bStart, bY); ctx.lineTo(bStart + 10, bY + 5);
        ctx.moveTo(bEnd, bY);   ctx.lineTo(bEnd - 10, bY - 5);
        ctx.moveTo(bEnd, bY);   ctx.lineTo(bEnd - 10, bY + 5);
        ctx.stroke();

        // λ value label
        const mid = (bStart + bEnd) / 2;
        ctx.font = "bold 14px Georgia, serif";
        ctx.fillStyle = toCSS({ ...col, a: 0.95 });
        ctx.textAlign = "center";
        ctx.fillText(`λ = ${Math.round(observedWl)} nm`, mid, bY + 22);

        // Stretch factor badge
        if (exp > 1.01) {
          ctx.font = "10px 'Courier New'";
          ctx.fillStyle = toCSS({ ...col, a: 0.45 });
          ctx.fillText(`(×${exp.toFixed(2)} emitted)`, mid, bY + 36);
        }
      }

      // Ghost label
      ctx.font = "10px 'Courier New'";
      ctx.textAlign = "left";
      ctx.fillStyle = toCSS({ ...baseCol, a: 0.28 });
      ctx.fillText(`emitted  480 nm  (dashed)`, margin, 16);

      ctx.fillStyle = toCSS({ ...col, a: 0.5 });
      ctx.fillText(`observed  ${Math.round(observedWl)} nm`, margin, 30);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return <canvas ref={canvasRef} style={{ width: 660, height: 190, display: "block" }} />;
}

// ── GALAXY CANVAS ────────────────────────────────────────────────────────────
function GalaxyCanvas({ expansion }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const tRef = useRef(0);
  const expansionRef = useRef(expansion);
  expansionRef.current = expansion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 660, H = 120;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const stars = Array.from({ length: 26 }, (_, i) => ({
      x: 10 + (i * 31 + 7) % (W - 20),
      y: 8 + (i * 19 + 3) % (H - 16),
      r: 0.7 + (i % 3) * 0.45,
      phase: i * 1.1,
    }));

    const draw = () => {
      tRef.current += 0.012;
      const t = tRef.current;
      const exp = expansionRef.current;
      ctx.clearRect(0, 0, W, H);

      stars.forEach(s => {
        const tw = 0.3 + 0.28 * Math.sin(t * 1.4 + s.phase);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,215,255,${tw})`;
        ctx.fill();
      });

      const cy = H / 2;
      const baseWl = 480;
      const observedWl = Math.min(780, baseWl * exp);

      // Galaxies spread apart with expansion
      const halfGap = 60 + (exp - 1) * 130;
      const srcX = Math.max(36, W / 2 - halfGap);
      const obsX = Math.min(W - 36, W / 2 + halfGap);

      // Space grid
      const gridCount = 10;
      for (let i = 0; i <= gridCount; i++) {
        const gx = srcX + (obsX - srcX) * (i / gridCount);
        ctx.beginPath();
        ctx.moveTo(gx, cy - 24);
        ctx.lineTo(gx, cy + 24);
        ctx.strokeStyle = `rgba(70,90,180,${0.06 + 0.03 * Math.sin(t * 0.7 + i)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(srcX, cy);
      ctx.lineTo(obsX, cy);
      ctx.strokeStyle = "rgba(70,90,180,0.08)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Travelling photon wave
      const tS = srcX + 18, tE = obsX - 18;
      const tW = tE - tS;
      const cycles = (4 / exp);
      const waveLen = tW / cycles;
      const phase = t * 55;
      const amp = 18;

      for (let glow = 2; glow >= 0; glow--) {
        ctx.beginPath();
        if (glow === 0) {
          const grad = ctx.createLinearGradient(tS, 0, tE, 0);
          grad.addColorStop(0, toCSS(wavelengthToRGB(baseWl)));
          grad.addColorStop(1, toCSS(wavelengthToRGB(observedWl)));
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.5;
        } else {
          ctx.strokeStyle = toCSS({ ...wavelengthToRGB(observedWl), a: 0.04 / glow });
          ctx.lineWidth = glow * 7;
        }
        for (let x = tS; x <= tE; x++) {
          const fade = Math.min((x - tS) / 16, (tE - x) / 16, 1);
          const y = cy + amp * fade * Math.sin(((x - phase) / waveLen) * Math.PI * 2);
          x === tS ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      const drawGalaxy = (gx, tilt, oc, ic) => {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(gx, cy, 15, 7, tilt, 0, Math.PI * 2);
        ctx.fillStyle = oc;
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(gx, cy, 6, 3, tilt, 0, Math.PI * 2);
        ctx.fillStyle = ic;
        ctx.fill();
        ctx.restore();
      };
      drawGalaxy(srcX, 0.3, "rgba(170,195,255,0.18)", "rgba(215,230,255,0.85)");
      drawGalaxy(obsX, -0.3, "rgba(255,185,110,0.18)", "rgba(255,215,165,0.85)");

      ctx.font = "9px 'Courier New'";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(170,195,255,0.4)";
      ctx.fillText("SOURCE", srcX, cy + 20);
      ctx.fillStyle = "rgba(255,205,140,0.4)";
      ctx.fillText("OBSERVER", obsX, cy + 20);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return <canvas ref={canvasRef} style={{ width: 660, height: 120, display: "block" }} />;
}

// ── MAIN ─────────────────────────────────────────────────────────────────────
export default function RedshiftVisualizer() {
  const [expansion, setExpansion] = useState(1.0);
  const baseWl = 480;
  const observedWl = Math.min(780, baseWl * expansion);
  const emCol = wavelengthToRGB(baseWl);
  const obCol = wavelengthToRGB(observedWl);
  const obCSS = toCSS({ ...obCol, a: 1 });
  const trackGrad = `linear-gradient(90deg, ${toCSS({ ...emCol, a: 1 })}, ${obCSS})`;

  return (
    <div style={{
      minHeight: "100vh",
      background: "radial-gradient(ellipse at 25% 10%, #07072a 0%, #040410 65%, #000 100%)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "28px 12px 40px",
      fontFamily: "'Courier New', monospace",
      color: "#c8d0e8",
    }}>

      {/* Title */}
      <div style={{ textAlign: "center", marginBottom: 22 }}>
        <div style={{ fontSize: 10, letterSpacing: "0.35em", color: "rgba(130,150,220,0.38)", marginBottom: 6 }}>
          COSMOLOGICAL
        </div>
        <h1 style={{
          margin: 0,
          fontSize: "clamp(32px, 6vw, 54px)",
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontWeight: 300,
          letterSpacing: "0.1em",
          background: trackGrad,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          transition: "background 0.05s",
        }}>
          Redshift
        </h1>
        <p style={{ margin: "5px 0 0", fontSize: 10, letterSpacing: "0.2em", color: "rgba(145,158,205,0.32)" }}>
          LIGHT STRETCHING THROUGH EXPANDING SPACE
        </p>
      </div>

      {/* ── SLIDER PANEL ── */}
      <div style={{
        width: "min(680px, 96vw)",
        background: "rgba(7,7,25,0.97)",
        border: "1px solid rgba(120,140,220,0.14)",
        borderRadius: 14,
        padding: "20px 24px 18px",
        marginBottom: 14,
        boxShadow: "0 0 50px rgba(40,50,150,0.22)",
      }}>
        {/* Row: label + value */}
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 12 }}>
          <span style={{ fontSize: 10, letterSpacing: "0.25em", color: "rgba(140,155,210,0.42)" }}>
            EXPAND SPACE  ·  scale factor <em>a</em>
          </span>
          <span style={{ fontSize: 24, fontFamily: "Georgia, serif", fontWeight: 300, color: obCSS, transition: "color 0.04s", minWidth: 64, textAlign: "right" }}>
            {expansion.toFixed(2)}×
          </span>
        </div>

        {/* Slider */}
        <div style={{ position: "relative", display: "flex", alignItems: "center", height: 40 }}>
          {/* Track background */}
          <div style={{ position: "absolute", left: 0, right: 0, height: 7, borderRadius: 4, background: "rgba(35,40,75,0.7)" }}>
            <div style={{
              height: "100%",
              width: `${((expansion - 1) / 2) * 100}%`,
              background: trackGrad,
              borderRadius: 4,
              transition: "width 0.04s",
            }} />
          </div>
          <input
            type="range"
            min={1.0} max={3.0} step={0.005}
            value={expansion}
            onChange={e => setExpansion(parseFloat(e.target.value))}
            style={{
              position: "relative", zIndex: 2,
              width: "100%", appearance: "none", WebkitAppearance: "none",
              background: "transparent", height: 40, cursor: "pointer", outline: "none",
            }}
          />
        </div>

        {/* Tick labels */}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 2 }}>
          {[1.0, 1.5, 2.0, 2.5, 3.0].map(v => (
            <div key={v} onClick={() => setExpansion(v)} style={{ textAlign: "center", cursor: "pointer" }}>
              <div style={{ width: 1, height: 4, background: expansion >= v - 0.05 ? toCSS({ ...obCol, a: 0.55 }) : "rgba(90,100,155,0.22)", margin: "0 auto 3px", transition: "background 0.1s" }} />
              <span style={{ fontSize: 9, color: "rgba(110,122,175,0.4)" }}>{v}×</span>
            </div>
          ))}
        </div>

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10, marginTop: 16, paddingTop: 14, borderTop: "1px solid rgba(100,120,200,0.07)" }}>
          {[
            { label: "REDSHIFT z", value: (expansion - 1).toFixed(2) },
            { label: "λ EMITTED", value: `${baseWl} nm`, color: toCSS({ ...emCol, a: 0.9 }) },
            { label: "λ OBSERVED", value: `${Math.round(observedWl)} nm`, color: obCSS },
            { label: "STRETCH ×", value: expansion.toFixed(2) },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 8, color: "rgba(115,125,185,0.36)", letterSpacing: "0.13em", marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 14, fontFamily: "Georgia, serif", color: color || obCSS, transition: "color 0.05s" }}>{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── WAVE STRETCH PANEL ── */}
      <div style={{
        width: "min(680px, 96vw)",
        background: "rgba(5,5,20,0.98)",
        border: "1px solid rgba(100,120,200,0.1)",
        borderRadius: 14,
        overflow: "hidden",
        marginBottom: 14,
        boxShadow: "0 0 28px rgba(28,38,120,0.18)",
      }}>
        <div style={{ padding: "12px 20px 0", fontSize: 9, letterSpacing: "0.24em", color: "rgba(125,140,198,0.32)" }}>
          WAVE  ·  stretching in real time
        </div>
        <StretchWave expansion={expansion} />
      </div>

      {/* ── GALAXY CANVAS ── */}
      <div style={{
        width: "min(680px, 96vw)",
        background: "rgba(3,3,16,0.98)",
        border: "1px solid rgba(100,120,200,0.09)",
        borderRadius: 14,
        overflow: "hidden",
        marginBottom: 22,
        boxShadow: "0 0 24px rgba(25,35,110,0.14)",
      }}>
        <div style={{ padding: "12px 20px 0", fontSize: 9, letterSpacing: "0.24em", color: "rgba(125,140,198,0.3)" }}>
          SPACE  ·  galaxies receding as universe expands
        </div>
        <GalaxyCanvas expansion={expansion} />
      </div>

      <p style={{ fontSize: 10, color: "rgba(110,122,175,0.26)", letterSpacing: "0.04em", textAlign: "center", maxWidth: 480, lineHeight: 1.9, margin: 0 }}>
        Space expands, and photons travelling through it are stretched along with it.
        Wavelength scales as  λ<sub>obs</sub> = a · λ<sub>em</sub>,  so  z = a − 1.
      </p>

      <style>{`
        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 24px; height: 24px; border-radius: 50%;
          background: ${obCSS};
          border: 2px solid rgba(255,255,255,0.22);
          box-shadow: 0 0 14px ${toCSS({ ...obCol, a: 0.65 })}, 0 0 4px rgba(0,0,0,0.9);
          cursor: pointer; transition: background 0.04s, box-shadow 0.04s;
        }
        input[type=range]::-moz-range-thumb {
          width: 24px; height: 24px; border-radius: 50%;
          background: ${obCSS};
          border: 2px solid rgba(255,255,255,0.2);
          box-shadow: 0 0 14px ${toCSS({ ...obCol, a: 0.55 })};
          cursor: pointer;
        }
        input[type=range]::-webkit-slider-runnable-track { background: transparent; }
        input[type=range]::-moz-range-track { background: transparent; }
      `}</style>
    </div>
  );
}
