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
  vec3 bgColor = vec3(0.098, 0.082, 0.059) + grain; // dark sand ~#1A1610
  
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
  beam *= 0.6;
  
  // ── Mouse influence on beam ──
  vec2 mousePos = (u_mouse - center);
  mousePos.x *= aspect;
  float mouseDist = length(pos - mousePos);
  float mouseInfluence = smoothstep(0.4, 0.0, mouseDist);
  beam *= (1.0 + mouseInfluence * 1.5); // brighten near cursor
  
  // Beam color: amber → coral gradient
  vec3 beamColor = mix(
    vec3(0.91, 0.64, 0.27),  // amber #E8A445
    vec3(0.878, 0.424, 0.365), // coral #E06C5D
    smoothstep(0.0, beamWidth, angleDiff)
  );
  
  // Fade beam intensity by distance from center
  float beamFade = smoothstep(0.0, 0.15, centerDist) * smoothstep(0.9, 0.3, centerDist);
  beam *= beamFade;
  
  // ── Grid lines (very subtle) ──
  float gridIntensity = 0.015;
  // Concentric circles
  float circles = abs(fract(centerDist * 6.0) - 0.5);
  circles = smoothstep(0.48, 0.5, circles) * gridIntensity;
  // Radial lines
  float radials = abs(fract(angle / 0.7854) - 0.5); // every 45°
  radials = smoothstep(0.48, 0.5, radials) * gridIntensity * 0.5;
  
  vec3 gridColor = vec3(0.91, 0.64, 0.27) * (circles + radials);
  
  // ── Dots (leads) ──
  vec3 dotAccum = vec3(0.0);
  float NUM_DOTS = 250.0;
  
  for (float i = 0.0; i < 250.0; i += 1.0) {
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
    
    // Dot glow - ultra reduced to prevent overlapping dots from blowing out the screen
    float dotGlow = 0.0002 / (dotDist * dotDist + 0.001);
    dotGlow *= discovered * pulse;
    dotGlow = min(dotGlow, 0.15); // HARD CLAMP intensity so overlapping dots don't exceed 1.0
    
    // Mouse proximity makes dots brighter
    float dotMouseDist = length(dotPos - mousePos);
    float dotMouseBoost = 1.0 + smoothstep(0.3, 0.0, dotMouseDist) * 1.5;
    dotGlow *= dotMouseBoost;
    
    // Dot color: mostly amber, some sage green ("qualified")
    float isQualified = step(0.85, hash(vec2(i * 3.7, 1.0)));
    vec3 dotColor = mix(
      vec3(0.91, 0.64, 0.27),  // amber
      vec3(0.553, 0.667, 0.569), // sage green #8DAA91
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
    ring *= 0.05; // significantly reduced from 0.15
    
    ringAccum += ring;
  }
  
  // ── Center glow ──
  float centerGlow = 0.008 / (centerDist * centerDist + 0.01);
  centerGlow *= 0.05;
  vec3 centerGlowColor = vec3(0.91, 0.64, 0.27) * centerGlow;
  
  // ── Compose ──
  vec3 color = bgColor;
  color += gridColor;
  color += beamColor * beam;
  color += dotAccum;
  color += vec3(0.91, 0.64, 0.27) * ringAccum;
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
          background: 'radial-gradient(ellipse at 50% 50%, oklch(0.75 0.15 75 / 0.08), transparent 60%)',
          animation: 'dm-pulse-soft 4s ease-in-out infinite',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 30% 70%, oklch(0.65 0.18 30 / 0.05), transparent 50%)',
          animation: 'dm-pulse-soft 6s ease-in-out infinite 1s',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 70% 30%, oklch(0.68 0.06 155 / 0.04), transparent 40%)',
          animation: 'dm-pulse-soft 5s ease-in-out infinite 2s',
        }}
      />
      {/* Grid overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `
            radial-gradient(circle at 50% 50%, oklch(0.75 0.15 75 / 0.03) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
        }}
      />
    </div>
  );
}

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
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
      }}
    />
  );
}
