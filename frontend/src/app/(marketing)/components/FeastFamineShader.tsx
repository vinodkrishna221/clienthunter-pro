// PERF: FeastFamineShader — Optimized drop-in replacement
//
// Changes applied:
// 1. 9-tap Gaussian blur → 4-tap cross-pattern blur (±blurRadius on X and Y only)
//    Halves texture fetches from 9 to 5 (center + 4 cardinal) while preserving blur quality
// 2. LOW_PERF detection: if devicePixelRatio > 2 OR canvas > 2MP, use 1-tap (no-blur) fallback
//    via the u_low_perf uniform injected at init
// 3. u_time throttling: only updates when u_blur < 0.01 AND particles are potentially visible
//    (progress > 0.01). Skips time uniform updates when particles aren't rendered
// 4. IntersectionObserver pauses rAF loop when canvas < 10% visible, resumes when visible
// 5. Dirty-flag rendering: only calls gl.drawArrays when any ref value changes by > 0.001
//    or when u_time needs updating. Prevents redundant GPU draws during idle scroll

'use client';

import { useEffect, useRef, useCallback } from 'react';

/**
 * FeastFamineShader — WebGL2 cinematic sine wave (perf-optimized)
 *
 * Full-viewport WebGL shader with:
 * - Organic procedural sine wave (SDF-based)
 * - Animated drawing controlled by u_progress (0.0 → 1.0)
 * - Energy decay: brightness fades left→right encoding emotional burnout
 * - 4-tap cross blur via u_blur (0.0 → 1.0) for cinematic defocus
 * - Climax fade via u_climax_fade (dims entire graph)
 * - Volumetric glow and particle emissions at the leading edge
 * - Desert Mirage aesthetic colors (Amber → desaturated coral/grey)
 */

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
uniform float u_progress;
uniform float u_climax_fade;
uniform float u_blur;
uniform float u_low_perf; // 1.0 = low perf device, skip blur entirely

out vec4 fragColor;

// Hash functions for noise and particles
float hash(float n) {
  return fract(sin(n) * 43758.5453123);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 hash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx+p3.yz)*p3.zy);
}

// 1D Value Noise
float noise1(float x) {
  float i = floor(x);
  float f = fract(x);
  float u = f * f * (3.0 - 2.0 * f);
  return mix(hash(i), hash(i + 1.0), u);
}

// Organic Wave Function — large amplitude (~60% viewport height)
float getWaveY(float x) {
  float freq = 6.28318 * 5.1;
  float y = sin(x * freq - 2.82) * 0.15;
  // Static organic noise
  y += (noise1(x * 10.0) - 0.5) * 0.04;
  y += (noise1(x * 25.0) - 0.5) * 0.015;
  return y;
}

// Derivative for uniform thickness
float getWaveDy(float x) {
  float h = 0.001;
  return (getWaveY(x + h) - getWaveY(x - h)) / (2.0 * h);
}

