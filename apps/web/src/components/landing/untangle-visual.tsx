"use client";

import { useEffect, useRef, useState, type JSX } from "react";
import { glFragment, glVertex, wgsl } from "./untangle-shaders";

export type UntangleColors = { ground: string; ink: string; inkSoft: string; accent: string };
type Props = { colors: UntangleColors; className?: string; paused?: boolean; label?: string };
type Renderer = {
  draw: (data: Float32Array, width: number, height: number, time: number) => void;
  destroy: () => void;
};
type Control = { update: () => void; replay: () => void };
const COUNT = 120;
const LOOP = 11.7;
const LIMIT = LOOP * 3;

function rgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  const full =
    value.length === 3
      ? value
          .split("")
          .map((part) => part + part)
          .join("")
      : value;
  const number = Number.parseInt(full, 16);
  return Number.isFinite(number)
    ? [((number >> 16) & 255) / 255, ((number >> 8) & 255) / 255, (number & 255) / 255]
    : [0, 0, 0];
}

// Each row is normalized independently, preserving the same word identities in both states.
function layout(width: number, height: number, ratio: number): Float32Array {
  const compact = height / ratio < 140;
  const count = compact ? 60 : COUNT;
  let seed = 48271;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const weights = Array.from({ length: count }, () => 0.55 + random());
  const data = new Float32Array(count * 12);
  const usableWidth = width * 0.76;
  const denseTop = height * 0.24;
  const denseStep = height * (compact ? 0.075 : 0.038);
  const clearTop = height * 0.12;
  const clearStep = height * (compact ? 0.08 : 0.057);
  const minHeight = (compact ? 5 : 6) * ratio;
  for (let row = 0; row < count / 10; row++) {
    const rowWeights = weights.slice(row * 10, row * 10 + 10);
    const sum = rowWeights.reduce((a, b) => a + b, 0);
    const gap = usableWidth * 0.008;
    let x = width * 0.12;
    for (let col = 0; col < 10; col++) {
      const i = row * 10 + col;
      const wordWidth = ((usableWidth - gap * 9) * weights[i]!) / sum;
      const offset = i * 12;
      data.set(
        [
          x + wordWidth / 2 + (random() - 0.5) * gap,
          denseTop + row * denseStep + (random() - 0.5) * denseStep * 0.14,
          wordWidth,
          Math.max(minHeight, denseStep * 0.62),
        ],
        offset,
      );
      data[offset + 8] = ((random() - 0.5) * Math.PI) / 15;
      data[offset + 9] = i % 4 === 3 ? 0 : 1;
      data[offset + 11] = i / (count - 1);
      x += wordWidth + gap;
    }
  }
  const visible = Array.from({ length: count }, (_, i) => i).filter((i) => i % 4 !== 3);
  for (let chunk = 0; chunk < 3; chunk++) {
    const lengths = compact ? [3, 6, 6] : [6, 12, 12];
    let index = chunk * (compact ? 15 : 30);
    for (let line = 0; line < 3; line++) {
      const indices = visible.slice(index, index + lengths[line]!);
      const total = indices.reduce((sum, i) => sum + weights[i]!, 0);
      const lineWidth = usableWidth * (line === 0 ? 0.52 : line === 1 ? 0.96 : 0.79);
      const gap = usableWidth * 0.012;
      let x = width * 0.12;
      for (const i of indices) {
        const wordWidth = ((lineWidth - gap * (indices.length - 1)) * weights[i]!) / total;
        const offset = i * 12;
        data.set(
          [
            x + wordWidth / 2,
            clearTop + (chunk * (compact ? 3.1 : 3.65) + line) * clearStep,
            wordWidth,
            Math.max(minHeight, clearStep * (line === 0 ? 0.72 : 0.62)),
          ],
          offset + 4,
        );
        data[offset + 10] = line === 0 ? 1 : 0;
        x += wordWidth + gap;
      }
      index += lengths[line]!;
    }
  }
  // Removed words travel with their nearest surviving neighbor before fading away.
  for (let i = 3; i < count; i += 4)
    data.set(data.slice((i - 1) * 12 + 4, (i - 1) * 12 + 8), i * 12 + 4);
  return data;
}

