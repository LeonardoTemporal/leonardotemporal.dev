/** One dot per test case of the Tensor Ledger evaluation. Only the group sizes are data; positions are a drawing. */
export const groups = [3454, 1079, 726, 18]; // accepted and right, held and right, held and wrong, accepted and wrong
export const total = 5277;
export const held = groups[1] + groups[2];
export type Dot = { x: number; y: number; depth: number };
/** `size` is the diameter of a dot of middle depth, in CSS pixels. */
/** `reach` widens the answer to the pointer on larger drawings. */
export type Layout = { from: Dot[]; to: Dot[]; size: number; reach?: number; delay?: (index: number) => number };

type Options = {
  canvas: HTMLCanvasElement;
  layout: () => Layout;
  /** Whether moving from the first layout to the second also applies the threshold, and so changes colours. */
  sorts: boolean;
  seconds: number;
  /** Height of the swell while the pointer moves, and how far the dots under it step aside. */
  wave: number;
  push: number;
};

const uniforms = ["stage", "pointer", "progress", "intro", "time", "wave", "energy", "push", "reach", "size", "ratio", "sorts", "known", "ok", "bad", "held"];
const vertex = `#version 300 es
in vec3 a_from; in vec3 a_to; in vec2 a_meta;
uniform vec2 u_stage, u_pointer; uniform float u_progress, u_intro, u_time, u_wave, u_energy, u_push, u_reach, u_size, u_ratio, u_sorts, u_known;
uniform vec3 u_ok, u_bad, u_held;
out vec4 v_color;
float ease(float t){ return t < .5 ? 8.*t*t*t*t : 1. - pow(-2.*t+2.,4.)/2.; }
void main(){
  float delay = a_meta.x, group = a_meta.y;
  float turn = ease(clamp(u_progress*1.6 - delay*.6, 0., 1.));
  vec3 p = mix(a_from, a_to, turn);
  float travels = u_sorts > .5 ? step(.5, group) : 1.;
  p.y -= sin(turn*3.14159) * (24. + 90.*fract(delay*7.)) * travels;
  float arrive = 1. - pow(1. - clamp(u_intro*1.5 - delay*.5, 0., 1.), 4.);
  float angle = delay*61.;
  p.xy += vec2(cos(angle), sin(angle)) * (1.-arrive) * (90. + 360.*fract(delay*17.));
  p.y += u_wave * u_energy * p.z * sin(p.x*.0085 + p.z*5. + u_time*1.4);
  vec2 away = p.xy - u_pointer;
  float near = exp(-dot(away,away) / (16000.*u_reach*u_reach)) * u_energy;
  // Outwards only: any lift would show the answer away from the pointer.
  p.xy += (length(away) > .01 ? normalize(away) : vec2(0.)) * near * u_push * u_reach;
  vec2 clip = p.xy / u_stage * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
  float accent = u_sorts > .5 && group > 2.5 ? 1. + turn*1.3 : 1.;
  gl_PointSize = u_size * mix(.62, 1.25, p.z) * accent * (1. + near*.5*u_sorts) * u_ratio;
  vec3 before = group < 1.5 ? u_ok : mix(u_ok, u_bad, u_known);
  vec3 after = group < .5 ? u_ok : group > 2.5 ? u_bad : u_held;
  v_color = vec4(mix(before, after, turn*u_sorts), mix(.34, 1., p.z) * arrive);
}`;
const fragment = `#version 300 es
precision mediump float; in vec4 v_color; out vec4 color;
void main(){ float d = length(gl_PointCoord - .5); float a = v_color.a * (1. - smoothstep(.40, .5, d)); color = vec4(v_color.rgb*a, a); }`;

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const palette = () => ["--ok", "--bad", "--held"].map(token);

function rgb(color: string) {
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3), n => n / 255);
}

function link(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : undefined;
}

/** `known` is 1 once the visitor has asked to see the answers without help; until then every dot looks the same. */
type State = { known: number; progress: number; intro: number; time: number; energy: number; pointer: [number, number] };
type Painter = { tint(): void; place(layout: Layout, width: number, height: number, ratio: number, size: number): void; draw(state: State): void };

