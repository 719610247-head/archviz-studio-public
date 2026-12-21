import { modes, deg, clamp, add, sub, mul, dot, ortho, fov, focal, initial, faces, corners, basis, matrix, project, bounds, frame, fit, isoPitch, direction, rotate, pick } from './camera.js';
import { renderer } from './render.js';
import { cameraLabel } from './labels.js';
export function mountCameraEditor(root, view, locale, onChange) {
  const t = text => cameraLabel(locale, text);
  root.innerHTML = `<section class="camera-panel studio-pane">
<div class="camera-heading"><h3>${t('三维取景')}</h3><span class="readout" id="engine"></span></div>
<div class="stage" id="stage" tabindex="0" role="group" aria-label="${t('三维取景')}">
<div id="frame"><canvas id="view"></canvas><div id="guides"></div><div id="pivotMark" hidden></div></div>
<div class="stageTop"><select id="mode" aria-label="${t('投影方式')}"></select></div>
<div class="cube"><svg id="cube" viewBox="-55 -55 110 110" aria-hidden="true"></svg><select id="directions" aria-label="${t('视图方向')}"></select></div>
<div id="note" role="status"></div></div>
<div class="transport"><div id="tools"></div><span class="readout" id="optics"></span></div>
<p class="readout">${t('中键环绕 · Shift + 中键平移 · 滚轮缩放 · 双击设中心')}</p></section>
<section class="camera-panel studio-pane camera-inspector"><div class="camera-heading"><h3>${t('相机设置')}</h3><button class="studio-link" id="reset">${t('恢复默认')}</button></div><div id="fields"></div></section>`;
  const $ = id => root.querySelector('#' + id),
    stage = $('stage'),
    box = $('frame'),
    copy = structuredClone;
  let s = copy(view),
    tool = 'orbit',
    animation = 0,
    dirty = 0,
    history = [],
    drag = null,
    wheelStamp = -Infinity,
    noteTimer,
    pickTimer;
  const options = Object.entries(modes).map(([k, v]) => '<option value="' + k + '">' + t(v) + '</option>').join('');
  $('mode').innerHTML = options;
  const groups = [['投影方式', 'projection', true], ['镜头与视野', 'lens', true], ['相机位置与观察方向', 'position', false], ['构图与画幅', 'composition', true], ['白模比例', 'model', false]];
  for (const [title, id, open] of groups) {
    const el = document.createElement('details');
    el.open = open;
    el.innerHTML = '<summary>' + t(title) + '</summary><div class="body" id="' + id + '"></div>';
    $('fields').append(el);
  }
  const row = (label, id, html) => '<label class="row" for="' + id + '">' + t(label) + html + '</label>';
  const num = (label, id, min, max, step = .1) => row(label, id, '<input type="number" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '">');
  const select = (label, id, opts) => row(label, id, '<select id="' + id + '">' + opts + '</select>');
  const opt = (v, label = v) => '<option value="' + v + '">' + t(label) + '</option>';
  const chips = (id, items) => '<div class="chips" id="' + id + '">' + items.map(([id, label]) => '<button data-value="' + id + '">' + t(label) + '</button>').join('') + '</div>';
  const presetNames = ['人视', '低机位仰视', '高位俯视', '鸟瞰', '正面构图', '等轴测表达'];
  $('projection').innerHTML = select('观察模式', 'mode2', options) + select('快捷镜头', 'preset', opt('', '选择镜头…') + presetNames.map((n, i) => opt(i, n)).join(''));
  const focalStops = [14, 18, 20, 24, 28, 35, 50, 85, 100, 135, 200];
  const listLabel = locale === 'zh' ? '焦距预设' : 'Focal presets';
  const customLabel = locale === 'zh' ? '自定义' : 'Custom';
  $('lens').innerHTML = `<div class="row" id="lensRow">
    <label for="focal">${t('等效焦距 · mm')}</label>
    <div class="focal-combo">
      <input id="focal" type="number" min="6" max="600" step="0.1">
      <button type="button" id="focalToggle" aria-label="${listLabel}" aria-haspopup="listbox" aria-expanded="false" aria-controls="focalList">⌄</button>
      <select size="7" id="focalList" aria-label="${listLabel}" hidden>
        ${focalStops.map(n => opt(n, n + ' mm')).join('')}${opt('custom',customLabel)}
      </select>
    </div></div>` + num('水平视野 · °', 'fov', 3.44, 143.13, .01) + num('正交水平范围', 'span', .04, 1200);
  $('position').innerHTML = num('方位角 · °', 'az', -360, 360) + num('俯仰角 · °', 'pitch', -90, 90) + num('横滚角 · °', 'roll', -180, 180) + num('机位高度', 'height', -1200, 1200) + num('观察距离', 'dist', .08, 1200) + ['X', 'Y', 'Z'].map((a, i) => num('目标点 ' + a, 'target' + i, -1200, 1200)).join('') + '<span class="readout" id="pivotInfo"></span>';
  const ratios = ['1:1', '3:2', '4:3', '16:9', '9:16', '3:4', '4:5', '2.39:1', '21:9'];
  const ratioVal = r => {
    const [a, b] = r.split(':').map(Number);
    return a / b;
  };
  $('composition').innerHTML = select('输出画幅', 'aspect', ratios.map(r => opt(r)).join('') + opt('custom', '自定义')) + num('自定义宽 / 高', 'custom', .1, 10, .001) + num('水平移轴 · %', 'sx', -1000, 1000) + num('垂直移轴 · %', 'sy', -1000, 1000) + [['thirds', '三分网格'], ['cross', '中心辅助线'], ['horizon', '地平线']].map(([id, l]) => row(l, id, '<input type="checkbox" id="' + id + '">')).join('');
  $('model').innerHTML = ['长', '宽', '高'].map((l, i) => num(l + ' · 相对单位', 'dim' + i, .1, 100)).join('') + chips('shapes', [['wide', '水平体量'], ['normal', '常规体量'], ['tall', '垂直体量']]);
  const paths = {
    orbit: 'M4 13c-3-6 10-11 15-6 4 5-7 12-12 10 M4 8v5h5',
    pan: 'M12 2v20 M2 12h20 M9 5l3-3 3 3 M9 19l3 3 3-3 M5 9l-3 3 3 3 M19 9l3 3-3 3',
    zoom: 'M15 15l6 6 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M7 10h6',
    fit: 'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
    undo: 'M9 4 3 10l6 6 M4 10h10q6 0 6 8'
  };
  for (const [id, n] of [['orbit', '环绕'], ['pan', '平移'], ['zoom', '缩放'], ['fit', '适应'], ['undo', '撤销']]) {
    const b = document.createElement('button');
    b.id = id;
    b.className = 'studio-button';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[id] + '"/></svg>' + t(n);
    $('tools').append(b);
  }
  const cameraDirs = [...faces.map(f => [locale === 'en' ? t(f.label) : f.label + '面', f.n, 'standard']), ...[-1, 1].flatMap(y => [-1, 1].flatMap(z => [-1, 1].map(x => [locale === 'en' ? [t(y > 0 ? '上' : '下'), t(z > 0 ? '前' : '背'), t(x > 0 ? '右' : '左')].join(' ') : (y > 0 ? '上' : '下') + (z > 0 ? '前' : '后') + (x > 0 ? '右' : '左'), [x, y, z], 'iso'])))];
  $('directions').innerHTML = opt('', '视图方向') + cameraDirs.map(([n], i) => opt(i, n)).join('');
  function jumpDir(i) {
    const [, v, mode] = cameraDirs[i],
      az = Math.atan2(v[0], v[2]) / deg,
      pitch = -Math.atan2(v[1], Math.hypot(v[0], v[2])) / deg;
    transition(mode, {
      az,
      pitch,
      roll: 0
    });
  }
  function cube() {
    const {
        R,
        U,
        F
      } = basis(s),
      vs = corners([2, 2, 2]).map(v => sub(v, [0, 1, 0])),
      p = vs.map(v => [dot(v, R) * 26, -dot(v, U) * 26]);
    let html = '',
      vertices = new Set();
    for (const [i, f] of faces.entries()) {
      const light = -dot(F, f.n);
      if (light < .00001) continue;
      const points = f.ids.map(j => p[j]),
        center = points.reduce((a, v) => add(a, mul(v, .25)), [0, 0]);
      const shade = Math.round(207 + light * 31);
      html += '<polygon data-dir="' + i + '" fill="rgb(' + [shade, shade, shade + 2].join(',') + ')" points="' + points.map(a => a.join(',')).join(' ') + '"><title>' + cameraDirs[i][0] + '</title></polygon><text text-anchor="middle" dominant-baseline="central" x="' + center[0] + '" y="' + center[1] + '">' + t(f.label) + '</text>';
      f.ids.forEach(j => vertices.add(j));
    }
    // At a face-on direction two vertices can overlap. The visible face owns the hit targets.
    for (const j of vertices) {
      const i = cameraDirs.findIndex(([, v]) => v.join() === vs[j].join()),
        [x, y] = p[j];
      html += '<circle data-dir="' + i + '" cx="' + x + '" cy="' + y + '" r="4.3" class="cube-corner"><title>' + cameraDirs[i][0] + '</title></circle>';
    }
    $('cube').innerHTML = html;
  }
  $('cube').onclick = e => {
    if (e.target.hasAttribute('data-dir')) jumpDir(+e.target.dataset.dir);
  };
  $('directions').onchange = e => {
    if (e.target.value !== '') jumpDir(+e.target.value);
    e.target.value = '';
  };
  function notice(text) {
    $('note').textContent = t(text);
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => $('note').textContent = '', 1250);
  }
  function remember() {
    history.push(copy(s));
    if (history.length > 80) history.shift();
    wheelStamp = -Infinity;
  }
  let finishTransition;
  function interrupt() {
    cancelAnimationFrame(animation);
    animation = 0;
    finishTransition = undefined;
  }
  function undo() {
    interrupt();
    if (history.length) {
      s = history.pop();
      wheelStamp = -Infinity;
      request();
      notice('已恢复上一取景');
    }
  }
  function apply(fn) {
    interrupt();
    remember();
    fn();
    request();
  }
  function transition(mode, angles) {
    interrupt();
    remember();
    const start = copy(s),
      goal = bounds(s),
      end = angles || direction(s, mode);
    if (!angles && mode === 'three') {
      if (Math.abs(end.pitch) < .01) end.pitch = -14;
      if (Math.abs(Math.sin(2 * end.az * deg)) < .01) end.az += 24;
    }
    if (!angles && mode === 'two' && Math.abs(Math.sin(2 * end.az * deg)) < .01) end.az += 28;
    const dt = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 210,
      t0 = performance.now(),
      da = (end.az - start.az + 540) % 360 - 180;
    function step(t) {
      const u = dt ? clamp((t - t0) / dt, 0, 1) : 1,
        k = u * u * (3 - 2 * u);
      s = copy(start);
      s.mode = mode;
      s.az = start.az + da * k;
      s.pitch = start.pitch + (end.pitch - start.pitch) * k;
      s.roll = start.roll + (end.roll - start.roll) * k;
      if (ortho(s)) s.dist = Math.max(s.dist, Math.hypot(...s.dims) * 1.6);
      frame(s, goal);
      if (u === 1) s.az = end.az;
      paint();
      animation = u < 1 ? requestAnimationFrame(step) : 0;
    }
    finishTransition = () => {
      interrupt();
      step(t0 + dt + 1);
    };
    step(t0);
  }
  $('mode').onchange = $('mode2').onchange = e => transition(e.target.value);
  $('reset').onclick = () => apply(() => {
    s = initial();
    customMode = false;
    notice('已恢复默认镜头');
  });
  $('preset').onchange = e => {
    if (e.target.value === '') return;
    const i = +e.target.value;
    apply(() => {
      const a = [[34, 0, 35, 'two'], [32, 14, 24, 'three'], [37, -24, 35, 'three'], [42, -60, 50, 'three'], [0, 0, 35, 'one'], [45, -isoPitch, 35, 'iso']][i];
      Object.assign(s, {
        az: a[0],
        pitch: a[1],
        focal: a[2],
        mode: a[3],
        roll: 0
      });
      fit(s);
      if (i === 0 || i === 1) {
        s.target[1] += (i === 0 ? 1.65 : .35) - basis(s).E[1];
        const b = bounds(s);
        s.sx -= b.center[0] / 2;
        s.sy += (.03 - b.center[1]) / 2;
      }
    });
    e.target.value = '';
  };
  function setTool(v) {
    tool = v;
    for (const t of ['orbit', 'pan', 'zoom']) $(t).setAttribute('aria-pressed', String(t === v));
  }
  for (const t of ['orbit', 'pan', 'zoom']) $(t).onclick = () => setTool(t);
  setTool('orbit');
  $('fit').onclick = () => apply(() => fit(s));
  $('undo').onclick = undo;
  const list = $('focalList'), toggle = $('focalToggle');
  function closeList() {
    list.hidden = true;
    toggle.setAttribute('aria-expanded','false');
  }
  function openList() {
    if (ortho(s)) return;
    list.value = focalStops.includes(s.focal) ? String(s.focal) : 'custom';
    list.hidden = false;
    toggle.setAttribute('aria-expanded','true');
    list.focus({preventScroll:true});
    list.selectedOptions[0]?.scrollIntoView({block:'nearest'});
  }
  function pickFocal() {
    const value = list.value;
    closeList();
    if (value === 'custom') {
      $('focal').focus();
      $('focal').select();
    } else {
      toggle.focus();
      if (value && !ortho(s)) apply(() => change('focal', Number(value)));
    }
  }
  toggle.onclick = () => list.hidden ? openList() : closeList();
  toggle.onkeydown = $('focal').onkeydown = e => {
    if (e.key === 'ArrowDown' && (e.altKey || e.target === toggle)) {
      e.preventDefault();
      openList();
    }
  };
  list.onclick = e => { if (e.target.tagName === 'OPTION') pickFocal(); };
  list.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pickFocal();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeList();
      toggle.focus();
    }
  };
  $('lensRow').onfocusout = e => {
    if (!$('lensRow').contains(e.relatedTarget)) closeList();
  };
  $('focal').addEventListener('focus', closeList);
  $('shapes').onclick = e => {
    const d = {
      wide: [9, 4, 2.6],
      normal: [7, 4.4, 3.8],
      tall: [3, 3.6, 9]
    }[e.target.dataset.value];
    if (d) apply(() => {
      s.dims = d;
      fit(s);
    });
  };
  let customMode = false;
  $('aspect').onchange = e => {
    customMode = e.target.value === 'custom';
    if (!customMode) apply(() => s.ratio = ratioVal(e.target.value));else {
      sync();
      $('custom').focus();
    }
  };
  function change(id, val) {
    if (id === 'custom') {
      s.ratio = val;
      return;
    }
    if (id === 'height') {
      s.target[1] += val - basis(s).E[1];
      return;
    }
    if (id === 'sx' || id === 'sy') {
      s[id] = val / 100;
      return;
    }
    if (id.startsWith('dim')) {
      s.dims[+id.at(-1)] = val;
      return;
    }
    if (id.startsWith('target')) {
      s.target[+id.at(-1)] = val;
      return;
    }
    if (id === 'fov') {
      s.focal = clamp(focal(val), 6, 600);
      return;
    }
    if (['az', 'pitch', 'roll'].includes(id)) {
      if (ortho(s)) s.mode = 'axon';else if (id !== 'az') s.mode = 'three';else if (s.mode === 'one') s.mode = 'two';
      if (id === 'roll') s.roll = val;else rotate(s, id === 'az' ? val : s.az, id === 'pitch' ? val : s.pitch);
      return;
    }
    s[id] = val;
  }
  for (const el of root.querySelectorAll('input[type=number]')) {
    // One undo step per field edit. Empty or incomplete numeric text can be finished in place.
    let pending = false;
    el.onfocus = () => pending = false;
    el.oninput = () => {
      if (el.value === '') return;
      const v = el.valueAsNumber;
      if (!Number.isFinite(v) || v < +el.min || v > +el.max) return;
      interrupt();
      if (!pending) {
        remember();
        pending = true;
      }
      change(el.id, v);
      request();
    };
    el.onchange = () => {
      if (el.value !== '' && Number.isFinite(el.valueAsNumber) && (el.valueAsNumber < +el.min || el.valueAsNumber > +el.max)) {
        if (!pending) remember();
        change(el.id, clamp(el.valueAsNumber, +el.min, +el.max));
      }
      pending = false;
      request();
    };
    el.onblur = () => request();
  }
  for (const id of ['cross', 'thirds', 'horizon']) $(id).onchange = () => request();
  function sync() {
    const vals = {
      az: s.az,
      pitch: s.pitch,
      roll: s.roll,
      height: basis(s).E[1],
      dist: s.dist,
      sx: s.sx * 100,
      sy: s.sy * 100,
      focal: s.focal,
      fov: fov(s.focal),
      span: s.span,
      custom: s.ratio
    };
    s.target.forEach((v, i) => vals['target' + i] = v);
    s.dims.forEach((v, i) => vals['dim' + i] = v);
    for (const [id, v] of Object.entries(vals)) if (document.activeElement !== $(id)) $(id).value = +v.toFixed(3);
    $('mode').value = $('mode2').value = s.mode;
    const parallel = ortho(s);
    $('lensRow').hidden = $('fov').parentElement.hidden = parallel;
    if (parallel) closeList();
    $('span').parentElement.hidden = !parallel;
    const ratio = ratios.find(r => Math.abs(ratioVal(r) - s.ratio) < 1e-8);
    $('aspect').value = customMode ? 'custom' : ratio || 'custom';
    $('custom').parentElement.hidden = $('aspect').value !== 'custom';
    $('optics').textContent = (parallel ? t('正交范围') + ' ' + s.span.toFixed(1) : s.focal.toFixed(1) + ' mm　/　' + fov(s.focal).toFixed(1) + '°') + '　·　' + (ratio || s.ratio.toFixed(2) + '∶1');
    $('pivotInfo').textContent = t('环绕中心') + '　' + s.pivot.map(v => v.toFixed(2)).join('　');
    $('undo').disabled = !history.length;
  }
  function request() {
    if (!dirty) dirty = requestAnimationFrame(() => {
      dirty = 0;
      paint();
    });
  }
  const engine = renderer($('view'), kind => {
    $('engine').textContent = t(kind);
    request();
  });
  function paint() {
    onChange(s);
    sync();
    cube();
    const pad = stage.clientWidth < 500 ? 18 : 42;
    const w = Math.min(stage.clientWidth - pad, (stage.clientHeight - pad) / 1 * s.ratio),
      h = w / s.ratio;
    box.style.width = w + 'px';
    box.style.height = h + 'px';
    const dpr = Math.min(devicePixelRatio, 2);
    engine.draw(s, Math.max(1, Math.round(w * dpr)), Math.max(1, Math.round(h * dpr)));
    let g = '';
    const line = (x, y, vert) => '<i style="left:' + x + '%;top:' + y + '%;width:' + (vert ? '1px' : '100%') + ';height:' + (vert ? '100%' : '1px') + '"></i>';
    if ($('thirds').checked) for (const n of [100 / 3, 200 / 3]) g += line(n, 0, true) + line(0, n, false);
    if ($('cross').checked) g += line(50, 0, true) + line(0, 50, false);
    if ($('horizon').checked && !ortho(s)) {
      const {
          R,
          U,
          F
        } = basis(s),
        slope = U[1] === 0 ? 0 : R[1] / U[1],
        t = 18 / s.focal;
      if (Math.abs(U[1]) > .0001) {
        const centerY = 50 - 100 * s.sy + 50 * s.ratio * (F[1] / t - 2 * s.sx * R[1]) / U[1];
        g += '<i class="horizon" style="width:400%;left:-150%;top:' + centerY + '%;transform:rotate(' + Math.atan(slope) + 'rad)"></i>';
      } else if (Math.abs(R[1]) > .0001) g += line(50 + 100 * s.sx - 50 * F[1] / (t * R[1]), 0, true);
    }
    $('guides').innerHTML = g;
    box.style.overflow = 'hidden';
    const [x, y] = project(matrix(s), s.pivot);
    $('pivotMark').style.left = (1 + x) * 50 + '%';
    $('pivotMark').style.top = (1 - y) * 50 + '%';
  }
  const resize = new ResizeObserver(request);
  resize.observe(stage);
  function zoom(delta) {
    const factor = Math.exp(clamp(delta, -800, 800) * .00145);
    if (ortho(s)) {
      const p = project(matrix(s), s.pivot);
      s.span = clamp(s.span * factor, .04, 1200);
      const q = project(matrix(s), s.pivot);
      s.sx += (p[0] - q[0]) / 2;
      s.sy += (p[1] - q[1]) / 2;
    } else {
      const next = clamp(s.dist * factor, .12, 1200);
      s.target = add(s.pivot, mul(sub(s.target, s.pivot), next / s.dist));
      s.dist = next;
    }
  }
  function xy(e) {
    const b = box.getBoundingClientRect();
    return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2];
  }
  stage.onpointerdown = e => {
    if (e.target.closest('button,select,.cube') || ![0, 1].includes(e.button) || drag) return;
    e.preventDefault();
    stage.focus({
      preventScroll: true
    });
    interrupt();
    stage.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      tool: e.button === 1 ? e.shiftKey ? 'pan' : 'orbit' : tool
    };
  };
  stage.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!dx && !dy) return;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 1) return;
      remember();
      drag.moved = true;
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.tool === 'orbit') {
      orbitBy(-dx * .32, -dy * .29);
    } else if (drag.tool === 'pan') {
      const b = basis(s),
        depth = Math.max(.08, dot(sub(s.pivot, b.E), b.F));
      const unit = (ortho(s) ? s.span : 36 * depth / s.focal) / box.clientWidth;
      const delta = add(mul(b.R, -dx * unit), mul(b.U, dy * unit));
      s.target = add(s.target, delta);
      s.pivot = add(s.pivot, delta);
    } else zoom(dy * 4);
    request();
  };
  function release(e) {
    if (drag?.id === e.pointerId) {
      drag = null;
      if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
    }
  }
  stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = release;
  stage.addEventListener('wheel', e => {
    if (e.target.closest('.cube,select')) return;
    e.preventDefault();
    interrupt();
    const now = performance.now();
    if (now - wheelStamp > 280) remember();
    wheelStamp = now;
    zoom(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stage.clientHeight : 1));
    request();
  }, {
    passive: false
  });
  stage.ondblclick = e => {
    if (e.target.closest('.cube,select')) return;
    const point = pick(s, ...xy(e));
    if (point) apply(() => {
      s.pivot = point;
      $('pivotMark').hidden = false;
      clearTimeout(pickTimer);
      pickTimer = setTimeout(() => $('pivotMark').hidden = true, 1450);
      notice('已设置环绕中心');
    });
  };
  function orbitBy(yaw, pitch) {
    if (ortho(s)) s.mode = 'axon';
    else if (s.mode === 'one' || (s.mode === 'two' && pitch)) s.mode = pitch ? 'three' : 'two';
    rotate(s, (s.az + yaw + 540) % 360 - 180, clamp(s.pitch + pitch, -89.85, 89.85));
  }
  const arrows = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] };
  const keyboard = e => {
    if (e.target.closest('input,select,textarea') || e.ctrlKey || e.metaKey) return;
    if (e.target === stage && !e.altKey && Object.hasOwn(arrows,e.key)) {
      e.preventDefault();
      interrupt();
      if (!e.repeat) remember();
      orbitBy(...arrows[e.key]);
      request();
    } else if (e.altKey && e.code === 'KeyZ') {
      e.preventDefault();
      undo();
    } else if (!e.altKey && e.code === 'KeyF') {
      e.preventDefault();
      apply(() => fit(s));
    }
  };
  const dialog = root.closest('dialog');
  dialog.addEventListener('keydown', keyboard);
  function exportCanvas(width, height) {
    const host = document.createElement('div'),
      canvas = document.createElement('canvas');
    host.append(canvas);
    const r = renderer(canvas, null, engine.kind !== 'WebGL 2');
    try {
      r.draw(s, width, height);
      const out = document.createElement('canvas');
      out.width = width;
      out.height = height;
      out.getContext('2d').drawImage(r.active, 0, 0);
      return out;
    } finally {
      r.dispose();
      if (r.kind === 'WebGL 2') canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    }
  }
  function outputSize() {
    const ratio = ratios.find(r => Math.abs(ratioVal(r) - s.ratio) < 1e-8);
    if (ratio) {
      const [a, b] = ratio.split(':').map(Number),
        k = Math.floor(1920 / Math.max(a, b));
      return [a * k, b * k];
    }
    return s.ratio >= 1 ? [1920, Math.round(1920 / s.ratio)] : [Math.round(1920 * s.ratio), 1920];
  }
  paint();
  return {
    snapshot() {
      if (animation) finishTransition?.();
      return copy(s);
    },
    replace(next) {
      apply(() => {
        s = copy(next);
        customMode = false;
      });
    },
    capture() {
      const view = this.snapshot(),
        [width, height] = outputSize(),
        canvas = exportCanvas(width, height);
      return {
        view,
        image: new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export failed')), 'image/png'))
      };
    },
    dispose() {
      interrupt();
      cancelAnimationFrame(dirty);
      clearTimeout(pickTimer);
      clearTimeout(noteTimer);
      resize.disconnect();
      dialog.removeEventListener('keydown', keyboard);
      const gl = engine.kind === 'WebGL 2' ? $('view').getContext('webgl2') : null;
      engine.dispose();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      root.replaceChildren();
    }
  };
}