function composedStill(data: Float32Array, width: number): Float32Array {
  const count = data.length / 12;
  const result = new Float32Array(data.length * 2);
  const placements = new Map<number, { x: number; width: number }>();
  const visible = Array.from({ length: count }, (_, i) => i).filter((i) => i % 4 !== 3);
  const compact = count < COUNT;
  const lengths = compact ? [3, 6, 6] : [6, 12, 12];
  const limits = compact ? [3, 4, 4] : [4, 7, 7];
  for (let chunk = 0; chunk < 3; chunk++) {
    let index = chunk * (compact ? 15 : 30);
    for (let line = 0; line < 3; line++) {
      const indices = visible.slice(index, index + limits[line]!);
      const total = indices.reduce((sum, i) => sum + data[i * 12 + 6]!, 0);
      const lineWidth = width * 0.76 * (line === 0 ? 0.52 : line === 1 ? 0.96 : 0.79);
      const gap = width * 0.76 * 0.012;
      let x = width * 0.12;
      for (const i of indices) {
        const wordWidth = ((lineWidth - gap * (indices.length - 1)) * data[i * 12 + 6]!) / total;
        placements.set(i, { x: x + wordWidth / 2, width: wordWidth });
        x += wordWidth + gap;
      }
      index += lengths[line]!;
    }
  }
  for (let i = 0; i < count; i++) {
    const offset = i * 12;
    const left = data.slice(offset, offset + 12);
    left[0] = width * 0.04 + left[0]! * 0.43;
    left[2] = left[2]! * 0.43;
    left.set(left.slice(0, 4), 4);
    left[9] = 1;
    left[10] = 0;
    left[11] = -1;
    result.set(left, offset);
    const right = data.slice(offset, offset + 12);
    const placement = placements.get(i);
    right[4] = width * 0.53 + (placement?.x ?? right[4]!) * 0.43;
    right[6] = (placement?.width ?? right[6]!) * 0.43;
    if (!placement) right[9] = 0;
    right.set(right.slice(4, 8), 0);
    right[8] = 0;
    result.set(right, data.length + offset);
  }
  return result;
}

function progress(time: number, stagger: number): number {
  const ease = (t: number) => {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
  };
  if (stagger < 0 || time < 1.6) return 0;
  if (time < 4.8) return ease((time - 1.6 - stagger * 0.8) / 2.4);
  if (time < 9.3) return 1;
  return 1 - ease((time - 9.3) / 2.4);
}

