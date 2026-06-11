'use client';

import { useEffect, useRef, useCallback, useState } from 'react';

/**
 * RadarShader — WebGL2 Radar Sweep Canvas
 *
 * Full-screen WebGL shader with:
 * - Rotating radar sweep beam (amber→coral glow)
 * - ~200-300 dots "discovered" by beam, persist with slow fade
 * - Mouse position influences beam focal area
 * - Procedural noise grain background
 * - Concentric pulse rings from discovered dots
 *
 * Fallback: CSS gradient with animated opacity layers
 */

// ──── GLSL Shaders ────

const VERTEX_SHADER = `#version 300 es
precision highp float;

const vec2 positions[4] = vec2[4](
  vec2(-1.0, -1.0),
  vec2( 1.0, -1.0),
  vec2(-1.0,  1.0),
  vec2( 1.0,  1.0)
);

void main() {
  gl_Position = vec4(positions[gl_VertexID], 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_mouse; // normalized 0-1
uniform float u_scroll;
uniform float u_opacity;

out vec4 fragColor;

// ── Hash functions for deterministic dot positions ──
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 hash2(float n) {
  return fract(sin(vec2(n, n + 1.0)) * vec2(43758.5453, 22578.1459));
}

// ── Noise for background grain ──
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 center = vec2(0.5);
  vec2 pos = uv - center;
  float aspect = u_resolution.x / u_resolution.y;
  pos.x *= aspect;
  
  // ── Dark sand background with subtle noise grain ──
  float grain = noise(gl_FragCoord.xy * 0.5 + u_time * 10.0) * 0.03;
  vec3 bgColor = vec3(0.07, 0.074, 0.047) + grain; // deep olive-black #12130C
  
  // ── Subtle radial gradient from center ──
  float centerDist = length(pos);
  bgColor += vec3(0.02, 0.015, 0.005) * (1.0 - smoothstep(0.0, 0.8, centerDist));
  
  // ── Radar sweep beam ──
  float sweepSpeed = 0.8; // ~8 seconds for full rotation
  float angle = atan(pos.y, pos.x);
  float sweepAngle = mod(u_time * sweepSpeed, 6.28318);
  
  // Angular difference (wrapped)
  float angleDiff = mod(angle - sweepAngle + 6.28318, 6.28318);
  
  // Beam: bright leading edge, fading trail
  float beamWidth = 0.4; // trail width in radians
  float beam = smoothstep(beamWidth, 0.0, angleDiff) * smoothstep(0.0, 0.05, angleDiff);
  beam *= 0.12; // reduced from 0.6 to make it a very subtle, premium glow
  
  // ── Mouse influence on beam ──
  vec2 mousePos = (u_mouse - center);
  mousePos.x *= aspect;
  float mouseDist = length(pos - mousePos);
  float mouseInfluence = smoothstep(0.4, 0.0, mouseDist);
  beam *= (1.0 + mouseInfluence * 1.2); // brighten slightly near cursor
  
  // Beam color: lemon → soft sage-yellow gradient
  vec3 beamColor = mix(
    vec3(1.0, 0.9, 0.4),  // lemon #FFE566
    vec3(0.84, 0.83, 0.55), // soft sage-yellow #D6D58B
    smoothstep(0.0, beamWidth, angleDiff)
  );
  
  // Fade beam intensity by distance from center
  float beamFade = smoothstep(0.0, 0.15, centerDist) * smoothstep(0.9, 0.3, centerDist);
  beam *= beamFade;
  
  // ── Grid lines (very subtle) ──
  float gridIntensity = 0.012; // reduced slightly
  // Concentric circles
  float circles = abs(fract(centerDist * 6.0) - 0.5);
  circles = smoothstep(0.48, 0.5, circles) * gridIntensity;
  // Radial lines
  float radials = abs(fract(angle / 0.7854) - 0.5); // every 45°
  radials = smoothstep(0.48, 0.5, radials) * gridIntensity * 0.5;
  
  vec3 gridColor = vec3(1.0, 0.9, 0.4) * (circles + radials);
  
  // ── Dots (leads) ──
  vec3 dotAccum = vec3(0.0);
  float NUM_DOTS = 80.0; // reduced from 250.0 to prevent blowout
  
  for (float i = 0.0; i < 80.0; i += 1.0) {
    vec2 dotPos = hash2(i * 7.31 + 0.5) - 0.5;
    dotPos.x *= aspect;
    
    float dotDist = length(pos - dotPos);
    
    // Has the sweep beam passed this dot?
    float dotAngle = atan(dotPos.y, dotPos.x);
    float dotAngleDiff = mod(sweepAngle - dotAngle + 6.28318, 6.28318);
    
    // Dot is "discovered" when beam passes (persists then slowly fades)
    float discovered = smoothstep(0.0, 0.1, dotAngleDiff) * smoothstep(5.5, 3.0, dotAngleDiff);
    
    // Pulse effect with randomized phase
    float phase = hash(vec2(i, i * 2.3)) * 6.28318;
    float pulse = 0.7 + 0.3 * sin(u_time * 2.0 + phase);
    
    // Dot glow - crisp center and tiny halo with smoothstep (no infinite blowout)
    float dotPoint = smoothstep(0.005, 0.0, dotDist) * 0.4;
    float dotHalo = smoothstep(0.022, 0.0, dotDist) * 0.035;
    float dotGlow = (dotPoint + dotHalo) * discovered * pulse;
    
    // Mouse proximity makes dots brighter
    float dotMouseDist = length(dotPos - mousePos);
    float dotMouseBoost = 1.0 + smoothstep(0.3, 0.0, dotMouseDist) * 1.2;
    dotGlow *= dotMouseBoost;
    
    // Dot color: mostly lemon, some dark mustard ("qualified")
    float isQualified = step(0.85, hash(vec2(i * 3.7, 1.0)));
    vec3 dotColor = mix(
      vec3(1.0, 0.9, 0.4),  // lemon
      vec3(0.7, 0.7, 0.28), // dark mustard #B3B347
      isQualified
    );
    
    dotAccum += dotColor * dotGlow;
  }
  
  // ── Pulse rings from random dots ──
  float ringAccum = 0.0;
  for (float i = 0.0; i < 5.0; i += 1.0) {
    vec2 ringCenter = hash2(i * 13.7 + 3.0) - 0.5;
    ringCenter.x *= aspect;
    
    float ringDist = length(pos - ringCenter);
    float ringTime = fract(u_time * 0.3 + hash(vec2(i, 0.0)) * 5.0);
    float ringRadius = ringTime * 0.3;
    float ring = smoothstep(0.005, 0.0, abs(ringDist - ringRadius));
    ring *= (1.0 - ringTime); // fade as it expands
    ring *= 0.012; // reduced from 0.05 to be extremely subtle
    
    ringAccum += ring;
  }
  
  // ── Center glow ──
  float centerGlow = 0.008 / (centerDist * centerDist + 0.01);
  centerGlow *= 0.01; // reduced from 0.05
  vec3 centerGlowColor = vec3(1.0, 0.9, 0.4) * centerGlow;
  
  // ── Compose ──
  vec3 color = bgColor;
  color += gridColor;
  color += beamColor * beam;
  color += dotAccum;
  color += vec3(1.0, 0.9, 0.4) * ringAccum;
  color += centerGlowColor;
  
  // ── Vignette ──
  float vignette = 1.0 - smoothstep(0.3, 0.9, centerDist);
  vignette = 0.5 + vignette * 0.5;
  color *= vignette;
  
  fragColor = vec4(color, u_opacity);
}
`;

