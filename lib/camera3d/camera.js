export const modes = {
  one: '一点透视',
  two: '两点透视',
  three: '三点／自由透视',
  standard: '标准正投影',
  iso: '等轴测',
  axon: '自定义轴测'
};
export const deg = Math.PI / 180;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const add = (a, b) => a.map((x, i) => x + b[i]);
export const sub = (a, b) => a.map((x, i) => x - b[i]);
export const mul = (a, s) => a.map(x => x * s);
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export const ortho = s => ['standard', 'iso', 'axon'].includes(s.mode);
export const fov = f => 2 * Math.atan(18 / f) / deg;
export const focal = h => 18 / Math.tan(h * deg / 2);
export const initial = () => ({
  mode: 'two',
  az: 34,
  pitch: 0,
  roll: 0,
  target: [0, 5.4, 0],
  pivot: [0, 2, 0],
  dist: 16,
  focal: 35,
  span: 15,
  sx: 0,
  sy: .29,
  ratio: 1.5,
  dims: [7, 4.4, 3.8]
});
export const faces = [{
  ids: [0, 1, 5, 4],
  n: [0, 0, -1],
  label: '背',
  color: [.80, .82, .82]
}, {
  ids: [2, 3, 7, 6],
  n: [0, 0, 1],
  label: '前',
  color: [.95, .945, .92]
}, {
  ids: [3, 0, 4, 7],
  n: [-1, 0, 0],
  label: '左',
  color: [.82, .84, .84]
}, {
  ids: [1, 2, 6, 5],
  n: [1, 0, 0],
  label: '右',
  color: [.78, .805, .825]
}, {
  ids: [4, 5, 6, 7],
  n: [0, 1, 0],
  label: '上',
  color: [.995, .99, .965]
}, {
  ids: [0, 1, 2, 3],
  n: [0, -1, 0],
  label: '下',
  color: [.71, .73, .73]
}];
export const corners = ([l, w, h]) => [0, h].flatMap(y => [[-l / 2, y, -w / 2], [l / 2, y, -w / 2], [l / 2, y, w / 2], [-l / 2, y, w / 2]]);
export function basis(s) {
  const a = s.az * deg,
    p = s.pitch * deg,
    r = s.roll * deg;
  const F = [-Math.sin(a) * Math.cos(p), Math.sin(p), -Math.cos(a) * Math.cos(p)];
  const R = [Math.cos(a), 0, -Math.sin(a)],
    U = [Math.sin(a) * Math.sin(p), Math.cos(p), Math.cos(a) * Math.sin(p)];
  return {
    F,
    R: add(mul(R, Math.cos(r)), mul(U, Math.sin(r))),
    U: add(mul(R, -Math.sin(r)), mul(U, Math.cos(r))),
    E: sub(s.target, mul(F, s.dist))
  };
}
export function matrix(s) {
  const {
      R,
      U,
      F,
      E
    } = basis(s),
    rows = [R, U, F].map(v => [...v, -dot(v, E)]),
    w = [0, 0, 0, 1];
  const n = .02,
    far = 4000,
    parallel = ortho(s),
    den = parallel ? w : rows[2],
    k = parallel ? 2 / s.span : s.focal / 18;
  const mat = [add(mul(rows[0], k), mul(den, 2 * s.sx)), add(mul(rows[1], k * s.ratio), mul(den, 2 * s.sy)), parallel ? add(mul(rows[2], 2 / (far - n)), mul(w, -(far + n) / (far - n))) : add(mul(rows[2], (far + n) / (far - n)), mul(w, -2 * far * n / (far - n))), den];
  return w.flatMap((_, i) => mat.map(row => row[i]));
}
export function project(m, v) {
  const p = [...v, 1],
    q = [0, 1, 2, 3].map(j => p.reduce((a, x, i) => a + x * m[i * 4 + j], 0));
  return q.slice(0, 3).map(x => x / q[3]);
}
export function bounds(s) {
  const m = matrix(s),
    vs = corners(s.dims).map(v => project(m, v)),
    axes = [0, 1].map(i => [Math.min(...vs.map(v => v[i])), Math.max(...vs.map(v => v[i]))]);
  return {
    center: axes.map(([a, b]) => (a + b) / 2),
    size: Math.max(...axes.map(([a, b]) => (b - a) / 2))
  };
}
// Match the projected bounding box center and its limiting dimension while the view turns.
export function frame(s, goal) {
  const {
    F
  } = basis(s);
  const front = Math.max(...corners(s.dims).map(v => -dot(sub(v, s.target), F))) + .06;
  const key = ortho(s) ? 'span' : 'dist';
  let lo = ortho(s) ? .04 : Math.max(.05, front),
    hi = Math.max(1200, lo * 2);
  for (let i = 0; i < 38; i++) {
    s[key] = (lo + hi) / 2;
    if (bounds(s).size > goal.size) lo = s[key];else hi = s[key];
  }
  s[key] = (lo + hi) / 2;
  const b = bounds(s);
  s.sx += (goal.center[0] - b.center[0]) / 2;
  s.sy += (goal.center[1] - b.center[1]) / 2;
}
export function fit(s) {
  s.target = [0, s.dims[2] / 2, 0];
  s.pivot = [...s.target];
  s.sx = s.sy = 0;
  if (ortho(s)) s.dist = Math.max(s.dist, Math.hypot(...s.dims) * 1.5);
  frame(s, {
    size: .68,
    center: [0, .03]
  });
}
export const isoPitch = Math.atan(1 / Math.sqrt(2)) / deg;
export function direction(s, mode) {
  let az = s.az,
    pitch = s.pitch,
    roll = s.roll;
  if (mode === 'one') {
    az = Math.round(az / 90) * 90;
    pitch = roll = 0;
  }
  if (mode === 'two') {
    pitch = roll = 0;
  }
  if (mode === 'standard') {
    if (Math.abs(pitch) > 50) {
      pitch = Math.sign(pitch) * 90;
      az = 0;
    } else {
      pitch = 0;
      az = Math.round(az / 90) * 90;
    }
    roll = 0;
  }
  if (mode === 'iso') {
    az = Math.floor(az / 90) * 90 + 45;
    pitch = (pitch > 0 ? 1 : -1) * isoPitch;
    roll = 0;
  }
  return {
    az,
    pitch,
    roll
  };
}
export function rotate(s, az, pitch) {
  const old = basis(s),
    offset = sub(s.target, s.pivot);
  s.az = az;
  s.pitch = pitch;
  const b = basis(s);
  s.target = add(s.pivot, add(add(mul(b.R, dot(offset, old.R)), mul(b.U, dot(offset, old.U))), mul(b.F, dot(offset, old.F))));
}
export function pick(s, x, y) {
  const {
      R,
      U,
      F,
      E
    } = basis(s),
    parallel = ortho(s),
    k = parallel ? s.span / 2 : 18 / s.focal;
  const o = add(mul(R, (x - 2 * s.sx) * k), mul(U, (y - 2 * s.sy) * k / s.ratio));
  const eye = parallel ? add(E, o) : E,
    ray = parallel ? F : add(F, o);
  const [l, w, h] = s.dims,
    min = [-l / 2, 0, -w / 2],
    max = [l / 2, h, w / 2];
  let near = 0,
    far = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(ray[i]) < 1e-9) {
      if (eye[i] < min[i] || eye[i] > max[i]) return null;
      continue;
    }
    const a = (min[i] - eye[i]) / ray[i],
      b = (max[i] - eye[i]) / ray[i];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far ? add(eye, mul(ray, near)) : null;
}