function canvasRenderer(canvas: HTMLCanvasElement, colors: UntangleColors): Renderer | undefined {
  let ctx: CanvasRenderingContext2D | null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    return;
  }
  if (!ctx) return;
  const soft = rgb(colors.inkSoft),
    accent = rgb(colors.accent);
  return {
    draw(data, width, height, time) {
      ctx.fillStyle = colors.ground;
      ctx.fillRect(0, 0, width, height);
      for (let i = 0; i < data.length / 12; i++) {
        const o = i * 12,
          p = progress(time, data[o + 11]!);
        const mix = (a: number, b: number) => a + (b - a) * p;
        const x = mix(data[o]!, data[o + 4]!),
          y = mix(data[o + 1]!, data[o + 5]!);
        const w = mix(data[o + 2]!, data[o + 6]!),
          h = mix(data[o + 3]!, data[o + 7]!);
        const key = data[o + 10]! * p;
        ctx.globalAlpha = mix(1, data[o + 9]!);
        ctx.fillStyle = `rgb(${soft.map((v, n) => Math.round((v + (accent[n]! - v) * key) * 255)).join(" ")})`;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(data[o + 8]! * (1 - p));
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
    destroy() {},
  };
}

function webglRenderer(canvas: HTMLCanvasElement, colors: UntangleColors): Renderer | undefined {
  let gl: WebGL2RenderingContext | null;
  try {
    gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  } catch {
    return;
  }
  if (!gl) return;
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("shader unavailable");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      throw new Error("shader failed");
    }
    return shader;
  };
  let vertex: WebGLShader | null = null,
    fragment: WebGLShader | null = null,
    program: WebGLProgram | null = null,
    buffer: WebGLBuffer | null = null;
  try {
    vertex = compile(gl.VERTEX_SHADER, glVertex);
    fragment = compile(gl.FRAGMENT_SHADER, glFragment);
    program = gl.createProgram();
    buffer = gl.createBuffer();
    if (!program || !buffer) throw new Error("GPU resource unavailable");
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("program failed");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.uniform3fv(gl.getUniformLocation(program, "softInk"), rgb(colors.inkSoft));
    gl.uniform3fv(gl.getUniformLocation(program, "accent"), rgb(colors.accent));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const scene = gl.getUniformLocation(program, "scene"),
      ground = rgb(colors.ground);
    const finalProgram = program,
      finalBuffer = buffer,
      finalVertex = vertex,
      finalFragment = fragment;
    return {
      draw(data, width, height, time) {
        gl.viewport(0, 0, width, height);
        gl.clearColor(...ground, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(finalProgram);
        gl.bindBuffer(gl.ARRAY_BUFFER, finalBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        gl.uniform3f(scene, width, height, time);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / 12);
      },
      destroy() {
        gl.deleteBuffer(finalBuffer);
        gl.deleteProgram(finalProgram);
        gl.deleteShader(finalVertex);
        gl.deleteShader(finalFragment);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      },
    };
  } catch {
    if (buffer) gl.deleteBuffer(buffer);
    if (program) gl.deleteProgram(program);
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return;
  }
}

type GpuBuffer = { destroy(): void };
type GpuPipeline = { getBindGroupLayout(index: number): unknown };
type GpuPass = {
  setPipeline(pipeline: GpuPipeline): void;
  setBindGroup(index: number, group: unknown): void;
  setVertexBuffer(index: number, buffer: GpuBuffer): void;
  draw(vertices: number, instances: number): void;
  end(): void;
};
type GpuDevice = {
  queue: {
    writeBuffer(buffer: GpuBuffer, offset: number, data: Float32Array): void;
    submit(commands: unknown[]): void;
  };
  createBuffer(descriptor: unknown): GpuBuffer;
  createShaderModule(descriptor: unknown): unknown;
  createRenderPipelineAsync(descriptor: unknown): Promise<GpuPipeline>;
  createBindGroup(descriptor: unknown): unknown;
  createCommandEncoder(): { beginRenderPass(descriptor: unknown): GpuPass; finish(): unknown };
  destroy(): void;
};
type GpuApi = {
  requestAdapter(): Promise<{ requestDevice(): Promise<GpuDevice> } | null>;
  getPreferredCanvasFormat(): string;
};
type GpuContext = {
  configure(descriptor: unknown): void;
  getCurrentTexture(): { createView(): unknown };
  unconfigure(): void;
};

