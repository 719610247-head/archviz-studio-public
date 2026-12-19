import { matrix, corners, faces, basis, dot, sub, project } from './camera.js';
const paper = [.89, .906, .901],
  ink = [.47, .50, .50];
const grid = [];
for (let i = -40; i <= 40; i++) {
  const c = i === 0 ? [.67, .71, .71] : i % 5 === 0 ? [.76, .79, .78] : [.82, .84, .83];
  grid.push([[-40, -.012, i], [40, -.012, i], c], [[i, -.012, -40], [i, -.012, 40], c]);
}
function geometry(s) {
  const pts = corners(s.dims),
    tris = [],
    lines = [];
  for (const face of faces) {
    const [a, b, c, d] = face.ids;
    for (const i of [a, b, c, a, c, d]) tris.push(...pts[i], ...face.color);
    for (const [i, j] of [[a, b], [b, c], [c, d], [d, a]]) lines.push(...pts[i], ...ink, ...pts[j], ...ink);
  }
  return {
    tris,
    lines
  };
}
function gpu(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    preserveDrawingBuffer: true
  });
  if (!gl) throw Error('WebGL 2 unavailable');
  const p = gl.createProgram(),
    shaders = [],
    buffers = [];
  function dispose() {
    for (const b of buffers) gl.deleteBuffer(b);
    for (const sh of shaders) gl.deleteShader(sh);
    gl.deleteProgram(p);
  }
  try {
    for (const [type, src] of [[gl.VERTEX_SHADER, `#version 300 es
 layout(location=0) in vec3 pos; layout(location=1) in vec3 color;
 uniform mat4 camera; out vec3 col; out vec2 ground;
 void main(){gl_Position=camera*vec4(pos,1.);col=color;ground=pos.xz;}`], [gl.FRAGMENT_SHADER, `#version 300 es
 precision highp float; in vec3 col; in vec2 ground; uniform bool gridPass; out vec4 pixel;
 void main(){float fade=gridPass?smoothstep(12.,37.,length(ground)):0.;pixel=vec4(mix(col,vec3(.89,.906,.901),fade),1.);}`]]) {
      const sh = gl.createShader(type);
      shaders.push(sh);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const uniform = gl.getUniformLocation(p, 'camera'),
      gridPass = gl.getUniformLocation(p, 'gridPass');
    for (let i = 0; i < 3; i++) buffers.push(gl.createBuffer());
    const data = grid.flatMap(([a, b, c]) => [...a, ...c, ...b, ...c]);
    let dims = '',
      counts = [];
    function upload(i, values) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
      counts[i] = values.length / 6;
    }
    upload(0, data);
    function draw(i, type) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.drawArrays(type, 0, counts[i]);
    }
    return {
      kind: 'WebGL 2',
      dispose,
      draw(s) {
        if (dims !== s.dims.join()) {
          dims = s.dims.join();
          const g = geometry(s);
          upload(1, g.tris);
          upload(2, g.lines);
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(...paper, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(p);
        gl.uniformMatrix4fv(uniform, false, new Float32Array(matrix(s)));
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.enableVertexAttribArray(0);
        gl.enableVertexAttribArray(1);
        gl.uniform1i(gridPass, 1);
        draw(0, gl.LINES);
        gl.uniform1i(gridPass, 0);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1, 1);
        draw(1, gl.TRIANGLES);
        gl.disable(gl.POLYGON_OFFSET_FILL);
        draw(2, gl.LINES);
      }
    };
  } catch (e) {
    dispose();
    throw e;
  }
}
const css = c => 'rgb(' + c.map(x => Math.round(x * 255)).join(',') + ')';
function software(canvas) {
  const ctx = canvas.getContext('2d', {
    alpha: false
  });
  return {
    kind: '兼容视口',
    dispose() {},
    draw(s) {
      const w = canvas.width,
        h = canvas.height,
        m = matrix(s),
        {
          E,
          F
        } = basis(s),
        depth = v => dot(sub(v, E), F);
      const px = v => {
        const [x, y] = project(m, v);
        return [(1 + x) * w / 2, (1 - y) * h / 2];
      };
      const cut = (a, b) => {
        const t = (.021 - depth(a)) / (depth(b) - depth(a));
        return a.map((v, i) => v + (b[i] - v) * t);
      };
      ctx.fillStyle = css(paper);
      ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (let [a, b, c] of grid) {
        if (depth(a) < .021 && depth(b) < .021) continue;
        if (depth(a) < .021) a = cut(a, b);else if (depth(b) < .021) b = cut(b, a);
        ctx.strokeStyle = css(c);
        ctx.beginPath();
        ctx.moveTo(...px(a));
        ctx.lineTo(...px(b));
        ctx.stroke();
      }
      const pts = corners(s.dims);
      const depthOf = f => f.ids.reduce((a, i) => a + depth(pts[i]), 0);
      for (const face of [...faces].sort((a, b) => depthOf(b) - depthOf(a))) {
        const vs = face.ids.map(i => pts[i]),
          clipped = [];
        vs.forEach((a, i) => {
          const b = vs[(i + 1) % vs.length];
          if (depth(a) >= .021) clipped.push(a);
          if (depth(a) >= .021 !== depth(b) >= .021) clipped.push(cut(a, b));
        });
        if (clipped.length < 3) continue;
        ctx.beginPath();
        clipped.map(px).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.fillStyle = css(face.color);
        ctx.fill();
        ctx.strokeStyle = css(ink);
        ctx.stroke();
      }
    }
  };
}
export function renderer(canvas, onChange, force = false) {
  const backup = document.createElement('canvas');
  canvas.after(backup);
  backup.hidden = true;
  let engine,
    active = canvas;
  function setup(useFallback) {
    engine?.dispose();
    try {
      if (useFallback) throw Error();
      engine = gpu(canvas);
      active = canvas;
    } catch {
      engine = software(backup);
      active = backup;
    }
    canvas.hidden = active !== canvas;
    backup.hidden = active !== backup;
    onChange?.(engine.kind);
  }
  const lost = e => {
      e.preventDefault();
      setup(true);
    },
    restored = () => setup(false);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  setup(force);
  return {
    get active() {
      return active;
    },
    get kind() {
      return engine.kind;
    },
    draw(s, w, h) {
      if (active.width !== w) active.width = w;
      if (active.height !== h) active.height = h;
      engine.draw(s);
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      engine.dispose();
      backup.remove();
    }
  };
}
