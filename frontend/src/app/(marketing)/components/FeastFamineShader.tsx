'use client';

import { useEffect, useRef, useCallback } from 'react';

/**
 * FeastFamineShader — WebGL2 procedural sine wave graph
 *
 * Full-screen WebGL shader with:
 * - Organic procedural sine wave path (SDF-based)
 * - Animated drawing controlled by u_progress (0.0 to 1.0)
 * - Volumetric glow and particle emissions at the leading edge
 * - Climax fade down functionality via u_climax_fade
 * - Desert Mirage aesthetic colors (Amber to Coral)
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

// 2D Value Noise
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

// Organic Wave Function
float getWaveY(float x) {
  // 5.1 cycles, phase -2.82 places first peak at x≈0.137 to match labels
  float freq = 6.28318 * 5.1; 
  float y = sin(x * freq - 2.82) * 0.25;
  // Static organic noise — same organic feel, no drift
  y += (noise1(x * 10.0) - 0.5) * 0.04;
  y += (noise1(x * 25.0) - 0.5) * 0.015;
  return y;
}

// Derivative for uniform thickness
float getWaveDy(float x) {
  float h = 0.001;
  return (getWaveY(x + h) - getWaveY(x - h)) / (2.0 * h);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  // Map x directly to uv.x to match container bounds
  float waveX = uv.x; 
  
  // Center Y
  float waveY = getWaveY(waveX);
  float waveDy = getWaveDy(waveX);
  
  // Distance to the wave (approximate SDF for heightfield)
  float distY = uv.y - 0.5 - waveY;
  float d = abs(distY) / sqrt(1.0 + waveDy * waveDy);
  
  // Base line thickness and glow
  float lineThickness = 0.003;
  
  // Reveal logic
  float progressX = u_progress;
  // If we're past the drawn line, it's 0. 
  // We use a small smoothstep for antialiasing the tip.
  float drawAlpha = 1.0 - smoothstep(progressX, progressX + 0.02, waveX);
  
  // Leading edge glow - must decay vertically away from the wave to avoid a vertical bar
  float tipDistX = abs(waveX - progressX);
  // True distance to the tip point
  vec2 tipPoint = vec2(progressX, 0.5 + getWaveY(progressX));
  vec2 currentPoint = vec2(waveX, uv.y);
  // Scale distance by aspect ratio roughly to make it circular
  float aspect = u_resolution.x / u_resolution.y;
  float tipDist = length((currentPoint - tipPoint) * vec2(1.0, 1.0));
  
  float tipGlow = 0.01 / (tipDist * tipDist + 0.005);
  tipGlow *= exp(-tipDist * 15.0); // localize the glow tightly around the tip
  tipGlow *= drawAlpha; // Don't glow ahead of the tip
  
  // Base line core
  float core = smoothstep(lineThickness, lineThickness * 0.5, d);
  
  // Outer glow
  float outerGlow = 0.005 / (d + 0.005);
  outerGlow *= outerGlow;
  
  // Combine line intensity
  float intensity = (core * 0.8 + outerGlow * 0.3 + tipGlow * 1.5) * drawAlpha;
  
  // Colors
  vec3 amber = vec3(0.91, 0.64, 0.27); // #E8A445
  vec3 coral = vec3(0.878, 0.424, 0.365); // #E06C5D
  
  // Color gradient across the screen
  vec3 waveColor = mix(amber, coral, uv.x);
  
  // Particle emissions at leading edge
  float particles = 0.0;
  if (drawAlpha > 0.0 && tipDist < 0.1) {
    // Generate some procedural particles around the tip
    vec2 pUv = uv * vec2(100.0, 50.0);
    vec2 pId = floor(pUv);
    vec2 pF = fract(pUv);
    
    vec2 randDir = hash2(pId) - 0.5;
    float pSpeed = 0.5 + hash(pId.x * 3.0 + pId.y) * 0.5;
    
    // Animate particle position
    vec2 pPos = pF - 0.5 - randDir * fract(u_time * pSpeed);
    float pDist = length(pPos);
    
    float p = smoothstep(0.15, 0.05, pDist);
    
    // Only show particles close to the wave and tip
    p *= smoothstep(0.05, 0.0, abs(d)); // near the line
    p *= smoothstep(0.1, 0.0, tipDist); // near the tip
    p *= hash(pId.x + pId.y * 37.0) > 0.8 ? 1.0 : 0.0; // sparsity
    
    particles += p;
  }
  
  // Final color composition
  vec3 finalColor = waveColor * intensity;
  finalColor += coral * particles * 2.0;
  
  // Climax fade (when climax is active, graph fades to 30%)
  float finalOpacity = mix(1.0, 0.3, u_climax_fade);
  
  // Output with pre-multiplied alpha or just transparent background
  // The background is drawn by the CSS, this canvas is transparent
  fragColor = vec4(finalColor * finalOpacity, intensity * finalOpacity + particles * finalOpacity);
}
`;

interface FeastFamineShaderProps {
  className?: string;
  progressRef: React.MutableRefObject<number>;
  climaxFadeRef: React.MutableRefObject<number>;
}

export function FeastFamineShader({ className, progressRef, climaxFadeRef }: FeastFamineShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGL2RenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const animFrameRef = useRef<number>(0);
  const startTimeRef = useRef(0);
  const uniformsRef = useRef<Record<string, WebGLUniformLocation | null>>({});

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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true, // Use premultiplied for better blending of glow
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
    };

    // Enable blending for glowing additivity
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    resizeCanvas();
    startTimeRef.current = performance.now();

    // Phase 5: If prefers-reduced-motion, render a single static frame and stop
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      gl.uniform1f(uniformsRef.current.u_time!, 0);
      gl.uniform2f(uniformsRef.current.u_resolution!, canvas.width, canvas.height);
      gl.uniform1f(uniformsRef.current.u_progress!, 1.0); // Show fully drawn graph
      gl.uniform1f(uniformsRef.current.u_climax_fade!, 0);
      gl.clearColor(0.0, 0.0, 0.0, 0.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      return () => {
        gl.deleteProgram(program);
        gl.deleteShader(vertShader);
        gl.deleteShader(fragShader);
      };
    }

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
        
        // We read from refs directly if needed, but since we update uniforms via useEffect below,
        // we mainly just update time here.
        gl.uniform1f(uniformsRef.current.u_time!, elapsed);
        
        // Update uniforms directly from refs
        gl.uniform2f(uniformsRef.current.u_resolution!, canvas.width, canvas.height);
        gl.uniform1f(uniformsRef.current.u_progress!, progressRef.current);
        gl.uniform1f(uniformsRef.current.u_climax_fade!, climaxFadeRef.current);
        
        // Clear canvas
        gl.clearColor(0.0, 0.0, 0.0, 0.0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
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
      resizeObserver.disconnect();
      gl.deleteProgram(program);
      gl.deleteShader(vertShader);
      gl.deleteShader(fragShader);
    };
  }, [compileShader, resizeCanvas, progressRef, climaxFadeRef]);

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
        pointerEvents: 'none', // Allow clicks to pass through
      }}
    />
  );
}
