import { defaultFishFov, orthographicHeight } from "@/lib/camera";
import { frameRatios } from "@/types/camera";
import type { CameraSettings } from "@/types/camera";

type Vec = [number, number, number];
interface Face { points: Vec[]; fill: string; stroke?: string }
interface CameraVertex { x: number; y: number; z: number }

const dot = (a: Vec, b: Vec) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const radians = Math.PI / 180;
const near = 0.18;

function block(x: number, y: number, z: number, w: number, h: number, d: number, colors: string[]): Face[] {
  const p: Vec = [x, y, z], q: Vec = [x + w, y, z], r: Vec = [x + w, y, z + d], s: Vec = [x, y, z + d];
  const lift = (point: Vec): Vec => [point[0], point[1] + h, point[2]];
  const [a,b,c,f] = [p,q,r,s].map(lift);
  return [[p,q,b,a], [q,r,c,b], [r,s,f,c], [s,p,a,f], [a,b,c,f], [s,r,q,p]].map((points, index) =>
    ({ points, fill: colors[index], stroke: "#998f7d" }));
}

// A single neutral mass makes the view angle and vanishing lines easy to compare.
const whiteBox: Face[] = block(-3.15, 0, -3.15, 6.3, 6.3, 6.3,
  ["#f5f5f5", "#dedede", "#ffffff", "#e8e8e8", "#fbfbfb", "#eeeeee"])
  .map(face => ({ ...face, stroke: "#9b9b9b" }));

function interpolate(a: CameraVertex, b: CameraVertex, t: number): CameraVertex {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}

function clipEdge(a: CameraVertex, b: CameraVertex) {
  if (a.z < near && b.z < near) return [];
  if (a.z >= near && b.z >= near) return [a, b];
  const crossing = interpolate(a, b, (near - a.z) / (b.z - a.z));
  return a.z >= near ? [a, crossing] : [crossing, b];
}

function clip(points: CameraVertex[]) {
  const result: CameraVertex[] = [];
  points.forEach((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    if ((previous.z >= near) !== (point.z >= near)) {
      const t = (near - previous.z) / (point.z - previous.z);
      result.push({ x: previous.x + (point.x - previous.x) * t, y: previous.y + (point.y - previous.y) * t, z: near });
    }
    if (point.z >= near) result.push(point);
  });
  return result;
}

export function drawCameraPreview(canvas: HTMLCanvasElement, camera: CameraSettings) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  const azimuth = camera.azimuth * radians;
  const pitch = (camera.face === "top" ? -90 : camera.face === "bottom" ? 90 : camera.pitch) * radians;
  const shifted = camera.projection === "perspective" && camera.verticals;
  const opticalPitch = shifted ? 0 : pitch;
  const position: Vec = camera.face === "top" ? [0, 21.15, 0]
    : camera.face === "bottom" ? [0, -14.85, 0]
      : [Math.sin(azimuth) * camera.distance, camera.height, Math.cos(azimuth) * camera.distance];
  const right: Vec = [Math.cos(azimuth), 0, -Math.sin(azimuth)];
  const forward: Vec = [-Math.sin(azimuth) * Math.cos(opticalPitch), Math.sin(opticalPitch), -Math.cos(azimuth) * Math.cos(opticalPitch)];
  const up: Vec = [Math.sin(azimuth) * Math.sin(opticalPitch), Math.cos(opticalPitch), Math.cos(azimuth) * Math.sin(opticalPitch)];
  const focalPixels = height / (2 * Math.tan(camera.fov * radians / 2));
  const orthographic = camera.projection === "orthographic";
  const fisheye = camera.projection === "fisheye";
  const fishRadius = Math.min(width, height) / 2;
  const orthoScale = height / orthographicHeight(camera);
  const fishHalfAngle = (camera.fishFov ?? defaultFishFov) * radians / 2;
  const transform = (point: Vec): CameraVertex => {
    const local = point.map((value,i) => value - position[i]) as Vec;
    return { x: dot(local,right), y: dot(local,up), z: dot(local,forward) };
  };
  const screen = (point: CameraVertex) => {
    if (fisheye) {
      const radial = Math.hypot(point.x, point.y);
      const angle = Math.atan2(radial, point.z);
      const scale = radial ? (fishRadius * angle) / (fishHalfAngle * radial) : 0;
      return [width / 2 + point.x * scale, height / 2 - point.y * scale];
    }
    const scale = orthographic ? orthoScale : focalPixels / point.z;
    return [width / 2 + point.x * scale, height / 2 - point.y * scale + (shifted ? focalPixels * Math.tan(pitch) : 0)];
  };

  function segmentedEdge(a: CameraVertex, b: CameraVertex) {
    if (!fisheye) return [screen(a)];
    const steps = 24;
    return Array.from({ length: steps }, (_, index) => screen(interpolate(a, b, index / steps)));
  }

  ctx.fillStyle = fisheye ? "#262626" : "#ededed";
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  if (fisheye) {
    ctx.beginPath(); ctx.arc(width / 2, height / 2, fishRadius, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = "#ededed"; ctx.fillRect(0, 0, width, height);
  }
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#cecece";
  for (let i = -24; !camera.face && i <= 24; i += 2) {
    const lines: [Vec,Vec][] = [[[i,0,-24],[i,0,24]], [[-24,0,i],[24,0,i]]];
    for (const line of lines) {
      const [a, b] = clipEdge(transform(line[0]), transform(line[1]));
      if (!a || !b) continue;
      const points = [...segmentedEdge(a, b), screen(b)];
      ctx.beginPath();
      points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y));
      ctx.stroke();
    }
  }

  const faces = whiteBox.flatMap(face => {
    const points = clip(face.points.map(transform));
    if (points.length < 3) return [];
    const projected = points.flatMap((point, index) => segmentedEdge(point, points[(index + 1) % points.length]));
    const winding = projected.reduce((total,[x,y],index) => {
      const [otherX, otherY] = projected[(index+1)%projected.length];
      return total + x*otherY - otherX*y;
    }, 0);
    if (winding <= 0) return [];
    return [{ face, projected, depth: points.reduce((sum,point)=>sum+point.z,0)/points.length }];
  }).sort((a,b)=>b.depth-a.depth);

  for (const { face, projected } of faces) {
    ctx.beginPath();
    projected.forEach(([x,y],index) => index === 0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y));
    ctx.closePath();
    ctx.fillStyle = face.fill; ctx.fill();
    if (face.stroke) { ctx.strokeStyle = face.stroke; ctx.stroke(); }
  }
  ctx.strokeStyle = "#888888";
  ctx.beginPath();
  ctx.moveTo(width / 2 - 7, height / 2); ctx.lineTo(width / 2 + 7, height / 2);
  ctx.moveTo(width / 2, height / 2 - 7); ctx.lineTo(width / 2, height / 2 + 7);
  ctx.stroke();
  ctx.restore();
}

export function previewSize(camera: CameraSettings) {
  return { width: 750, height: Math.round(750 / frameRatios[camera.frame]) };
}