// ──── CSS Fallback ────

function RadarFallback() {
  return (
    <div
      className="dm-radar-fallback"
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        overflow: 'hidden',
        background: 'var(--dm-bg)',
      }}
    >
      {/* Animated gradient layers */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 50%, var(--dm-accent-amber), transparent 60%)',
          opacity: 0.08,
          animation: 'dm-pulse-soft 4s ease-in-out infinite',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 30% 70%, var(--dm-accent-coral), transparent 50%)',
          opacity: 0.05,
          animation: 'dm-pulse-soft 6s ease-in-out infinite 1s',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 70% 30%, var(--dm-accent-sage), transparent 40%)',
          opacity: 0.04,
          animation: 'dm-pulse-soft 5s ease-in-out infinite 2s',
        }}
      />
      {/* Grid overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `
            radial-gradient(circle at 50% 50%, var(--dm-accent-amber) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
          opacity: 0.03,
        }}
      />
    </div>
  );
}

interface TargetConfig {
  id: string;
  cx: number;
  cy: number;
  angle: number; // in radians [0, 2pi]
  boxX: number;
  boxY: number;
  boxWidth: number;
  boxHeight: number;
  linePath: string;
  texts: string[];
  align: 'left' | 'right';
}

interface ActiveLabel {
  id: string;
  candidateId: string;
  cx: number;
  cy: number;
  boxX: number;
  boxY: number;
  boxWidth: number;
  boxHeight: number;
  linePath: string;
  text: string;
  align: 'left' | 'right';
}

function computeAngle(cx: number, cy: number) {
  const angle = Math.atan2(500 - cy, cx - 500);
  return angle < 0 ? angle + 2 * Math.PI : angle;
}

function isAngleBetween(target: number, start: number, end: number) {
  const s = start % (2 * Math.PI);
  const e = end % (2 * Math.PI);
  const t = target % (2 * Math.PI);
  
  if (s <= e) {
    return t >= s && t <= e;
  } else {
    // Wrapped around 2pi
    return t >= s || t <= e;
  }
}

const TARGET_CANDIDATES: TargetConfig[] = [
  {
    id: 'top-left-1',
    cx: 300,
    cy: 250,
    angle: computeAngle(300, 250),
    boxX: 60,
    boxY: 232,
    boxWidth: 160,
    boxHeight: 36,
    linePath: "M 220,250 L 250,250 L 300,250",
    texts: ["LEAD SIGNAL DETECTED", "FOUND A LEAD", "NEW OUTBOUND MATCH"],
    align: 'left'
  },
  {
    id: 'mid-left-1',
    cx: 280,
    cy: 360,
    angle: computeAngle(280, 360),
    boxX: 40,
    boxY: 342,
    boxWidth: 180,
    boxHeight: 36,
    linePath: "M 220,360 L 250,360 L 280,360",
    texts: ["QUALIFIED LEAD", "INCOMING MESSAGE", "FOUND A LEAD"],
    align: 'left'
  },
  {
    id: 'bot-left-1',
    cx: 320,
    cy: 680,
    angle: computeAngle(320, 680),
    boxX: 80,
    boxY: 662,
    boxWidth: 180,
    boxHeight: 36,
    linePath: "M 260,680 L 290,680 L 320,680",
    texts: ["REPLY RECEIVED", "MESSAGE SENT", "OUTREACH DISPATCHED"],
    align: 'left'
  },
  {
    id: 'top-right-1',
    cx: 720,
    cy: 280,
    angle: computeAngle(720, 280),
    boxX: 780,
    boxY: 262,
    boxWidth: 180,
    boxHeight: 36,
    linePath: "M 780,280 L 750,280 L 720,280",
    texts: ["LEAD SCORE: 98/100", "HIGH VALUE TARGET", "DECISION MAKER FOUND"],
    align: 'right'
  },
  {
    id: 'mid-right-1',
    cx: 670,
    cy: 620,
    angle: computeAngle(670, 620),
    boxX: 730,
    boxY: 602,
    boxWidth: 210,
    boxHeight: 36,
    linePath: "M 730,620 L 700,620 L 670,620",
    texts: ["QUALIFIED LEAD", "HIGH POTENTIAL MATCH", "BOOKING CONFIRMED"],
    align: 'right'
  },
  {
    id: 'bot-right-1',
    cx: 640,
    cy: 740,
    angle: computeAngle(640, 740),
    boxX: 700,
    boxY: 722,
    boxWidth: 190,
    boxHeight: 36,
    linePath: "M 700,740 L 670,740 L 640,740",
    texts: ["AI CALL COMPLETED", "MEETING SCHEDULED", "CHAT IN PROGRESS"],
    align: 'right'
  }
];

// ──── Main Component ────

interface RadarShaderProps {
  className?: string;
}

export function RadarShader({ className }: RadarShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGL2RenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const animFrameRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const scrollRef = useRef(0);
  const startTimeRef = useRef(0);
  const uniformsRef = useRef<Record<string, WebGLUniformLocation | null>>({});
  const [webglSupported, setWebglSupported] = useState(true);
  const [activeLabels, setActiveLabels] = useState<ActiveLabel[]>([]);
  const activeLabelsRef = useRef<ActiveLabel[]>([]);
  const timeoutsRef = useRef<any[]>([]);
  const prevSweepAngleRef = useRef(0);
  const lastSpawnTimeRef = useRef(0);

  // ── Compile shader ──
  const compileShader = useCallback((gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }, []);

  // ── Resize canvas ──
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const gl = glRef.current;
    if (!canvas || !gl) return;

    // Phase 5: Tiered DPR caps for performance
    const rawDpr = window.devicePixelRatio || 1;
    const isMobile = window.innerWidth < 768;
    const isTablet = window.innerWidth >= 768 && window.innerWidth < 1024;
    const dpr = isMobile
      ? rawDpr * 0.5   // Mobile: half DPR
      : isTablet
        ? Math.min(rawDpr, 1.5)  // Tablet: cap at 1.5
        : Math.min(rawDpr, 2.0); // Desktop: cap at 2.0

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    gl.viewport(0, 0, canvas.width, canvas.height);
  }, []);

  // ── Initialize WebGL ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      powerPreference: 'default',
    });

    if (!gl) {
      setWebglSupported(false);
      return;
    }

    glRef.current = gl;

    // Compile shaders
    const vertShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);

    if (!vertShader || !fragShader) {
      setWebglSupported(false);
      return;
    }

    // Link program
    const program = gl.createProgram();
    if (!program) {
      setWebglSupported(false);
      return;
    }

    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      setWebglSupported(false);
      return;
    }

    programRef.current = program;
    gl.useProgram(program);

    // Cache uniform locations
    uniformsRef.current = {
      u_time: gl.getUniformLocation(program, 'u_time'),
      u_resolution: gl.getUniformLocation(program, 'u_resolution'),
      u_mouse: gl.getUniformLocation(program, 'u_mouse'),
      u_scroll: gl.getUniformLocation(program, 'u_scroll'),
      u_opacity: gl.getUniformLocation(program, 'u_opacity'),
    };

    // Enable blending for alpha
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Initial resize
    resizeCanvas();

    // Track start time
    startTimeRef.current = performance.now();

    // Phase 5: If prefers-reduced-motion, render a single static frame and stop
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      gl.uniform1f(uniformsRef.current.u_time!, 0);
      gl.uniform2f(uniformsRef.current.u_resolution!, canvas.width, canvas.height);
      gl.uniform2f(uniformsRef.current.u_mouse!, 0.5, 0.5);
      gl.uniform1f(uniformsRef.current.u_scroll!, 0);
      gl.uniform1f(uniformsRef.current.u_opacity!, 1.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Cleanup GL on unmount but no rAF loop
      return () => {
        gl.deleteProgram(program);
        gl.deleteShader(vertShader);
        gl.deleteShader(fragShader);
      };
    }

    // ── Render loop ──
    let isHidden = false;

    const handleVisibility = () => {
      isHidden = document.hidden;
      // Phase 5: Pause/resume rAF on visibility change
      if (document.hidden) {
        cancelAnimationFrame(animFrameRef.current);
      } else {
        animFrameRef.current = requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const render = () => {
      if (!isHidden && gl && program) {
        const elapsed = (performance.now() - startTimeRef.current) / 1000;

        gl.uniform1f(uniformsRef.current.u_time!, elapsed);
        gl.uniform2f(uniformsRef.current.u_resolution!, canvas.width, canvas.height);
        gl.uniform2f(uniformsRef.current.u_mouse!, mouseRef.current.x, mouseRef.current.y);
        gl.uniform1f(uniformsRef.current.u_scroll!, scrollRef.current);
        gl.uniform1f(uniformsRef.current.u_opacity!, 1.0);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        // Sweep angle tracking for HUD labels
        const sweepAngle = (elapsed * 0.8) % (2 * Math.PI);
        let stateChanged = false;

        for (const candidate of TARGET_CANDIDATES) {
          if (isAngleBetween(candidate.angle, prevSweepAngleRef.current, sweepAngle)) {
            const nowTime = performance.now();
            const cooldownPassed = (nowTime - lastSpawnTimeRef.current) > 2000;
            const underActiveLimit = activeLabelsRef.current.length < 2;

            if (cooldownPassed && underActiveLimit && Math.random() < 0.45) {
              const text = candidate.texts[Math.floor(Math.random() * candidate.texts.length)] || '';
              const newId = Math.random().toString(36).substring(2, 9);
              
              const newLabel: ActiveLabel = {
                id: newId,
                candidateId: candidate.id,
                cx: candidate.cx,
                cy: candidate.cy,
                boxX: candidate.boxX,
                boxY: candidate.boxY,
                boxWidth: candidate.boxWidth,
                boxHeight: candidate.boxHeight,
                linePath: candidate.linePath,
                text,
                align: candidate.align
              };
              
              activeLabelsRef.current.push(newLabel);
              stateChanged = true;
              lastSpawnTimeRef.current = nowTime;
              
              const timeoutId = setTimeout(() => {
                activeLabelsRef.current = activeLabelsRef.current.filter(l => l.id !== newId);
                setActiveLabels([...activeLabelsRef.current]);
                timeoutsRef.current = timeoutsRef.current.filter(id => id !== timeoutId);
              }, 4500); // Duration extended to 4.5 seconds for elegant, slow animation
              timeoutsRef.current.push(timeoutId);
            }
          }
        }

        if (stateChanged) {
          setActiveLabels([...activeLabelsRef.current]);
        }

        prevSweepAngleRef.current = sweepAngle;
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    // ── Event handlers ──
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current = {
        x: e.clientX / window.innerWidth,
        y: 1.0 - e.clientY / window.innerHeight, // flip Y for GL
      };
    };

    const handleScroll = () => {
      scrollRef.current = window.scrollY / (document.body.scrollHeight - window.innerHeight);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    
    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    resizeObserver.observe(canvas);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
      timeoutsRef.current.forEach(clearTimeout);

      // Cleanup GL resources
      gl.deleteProgram(program);
      gl.deleteShader(vertShader);
      gl.deleteShader(fragShader);
    };
  }, [compileShader, resizeCanvas]);

  if (!webglSupported) {
    return <RadarFallback />;
  }

  return (
    <div className={className || "absolute inset-0 z-0"} style={{ pointerEvents: 'none' }}>
      {/* Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          zIndex: 0,
        }}
      />

      {/* SVG Overlay for Radar Grids, Ticks, Degree Annotations, Brackets, and Callout Lines */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none z-[1]"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Concentric rings */}
        <circle cx="500" cy="500" r="180" stroke="var(--dm-accent-amber)" strokeOpacity={0.15} strokeWidth="1" fill="none" />
        <circle cx="500" cy="500" r="320" stroke="var(--dm-accent-amber)" strokeOpacity={0.1} strokeWidth="1" fill="none" />
        <circle cx="500" cy="500" r="420" stroke="var(--dm-accent-amber)" strokeOpacity={0.08} strokeWidth="1.5" fill="none" />
        {/* Dash-array Ring with tick-like appearance */}
        <circle cx="500" cy="500" r="460" stroke="var(--dm-accent-amber)" strokeOpacity={0.06} strokeWidth="1" strokeDasharray="3, 9" fill="none" />

        {/* Crosshair axes */}
        <line x1="60" y1="500" x2="940" y2="500" stroke="var(--dm-accent-amber)" strokeOpacity={0.04} strokeDasharray="1, 4" />
        <line x1="500" y1="60" x2="500" y2="940" stroke="var(--dm-accent-amber)" strokeOpacity={0.04} strokeDasharray="1, 4" />

        {/* Corner Brackets [ ] */}
        <path d="M 80,100 L 60,100 L 60,80" stroke="var(--dm-accent-amber)" strokeOpacity={0.25} strokeWidth="1.5" fill="none" />
        <path d="M 920,100 L 940,100 L 940,80" stroke="var(--dm-accent-amber)" strokeOpacity={0.25} strokeWidth="1.5" fill="none" />
        <path d="M 80,900 L 60,900 L 60,920" stroke="var(--dm-accent-amber)" strokeOpacity={0.25} strokeWidth="1.5" fill="none" />
        <path d="M 920,900 L 940,900 L 940,920" stroke="var(--dm-accent-amber)" strokeOpacity={0.25} strokeWidth="1.5" fill="none" />

        {/* Degree Annotations */}
        {(() => {
          const degrees = [30, 60, 90, 120, 240];
          const radius = 320;
          return degrees.map((deg) => {
            const angleRad = ((deg - 90) * Math.PI) / 180;
            const x = 500 + radius * Math.cos(angleRad);
            const y = 500 + radius * Math.sin(angleRad);
            return (
              <g key={deg}>
                <circle cx={x} cy={y} r="1.5" fill="var(--dm-accent-amber)" fillOpacity={0.25} />
                <text
                  x={x + Math.cos(angleRad) * 16}
                  y={y + Math.sin(angleRad) * 16}
                  fill="var(--dm-accent-amber)"
                  fillOpacity={0.3}
                  fontSize="10"
                  fontFamily="monospace"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  style={{ userSelect: 'none' }}
                >
                  {deg}°
                </text>
              </g>
            );
          });
        })()}

        {/* Dynamic target callouts */}
        {activeLabels.map((label) => (
          <g key={label.id} className="dm-radar-callout-group">
            {/* Dynamic Dot */}
            <circle
              cx={label.cx}
              cy={label.cy}
              r="3.5"
              fill="var(--dm-accent-amber)"
              className="dm-radar-dot-active"
            />
            {/* Expanding pulse ring */}
            <circle
              cx={label.cx}
              cy={label.cy}
              r="3.5"
              fill="none"
              stroke="var(--dm-accent-amber)"
              strokeWidth="1.5"
              className="dm-radar-ring-active"
            />
            
            {/* Connection Line */}
            <path
              d={label.linePath}
              stroke="var(--dm-accent-amber)"
              strokeOpacity={0.4}
              strokeWidth="1.5"
              fill="none"
              className="dm-radar-line-active"
            />

            {/* Bounding Callout Box */}
            <g className="dm-radar-callout-active">
              <rect
                x={label.boxX}
                y={label.boxY}
                width={label.boxWidth}
                height={label.boxHeight}
                rx="6"
                ry="6"
                fill="var(--dm-accent-amber)"
                fillOpacity={0.08}
                stroke="var(--dm-accent-amber)"
                strokeOpacity={0.4}
                strokeWidth="1"
              />
              <text
                x={label.boxX + label.boxWidth / 2}
                y={label.boxY + label.boxHeight / 2}
                fill="var(--dm-accent-amber)"
                fontSize="9"
                fontFamily="monospace"
                fontWeight="bold"
                letterSpacing="0.08em"
                textAnchor="middle"
                dominantBaseline="middle"
                style={{ userSelect: 'none' }}
              >
                {label.text}
              </text>
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