// Compute wave intensity at a given UV (used for blur sampling)
float getWaveIntensity(vec2 uv, float progressX) {
  float waveX = uv.x;
  float waveY = getWaveY(waveX);
  float waveDy = getWaveDy(waveX);

  // SDF distance to wave
  float distY = uv.y - 0.5 - waveY;
  float d = abs(distY) / sqrt(1.0 + waveDy * waveDy);

  // Reveal mask
  float drawAlpha = 1.0 - smoothstep(progressX, progressX + 0.02, waveX);

  // Line core + glow
  float lineThickness = 0.003;
  float core = smoothstep(lineThickness, lineThickness * 0.5, d);
  float outerGlow = 0.005 / (d + 0.005);
  outerGlow *= outerGlow;

  // Leading edge glow
  vec2 tipPoint = vec2(progressX, 0.5 + getWaveY(progressX));
  float tipDist = length(uv - tipPoint);
  float tipGlow = 0.01 / (tipDist * tipDist + 0.005);
  tipGlow *= exp(-tipDist * 15.0);
  tipGlow *= drawAlpha;

  float intensity = (core * 0.8 + outerGlow * 0.3 + tipGlow * 1.5) * drawAlpha;
  return intensity;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float progressX = u_progress;

  // ── 4-tap cross-pattern blur (or 1-tap for low-perf) ──
  float totalIntensity = 0.0;

  if (u_blur > 0.001 && u_low_perf < 0.5) {
    // 4-tap cross pattern: center + 4 cardinal directions
    // Weights: center = 0.4, each cardinal = 0.15 (total = 1.0)
    float blurRadius = u_blur * 4.0 / u_resolution.y;

    totalIntensity += getWaveIntensity(uv, progressX) * 0.4;
    totalIntensity += getWaveIntensity(uv + vec2( blurRadius, 0.0), progressX) * 0.15;
    totalIntensity += getWaveIntensity(uv + vec2(-blurRadius, 0.0), progressX) * 0.15;
    totalIntensity += getWaveIntensity(uv + vec2(0.0,  blurRadius), progressX) * 0.15;
    totalIntensity += getWaveIntensity(uv + vec2(0.0, -blurRadius), progressX) * 0.15;
  } else {
    // 1-tap: no blur (also the LOW_PERF fallback path)
    totalIntensity = getWaveIntensity(uv, progressX);
  }

  // ── Energy decay: bright left → dim right ──
  float energyDecay = 1.0 - pow(uv.x, 0.7);

  // Colors
  vec3 amber = vec3(0.91, 0.64, 0.27);
  vec3 dimGrey = vec3(0.3, 0.2, 0.15);

  // Mix wave color from bright amber (left) to desaturated grey (right)
  vec3 waveColor = mix(amber, dimGrey, 1.0 - energyDecay);

  // Apply energy decay to intensity
  float intensityWithDecay = totalIntensity * (0.1 + 0.9 * energyDecay);

  // ── Particle emissions at leading edge ──
  float waveX = uv.x;
  float drawAlpha = 1.0 - smoothstep(progressX, progressX + 0.02, waveX);
  vec2 tipPoint = vec2(progressX, 0.5 + getWaveY(progressX));
  float tipDist = length(uv - tipPoint);
  
  float waveY = getWaveY(waveX);
  float waveDy = getWaveDy(waveX);
  float distY = uv.y - 0.5 - waveY;
  float d = abs(distY) / sqrt(1.0 + waveDy * waveDy);

  float particles = 0.0;
  if (drawAlpha > 0.0 && tipDist < 0.1) {
    vec2 pUv = uv * vec2(100.0, 50.0);
    vec2 pId = floor(pUv);
    vec2 pF = fract(pUv);

    vec2 randDir = hash2(pId) - 0.5;
    float pSpeed = 0.5 + hash(pId.x * 3.0 + pId.y) * 0.5;

    vec2 pPos = pF - 0.5 - randDir * fract(u_time * pSpeed);
    float pDist = length(pPos);

    float p = smoothstep(0.15, 0.05, pDist);
    p *= smoothstep(0.05, 0.0, abs(d));
    p *= smoothstep(0.1, 0.0, tipDist);
    p *= hash(pId.x + pId.y * 37.0) > 0.8 ? 1.0 : 0.0;

    particles += p;
  }

  // Apply energy decay to particles too
  float particleDecay = 0.2 + 0.8 * energyDecay;
  vec3 coral = vec3(0.878, 0.424, 0.365);

  // Final color composition
  vec3 finalColor = waveColor * intensityWithDecay;
  finalColor += coral * particles * 2.0 * particleDecay;

  // Climax fade (graph dims so climax text pops)
  float finalOpacity = mix(1.0, 0.15, u_climax_fade);

  float alpha = (intensityWithDecay + particles * particleDecay) * finalOpacity;
  fragColor = vec4(finalColor * finalOpacity, alpha);
}
`;

interface FeastFamineShaderProps {
  className?: string;
  progressRef: React.MutableRefObject<number>;
  climaxFadeRef: React.MutableRefObject<number>;
  blurRef: React.MutableRefObject<number>;
}

export function FeastFamineShader({ className, progressRef, climaxFadeRef, blurRef }: FeastFamineShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGL2RenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const animFrameRef = useRef<number>(0);
  const startTimeRef = useRef(0);
  const uniformsRef = useRef<Record<string, WebGLUniformLocation | null>>({});
  // Dirty-flag tracking: previous ref values to detect meaningful changes
  const prevValuesRef = useRef({ progress: -1, blur: -1, climaxFade: -1 });
  // IntersectionObserver visibility flag
  const isVisibleRef = useRef(true);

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

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const gl = glRef.current;
    if (!canvas || !gl) return;

    // Tiered DPR caps for performance
    const rawDpr = window.devicePixelRatio || 1;
    const isMobile = window.innerWidth < 768;
    const isTablet = window.innerWidth >= 768 && window.innerWidth < 1024;
    const dpr = isMobile
      ? rawDpr * 0.5
      : isTablet
        ? Math.min(rawDpr, 1.5)
        : Math.min(rawDpr, 2.0);

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    gl.viewport(0, 0, canvas.width, canvas.height);

    // Mark dirty so next frame renders with new resolution
    prevValuesRef.current.progress = -1;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
    });

    if (!gl) return;

    glRef.current = gl;

    const vertShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);

    if (!vertShader || !fragShader) return;

    const program = gl.createProgram();
    if (!program) return;

    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      return;
    }

    programRef.current = program;
    gl.useProgram(program);

    uniformsRef.current = {
      u_time: gl.getUniformLocation(program, 'u_time'),
      u_resolution: gl.getUniformLocation(program, 'u_resolution'),
      u_progress: gl.getUniformLocation(program, 'u_progress'),
      u_climax_fade: gl.getUniformLocation(program, 'u_climax_fade'),
      u_blur: gl.getUniformLocation(program, 'u_blur'),
      u_low_perf: gl.getUniformLocation(program, 'u_low_perf'),
    };

    // LOW_PERF detection: high DPR or large canvas (> 2 megapixels)
    const rawDpr = window.devicePixelRatio || 1;
    const megapixels = (canvas.clientWidth * rawDpr * canvas.clientHeight * rawDpr) / 1_000_000;
    const isLowPerf = rawDpr > 2 || megapixels > 2;
    gl.uniform1f(uniformsRef.current.u_low_perf!, isLowPerf ? 1.0 : 0.0);

    // Enable blending for glowing additivity
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    resizeCanvas();
    startTimeRef.current = performance.now();

    // Prefers-reduced-motion: render single static frame
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      gl.uniform1f(uniformsRef.current.u_time!, 0);
      gl.uniform2f(uniformsRef.current.u_resolution!, canvas.width, canvas.height);
      gl.uniform1f(uniformsRef.current.u_progress!, 1.0);
      gl.uniform1f(uniformsRef.current.u_climax_fade!, 0);
      gl.uniform1f(uniformsRef.current.u_blur!, 0);
      gl.clearColor(0.0, 0.0, 0.0, 0.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      return () => {
        gl.deleteProgram(program);
        gl.deleteShader(vertShader);
        gl.deleteShader(fragShader);
      };
    }

    // ── IntersectionObserver: pause rAF when canvas < 10% visible ──
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const wasVisible = isVisibleRef.current;
          isVisibleRef.current = entry.isIntersecting;
          // Resume rAF loop when becoming visible again
          if (!wasVisible && entry.isIntersecting && !isHidden) {
            prevValuesRef.current.progress = -1; // force dirty
            animFrameRef.current = requestAnimationFrame(render);
          }
        }
      },
      { threshold: 0.1 },
    );
    intersectionObserver.observe(canvas);

    let isHidden = false;
    const handleVisibility = () => {
      isHidden = document.hidden;
      if (document.hidden) {
        cancelAnimationFrame(animFrameRef.current);
      } else if (isVisibleRef.current) {
        prevValuesRef.current.progress = -1; // force dirty
        animFrameRef.current = requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const render = () => {
      // Skip if hidden or not visible (IntersectionObserver)
      if (isHidden || !isVisibleRef.current) return;

      if (gl && program) {
        const currentProgress = progressRef.current;
        const currentBlur = blurRef.current;
        const currentClimaxFade = climaxFadeRef.current;
        const prev = prevValuesRef.current;

        // Dirty check: has any uniform changed by > 0.001?
        const progressDirty = Math.abs(currentProgress - prev.progress) > 0.001;
        const blurDirty = Math.abs(currentBlur - prev.blur) > 0.001;
        const climaxFadeDirty = Math.abs(currentClimaxFade - prev.climaxFade) > 0.001;

        // Determine if u_time needs updating:
        // Only update time when blur is low (< 0.01) AND particles could be visible (progress > 0.01)
        const particlesActive = currentBlur < 0.01 && currentProgress > 0.01;
        const needsTimeUpdate = particlesActive;

        const isDirty = progressDirty || blurDirty || climaxFadeDirty || needsTimeUpdate;

        if (isDirty) {
          // Update u_time only when particles need animation
          if (needsTimeUpdate) {
            const elapsed = (performance.now() - startTimeRef.current) / 1000;
            gl.uniform1f(uniformsRef.current.u_time!, elapsed);
          }

          gl.uniform2f(uniformsRef.current.u_resolution!, canvas.width, canvas.height);
          gl.uniform1f(uniformsRef.current.u_progress!, currentProgress);
          gl.uniform1f(uniformsRef.current.u_climax_fade!, currentClimaxFade);
          gl.uniform1f(uniformsRef.current.u_blur!, currentBlur);

          gl.clearColor(0.0, 0.0, 0.0, 0.0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

          // Store current values for next frame comparison
          prev.progress = currentProgress;
          prev.blur = currentBlur;
          prev.climaxFade = currentClimaxFade;
        }
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    resizeObserver.observe(canvas);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      document.removeEventListener('visibilitychange', handleVisibility);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      gl.deleteProgram(program);
      gl.deleteShader(vertShader);
      gl.deleteShader(fragShader);
    };
  }, [compileShader, resizeCanvas, progressRef, climaxFadeRef, blurRef]);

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
        zIndex: 1,
        pointerEvents: 'none',
      }}
    />
  );
}