function accelerated(gl: WebGL2RenderingContext, o: Options): Painter | undefined {
  const program = link(gl);
  if (!program) return;
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const at = Object.fromEntries(uniforms.map(name => [name, gl.getUniformLocation(program, `u_${name}`)]));
  const attribute = (name: string, parts: number) => {
    const buffer = gl.createBuffer(), index = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, parts, gl.FLOAT, false, 0, 0);
    return (data: Float32Array<ArrayBuffer>) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); };
  };
  const from = attribute("a_from", 3), to = attribute("a_to", 3), meta = attribute("a_meta", 2);
  const flat = (dots: Dot[]) => new Float32Array(dots.flatMap(d => [d.x, d.y, d.depth]));
  return {
    tint() { palette().forEach((color, i) => gl.uniform3fv(at[["ok", "bad", "held"][i]], rgb(color))); },
    place(layout, width, height, ratio, size) {
      gl.viewport(0, 0, width * ratio, height * ratio);
      from(flat(layout.from));
      to(flat(layout.to));
      const delay = layout.delay ?? (i => (i * .61803398875) % 1);
      meta(new Float32Array(groups.flatMap((n, g) => Array<number>(n).fill(g)).flatMap((g, i) => [delay(i), g])));
      gl.uniform2f(at.stage, width, height);
      for (const [name, value] of Object.entries({ ratio, size, wave: o.wave, push: o.push, reach: layout.reach ?? 1, sorts: Number(o.sorts) })) gl.uniform1f(at[name], value);
    },
    draw(s) {
      gl.uniform2f(at.pointer, ...s.pointer);
      for (const name of ["progress", "intro", "time", "energy", "known"] as const) gl.uniform1f(at[name], s[name]);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, total);
    },
  };
}

/** The same dots without a graphics card: no journey between layouts, only the start or the end. */
function plain(ctx: CanvasRenderingContext2D, o: Options): Painter {
  let layout: Layout, box = [0, 0, 1, 1], colors = palette();
  return {
    tint() { colors = palette(); },
    place(next, ...rest) { layout = next; box = rest; },
    draw({ progress, known }) {
      const [width, height, ratio, size] = box, done = progress > .5, [ok, bad, wait] = colors;
      const ends = groups.map((_, i) => groups.slice(0, i + 1).reduce((a, b) => a + b));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      (done ? layout.to : layout.from).forEach((d, i) => {
        const group = ends.findIndex(end => i < end), sorted = done && o.sorts;
        ctx.fillStyle = sorted ? [ok, wait, wait, bad][group] : group < 2 || !known ? ok : bad;
        ctx.globalAlpha = .34 + .66 * d.depth;
        ctx.beginPath();
        ctx.arc(d.x, d.y, size * (.62 + .63 * d.depth) * (sorted && group === 3 ? 2.3 : 1) * .45, 0, Math.PI * 2);
        ctx.fill();
      });
    },
  };
}

export function createField(o: Options) {
  const { canvas } = o;
  const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
  const flat = gl ? undefined : canvas.getContext("2d") ?? undefined;
  let painter = gl ? accelerated(gl, o) : flat && plain(flat, o);
  if (!painter) return;
  const still = !gl || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state: State = { known: 0, progress: 0, intro: still || !o.sorts ? 1 : 0, time: 0, energy: still ? 0 : 1, pointer: [-9999, -9999] };
  let target = 0, last = 0, frame = 0, visible = true, stirred = performance.now() + 2500;

  function place() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2), layout = o.layout();
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    painter?.place(layout, width, height, ratio, layout.size);
    paint();
  }
  const draw = () => painter?.draw(state);
  const paint = () => { painter?.tint(); draw(); };
  function tick(now: number) {
    const passed = Math.min(.05, (now - last) / 1000), step = passed / o.seconds;
    last = now;
    state.time += passed;
    state.intro = Math.min(1, state.intro + passed / 1.7);
    state.progress += Math.max(-step, Math.min(step, target - state.progress));
    // Movement answers the visitor and then settles, so nothing loops forever.
    const wanted = now - stirred < 1200 ? 1 : 0;
    state.energy += (wanted - state.energy) * Math.min(1, passed * (wanted ? 5 : .8));
    draw();
    const moving = state.intro < 1 || state.progress !== target || state.energy > .004;
    frame = visible && moving ? requestAnimationFrame(tick) : 0;
  }
  function wake() {
    if (frame || !visible || still) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  addEventListener("pointermove", event => {
    if (still || !visible || event.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    if (event.clientY < box.top || event.clientY > box.bottom) return;
    state.pointer = [event.clientX - box.left, event.clientY - box.top];
    stirred = performance.now();
    wake();
  }, { passive: true });
  canvas.addEventListener("webglcontextlost", event => { event.preventDefault(); painter = undefined; });
  canvas.addEventListener("webglcontextrestored", () => { painter = gl ? accelerated(gl, o) : undefined; place(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(canvas);
  new ResizeObserver(place).observe(canvas);
  new MutationObserver(paint).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  place();
  wake();
  return {
    /** Changes happen at once: less motion was asked for, or there is no graphics card. */
    still,
    /** Travels to the second layout, or back to the first. */
    go(there: boolean, jump = false) {
      target = there ? 1 : 0;
      if (!there && o.sorts) state.known = 1;
      stirred = performance.now();
      if (still || jump) { state.progress = target; draw(); }
      wake();
    },
  };
}