async function webgpuRenderer(
  canvas: HTMLCanvasElement,
  colors: UntangleColors,
): Promise<Renderer | undefined> {
  const gpu = (navigator as unknown as { gpu?: GpuApi }).gpu;
  if (!gpu) return;
  let device: GpuDevice | undefined;
  let instances: GpuBuffer | undefined;
  let uniform: GpuBuffer | undefined;
  let context: GpuContext | null = null;
  try {
    const adapter = await gpu.requestAdapter();
    if (!adapter) return;
    device = await adapter.requestDevice();
    const shader = device.createShaderModule({ code: wgsl });
    const format = gpu.getPreferredCanvasFormat();
    const pipeline = await device.createRenderPipelineAsync({
      layout: "auto",
      vertex: {
        module: shader,
        entryPoint: "vertex",
        buffers: [
          {
            arrayStride: 48,
            stepMode: "instance",
            attributes: [0, 1, 2].map((i) => ({
              shaderLocation: i,
              offset: i * 16,
              format: "float32x4",
            })),
          },
        ],
      },
      fragment: {
        module: shader,
        entryPoint: "fragment",
        targets: [
          {
            format,
            blend: {
              color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha" },
              alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" },
            },
          },
        ],
      },
      primitive: { topology: "triangle-strip" },
    });
    instances = device.createBuffer({ size: COUNT * 2 * 48, usage: 0x20 | 0x08 });
    uniform = device.createBuffer({ size: 48, usage: 0x40 | 0x08 });
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniform } }],
    });
    context = (canvas as unknown as { getContext(kind: "webgpu"): GpuContext | null }).getContext(
      "webgpu",
    );
    if (!context) throw new Error("GPU canvas unavailable");
    context.configure({ device, format, alphaMode: "opaque" });
    const gpuDevice = device,
      gpuContext = context,
      words = instances,
      scene = uniform;
    const ground = rgb(colors.ground),
      soft = rgb(colors.inkSoft),
      accent = rgb(colors.accent);
    return {
      draw(data, width, height, time) {
        gpuDevice.queue.writeBuffer(words, 0, data);
        gpuDevice.queue.writeBuffer(
          scene,
          0,
          new Float32Array([width, height, time, 0, ...soft, 1, ...accent, 1]),
        );
        const encoder = gpuDevice.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: gpuContext.getCurrentTexture().createView(),
              clearValue: { r: ground[0], g: ground[1], b: ground[2], a: 1 },
              loadOp: "clear",
              storeOp: "store",
            },
          ],
        });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, group);
        pass.setVertexBuffer(0, words);
        pass.draw(4, data.length / 12);
        pass.end();
        gpuDevice.queue.submit([encoder.finish()]);
      },
      destroy() {
        gpuContext.unconfigure();
        words.destroy();
        scene.destroy();
        gpuDevice.destroy();
      },
    };
  } catch {
    context?.unconfigure();
    instances?.destroy();
    uniform?.destroy();
    device?.destroy();
    return;
  }
}

