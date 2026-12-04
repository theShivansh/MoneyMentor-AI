"use client";

import { useEffect, useRef, useState } from "react";

export interface RosetteParams {
  petals: number; // 4–14 — one lobe per expense line
  amp: number; // 0.006–0.07 — wave depth; grows with savings rate
  rings: number; // 6–22 — density; grows with health score
  radius: number; // 0.12–0.3 — inner radius; grows with income
  twist: number; // 0–1 — rotates the counter-family per chapter
  jitter: number; // 0–1 — deficit makes the print rough
  ink: [number, number, number];
  accent: [number, number, number];
}

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

/*
 * Guilloché: two families of sinusoidal rings in polar space. Where they cross
 * they produce the moiré lattice printed on banknotes. Lines are anti-aliased
 * with screen-space derivatives so the print stays crisp at any DPR.
 */
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime;
uniform float uPetals, uAmp, uRings, uRadius, uTwist, uJitter;
uniform vec3 uInk, uAccent;
out vec4 o;

float line(float d, float w){ float aa = fwidth(d) * 1.1; return 1.0 - smoothstep(w, w + aa, abs(d)); }

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  float t = uTime * 0.035;
  float ink = 0.0;
  float acc = 0.0;
  // Rings always fill out to r = 0.40 so the frame never clips the canvas.
  float spacing = max(0.006, (0.40 - uRadius) / max(uRings, 1.0));
  for (int i = 0; i < 24; i++) {
    if (float(i) >= uRings) break;
    float fi = float(i);
    float rough = uJitter * 0.012 * sin(a * 37.0 + fi * 3.1) * sin(a * 11.0 - t * 4.0);
    float env = 0.6 + 0.4 * sin(fi * 0.45 + 1.2);
    float r1 = uRadius + fi * spacing + uAmp * env * sin(uPetals * a + fi * 0.38 + t) + rough;
    float r2 = uRadius + fi * spacing + uAmp * env * sin((uPetals + 3.0) * a - fi * 0.31 - t * 0.8 + uTwist * 6.2831) + rough;
    float w = 0.0009 + 0.0004 * env;
    ink += line(r - r1, w);
    ink += 0.8 * line(r - r2, w * 0.9);
  }
  // Outer frame: a fine scalloped border in thread colour.
  float edge = 0.40 + uAmp * 0.6 + 0.02;
  float scallop = edge + 0.008 * sin(a * (uPetals * 4.0));
  acc += line(r - scallop, 0.0011);
  acc += line(r - scallop - 0.012, 0.0006);
  // Hub: microprint dots.
  float hub = line(r - uRadius * 0.55 - 0.004 * sin(a * 48.0), 0.0007);
  ink += hub;
  ink = clamp(ink, 0.0, 1.0);
  acc = clamp(acc, 0.0, 1.0);
  vec3 col = mix(uInk, uAccent, acc / max(ink + acc, 0.001));
  float alpha = clamp(ink * 0.85 + acc, 0.0, 1.0);
  o = vec4(col * alpha, alpha);
}`;

export function Guilloche({ params, label, className }: { params: RosetteParams; label: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef(params);
  const [fallback, setFallback] = useState(false);
  target.current = params;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: true });
    if (!gl) {
      setFallback(true);
      return;
    }
    const prog = link(gl, VERT, FRAG);
    if (!prog) {
      setFallback(true);
      return;
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = {
      res: u("uRes"), time: u("uTime"), petals: u("uPetals"), amp: u("uAmp"), rings: u("uRings"),
      radius: u("uRadius"), twist: u("uTwist"), jitter: u("uJitter"), ink: u("uInk"), accent: u("uAccent"),
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cur = { ...target.current };
    let raf = 0;
    let visible = true;
    let last = 0;
    const t0 = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(performance.now()); });
    io.observe(canvas);

    const frame = (now: number) => {
      const k = reduce ? 1 : 0.08; // ease toward new numbers so edits visibly reshape the print
      for (const key of ["petals", "amp", "rings", "radius", "twist", "jitter"] as const) {
        cur[key] += (target.current[key] - cur[key]) * k;
      }
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform1f(U.time, reduce ? 0 : (now - t0) / 1000);
      gl.uniform1f(U.petals, Math.round(cur.petals));
      gl.uniform1f(U.amp, cur.amp);
      gl.uniform1f(U.rings, cur.rings);
      gl.uniform1f(U.radius, cur.radius);
      gl.uniform1f(U.twist, cur.twist);
      gl.uniform1f(U.jitter, cur.jitter);
      gl.uniform3fv(U.ink, target.current.ink);
      gl.uniform3fv(U.accent, target.current.accent);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      cancelAnimationFrame(raf);
      if (!visible || document.hidden) return;
      if (now - last > 33) {
        frame(now);
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onVis = () => { if (!document.hidden) loop(performance.now()); };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
    };
  }, []);

  if (fallback) return <RosetteSvg params={params} label={label} className={className} />;
  return <canvas ref={ref} role="img" aria-label={label} className={className} style={{ width: "100%", height: "100%", display: "block" }} />;
}

/** Same rosette drawn as SVG paths — WebGL fallback and the seal on the signed promise. */
export function RosetteSvg({ params, label, className, size = 400 }: { params: RosetteParams; label: string; className?: string; size?: number }) {
  const paths: string[] = [];
  const rings = Math.min(16, Math.round(params.rings));
  const cx = size / 2;
  const scale = size * 1.0;
  for (let i = 0; i < rings; i++) {
    for (const fam of [0, 1]) {
      const pet = Math.round(params.petals) + fam * 3;
      let d = "";
      for (let s = 0; s <= 360; s++) {
        const a = (s / 360) * Math.PI * 2;
        const env = 0.6 + 0.4 * Math.sin(i * 0.45 + 1.2);
        const spacing = Math.max(0.006, (0.4 - params.radius) / Math.max(params.rings, 1));
        const r = params.radius + i * spacing + params.amp * env * Math.sin(pet * a + (fam ? -i * 0.31 + params.twist * 6.283 : i * 0.38));
        const x = cx + Math.cos(a) * r * scale;
        const y = cx - Math.sin(a) * r * scale;
        d += `${s ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      paths.push(d + "Z");
    }
  }
  const rgb = (c: [number, number, number]) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")})`;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className={className} style={{ width: "100%", height: "100%" }}>
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={rgb(params.ink)} strokeWidth={0.5} opacity={i % 2 ? 0.7 : 0.9} />
      ))}
    </svg>
  );
}

function link(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn("[guilloche]", gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const v = sh(gl.VERTEX_SHADER, vs);
  const f = sh(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return null;
  const p = gl.createProgram()!;
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  return p;
}