export function UntangleVisual({ colors, className, paused = false, label }: Props): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<Control | null>(null);
  const optionsRef = useRef({ paused, manual: false });
  const [manual, setManual] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    optionsRef.current = { paused, manual };
    controlRef.current?.update();
  }, [paused, manual]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false,
      visible = true,
      reduce = false,
      frame = 0,
      elapsed = 0,
      previous = 0;
    let renderer: Renderer | undefined, canvas: HTMLCanvasElement | undefined;
    let data: Float32Array = new Float32Array(),
      still: Float32Array = new Float32Array(),
      width = 0,
      height = 0;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const draw = () => {
      if (renderer && width && height)
        renderer.draw(
          reduce || elapsed >= LIMIT ? still : data,
          width,
          height,
          reduce || elapsed >= LIMIT ? 5 : elapsed % LOOP,
        );
    };
    const allowed = () =>
      !disposed &&
      !reduce &&
      visible &&
      !document.hidden &&
      !optionsRef.current.paused &&
      !optionsRef.current.manual &&
      elapsed < LIMIT;
    const tick = (now: number) => {
      frame = 0;
      if (!allowed()) {
        previous = 0;
        return;
      }
      if (previous) elapsed = Math.min(LIMIT, elapsed + (now - previous) / 1000);
      previous = now;
      if (elapsed >= LIMIT) {
        elapsed = LIMIT;
        draw();
        setManual(true);
        previous = 0;
        return;
      }
      draw();
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      draw();
      if (allowed() && renderer) frame = requestAnimationFrame(tick);
    };
    controlRef.current = {
      update,
      replay: () => {
        if (elapsed >= LIMIT) elapsed = 0;
      },
    };
    const resize = () => {
      if (!canvas) return;
      const rect = container.getBoundingClientRect(),
        ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width * ratio));
      height = Math.max(1, Math.round(rect.height * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      data = layout(width, height, ratio);
      still = composedStill(data, width);
      update();
    };
    const motionChange = () => {
      reduce = media.matches;
      setReduced(reduce);
      update();
    };
    const intersection = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? false;
      update();
    });
    const observer = new ResizeObserver(resize);
    media.addEventListener("change", motionChange);
    document.addEventListener("visibilitychange", update);
    intersection.observe(container);
    observer.observe(container);
    motionChange();
    const newCanvas = () => {
      const element = document.createElement("canvas");
      element.style.cssText = "display:block;width:100%;height:100%";
      element.setAttribute("aria-hidden", "true");
      return element;
    };
    void (async () => {
      let candidate = newCanvas();
      const gpuAttempt = webgpuRenderer(candidate, colors);
      let timeout = 0;
      let timedOut = false;
      const fallback = new Promise<undefined>((resolve) => {
        timeout = window.setTimeout(() => {
          timedOut = true;
          resolve(undefined);
        }, 2000);
      });
      let result = await Promise.race([gpuAttempt, fallback]);
      window.clearTimeout(timeout);
      if (timedOut) void gpuAttempt.then((late) => late?.destroy());
      if (disposed) {
        result?.destroy();
        return;
      }
      if (!result) {
        candidate = newCanvas();
        result = webglRenderer(candidate, colors);
      }
      if (!result) {
        candidate = newCanvas();
        result = canvasRenderer(candidate, colors);
      }
      if (disposed) {
        result?.destroy();
        return;
      }
      if (!result) return;
      canvas = candidate;
      renderer = result;
      container.insertBefore(candidate, container.firstChild);
      resize();
    })();
    return () => {
      disposed = true;
      controlRef.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      intersection.disconnect();
      media.removeEventListener("change", motionChange);
      document.removeEventListener("visibilitychange", update);
      renderer?.destroy();
      canvas?.remove();
    };
  }, [colors.ground, colors.ink, colors.inkSoft, colors.accent]);

  const stopped = paused || manual;
  // The label lives on a sibling with role="img" so the pause button stays reachable by assistive tech.
  return (
    <div
      ref={containerRef}
      className={className}
      style={{ position: "relative", width: "100%", height: "100%", background: colors.ground }}
    >
      <span
        role="img"
        aria-label={
          label ??
          "A dense paragraph untangles into short, spaced lines with one key idea highlighted"
        }
        style={{ position: "absolute", inset: 0 }}
      />
      {!reduced && (
        <button
          type="button"
          className="untangle-toggle"
          aria-pressed={stopped}
          aria-label={stopped ? "Play animation" : "Pause animation"}
          disabled={paused}
          onClick={() => {
            if (manual) controlRef.current?.replay();
            setManual(!manual);
          }}
          onFocus={(event) => {
            event.currentTarget.style.outline = `2px solid ${colors.accent}`;
          }}
          onBlur={(event) => {
            event.currentTarget.style.outline = "";
          }}
          style={{
            position: "absolute",
            right: 8,
            bottom: 8,
            width: 44,
            height: 44,
            display: "grid",
            placeItems: "center",
            border: `2px solid ${colors.ink}`,
            borderRadius: 0,
            background: colors.ground,
            color: colors.ink,
            cursor: paused ? "default" : "pointer",
            outlineOffset: 2,
          }}
        >
          {stopped ? (
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M4 2.5v11l9-5.5z" />
            </svg>
          ) : (
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M3.5 2.5h3v11h-3zm6 0h3v11h-3z" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}
