import { describeView, readShot } from "@/lib/cameraShot";
import { basis, initial } from "@/lib/camera3d/camera";
import type { CameraView, Vector3 } from "@/types/camera";
import { boxFaces, frameRatios } from "@/types/camera";
import type { BoxFace, CameraSettings, CameraSuggestions } from "@/types/camera";
import type { Bilingual } from "@/types/workbench";

export const defaultCamera: CameraSettings = {
  azimuth: 27, height: 1.65, pitch: 4, distance: 20, fov: 39,
  frame: "3:2", projection: "perspective", verticals: true
};

export const cameraLimits = {
  azimuth: { min: -180, max: 180, step: 1 },
  height: { min: 0.4, max: 25, step: 0.05 },
  pitch: { min: -65, max: 35, step: 1 },
  distance: { min: 9, max: 60, step: 0.5 },
  fov: { min: 5, max: 100, step: 0.1 }
};

export const fisheyeRange = { min: 100, max: 180, step: 1 };
export const orthographicRange = { min: 4, max: 48, step: 0.1 };
export const defaultFishFov = 175;

function within(value: number, range: { min: number; max: number }) {
  return Math.max(range.min, Math.min(range.max, value));
}

export const lensModes = ["fisheye", "wide", "normal", "tele", "ortho"] as const;
export type LensMode = (typeof lensModes)[number];

export const lensLabels: Record<LensMode, Bilingual> = {
  fisheye: { zh: "鱼眼", en: "Fisheye" },
  wide: { zh: "广角", en: "Wide" },
  normal: { zh: "标准", en: "Normal" },
  tele: { zh: "长焦", en: "Telephoto" },
  ortho: { zh: "正交投影", en: "Orthographic" }
};

export function lensMode(camera: CameraSettings): LensMode {
  if (camera.projection === "fisheye") return "fisheye";
  if (camera.projection === "orthographic") return "ortho";
  const angle = horizontalFov(camera);
  return angle >= 70 ? "wide" : angle <= 34 ? "tele" : "normal";
}

export function applyLensMode(mode: LensMode, camera: CameraSettings): CameraSuggestions {
  if (mode === "fisheye") return { projection: "fisheye", fishFov: camera.fishFov ?? defaultFishFov, verticals: false };
  if (mode === "ortho") return { projection: "orthographic", orthoSpan: orthographicHeight(camera), verticals: false };
  return {
    projection: "perspective", verticals: true,
    fov: verticalFromHorizontal(camera, { wide: 94, normal: 50, tele: 24 }[mode])
  };
}

export const cameraPresets = {
  eye: { ...defaultCamera },
  low: { ...defaultCamera, azimuth: 42, height: 0.7, pitch: 13, distance: 16, fov: 48, verticals: false },
  high: { ...defaultCamera, azimuth: 39, height: 17, pitch: -32, distance: 24, fov: 43, verticals: false },
  plan: { ...defaultCamera, azimuth: 40, height: 16, pitch: -38, distance: 21, fov: 36, projection: "orthographic", verticals: false }
} satisfies Record<string, CameraSettings>;

export const faceLabels: Record<BoxFace, Bilingual> = {
  front: { zh: "正面", en: "Front" }, back: { zh: "背面", en: "Back" },
  left: { zh: "左侧", en: "Left" }, right: { zh: "右侧", en: "Right" },
  top: { zh: "顶面", en: "Top" }, bottom: { zh: "底面", en: "Bottom" }
};

export function cameraForFace(face: BoxFace, camera: CameraSettings): CameraSettings {
  const azimuth = { front: 0, back: 180, left: -90, right: 90, top: 0, bottom: 0 }[face];
  return { ...camera, face, azimuth, height: 3.15, pitch: 0, distance: 18, fov: 40, projection: "orthographic", verticals: false };
}

export function limitCamera(key: keyof typeof cameraLimits, value: number) {
  const { min, max } = cameraLimits[key];
  return Math.max(min, Math.min(max, value));
}

export function validateCameraSuggestions(value: unknown): CameraSuggestions {
  if (!value || typeof value !== "object") return {};
  const source = value as Record<string, unknown>;
  const result: CameraSuggestions = {};
  for (const key of Object.keys(cameraLimits) as (keyof typeof cameraLimits)[]) {
    const number = source[key];
    if (typeof number === "number" && Number.isFinite(number)) result[key] = limitCamera(key, number);
  }
  if (typeof source.frame === "string" && Object.hasOwn(frameRatios, source.frame)) {
    result.frame = source.frame as CameraSettings["frame"];
  }
  if (typeof source.fishFov === "number" && Number.isFinite(source.fishFov)) result.fishFov = within(source.fishFov, fisheyeRange);
  if (typeof source.orthoSpan === "number" && Number.isFinite(source.orthoSpan)) result.orthoSpan = within(source.orthoSpan, orthographicRange);
  if (source.projection === "perspective" || source.projection === "orthographic" || source.projection === "fisheye") {
    result.projection = source.projection;
  }
  if (typeof source.verticals === "boolean") result.verticals = source.verticals;
  if (source.projection === "orthographic" && boxFaces.includes(source.face as BoxFace)) result.face = source.face as BoxFace;
  return result;
}

export function validateCameraExpression(value:unknown):CameraSettings["expression"]{
  if(!value || typeof value!=="object")return;
  const sample=value as NonNullable<CameraSettings["expression"]>;
  const aperture=[1.4,2.8,4,5.6,8,11,16].includes(sample.aperture??0)?sample.aperture:undefined;
  const depth=sample.depth && ["shallow","moderate","deep"].includes(sample.depth)?sample.depth:undefined;
  const motion=sample.motion && ["freeze","blur","long"].includes(sample.motion)?sample.motion:undefined;
  return aperture || depth || motion ? {aperture,depth,motion} : undefined;
}
export function validateCameraSettings(value: unknown): CameraSettings | undefined {
  const expression=value && typeof value==="object" && "expression" in value ? validateCameraExpression(value.expression) : undefined;
  if (value && typeof value === "object" && "shot" in value) {
    const restored = readShot(value.shot);
    if (restored) return {...restored,expression};
  }
  const suggestion = validateCameraSuggestions(value);
  if (!Object.keys(defaultCamera).every(key => Object.hasOwn(suggestion, key))) return undefined;
  const camera = { ...defaultCamera, ...suggestion, expression };
  return camera.face ? cameraForFace(camera.face, camera) : camera;
}

const rad = Math.PI / 180;

export function focalLength(camera: CameraSettings) {
  return Math.round(18 / (Math.tan(camera.fov * rad / 2) * frameRatios[camera.frame]));
}

export function horizontalFov(camera: CameraSettings) {
  if (camera.shot) return camera.shot.horizontalFov;
  return 2 * Math.atan(Math.tan(camera.fov * rad / 2) * frameRatios[camera.frame]) / rad;
}

export function horizontalRange(camera: CameraSettings) {
  const low = Math.ceil(horizontalFov({ ...camera, fov: cameraLimits.fov.min }));
  const high = Math.floor(horizontalFov({ ...camera, fov: cameraLimits.fov.max }));
  return { min: low, max: high, step: 1 };
}

export function verticalFromHorizontal(camera: CameraSettings, angle: number) {
  const horizontal = within(angle, horizontalRange(camera));
  return limitCamera("fov", 2 * Math.atan(Math.tan(horizontal * rad / 2) / frameRatios[camera.frame]) / rad);
}

export function orthographicHeight(camera: CameraSettings) {
  return within(camera.orthoSpan ?? 2 * camera.distance * Math.tan(camera.fov * rad / 2), orthographicRange);
}

export function viewRange(camera: CameraSettings) {
  return camera.projection === "fisheye" ? fisheyeRange
    : camera.projection === "orthographic" ? orthographicRange
      : horizontalRange(camera);
}

export function viewValue(camera: CameraSettings) {
  if (camera.projection === "orthographic") return Math.round(orthographicHeight(camera) * 10) / 10;
  if (camera.projection === "fisheye") return Math.round(camera.fishFov ?? defaultFishFov);
  return within(Math.round(horizontalFov(camera)), horizontalRange(camera));
}

export function updateView(camera: CameraSettings, value: number): CameraSuggestions {
  if (camera.projection === "orthographic") return { orthoSpan: within(value, orthographicRange) };
  if (camera.projection === "fisheye") return { fishFov: within(value, fisheyeRange) };
  return { fov: verticalFromHorizontal(camera, value) };
}

export function cameraFromWheel(camera: CameraSettings, inputDelta: number, distanceModifier: boolean): CameraSettings {
  if (!Number.isFinite(inputDelta) || !inputDelta) return camera;
  const delta = within(inputDelta, { min: -160, max: 160 });
  if (distanceModifier && camera.projection !== "orthographic") {
    const distance = limitCamera("distance", Math.round(camera.distance * Math.exp(delta / 900) * 100) / 100);
    return { ...camera, distance };
  }
  const value = camera.projection === "orthographic" ? orthographicHeight(camera)
    : camera.projection === "fisheye" ? camera.fishFov ?? defaultFishFov
      : horizontalFov(camera);
  const next = value * Math.exp(delta / 1050);
  return { ...camera, ...updateView(camera, next) };
}

function statedLens(text: string) {
  const before = text.match(/(?:镜头|焦距|lens|focal length)(?:[:：=]|为|约|\s)*(\d{2,3})\s*mm\b/i)?.[1];
  const after = text.match(/\b(\d{2,3})\s*mm\s*(?:镜头|焦距|lens|equivalent)/i)?.[1];
  const standalone = text.trim().match(/^(\d{2,3})\s*mm$/i)?.[1];
  return before ?? after ?? standalone;
}

export function hasViewDescription(text: string) {
  return /鱼眼|fisheye|人视|平视|仰拍|仰视|俯视|俯拍|鸟瞰|轴测|正交|正面|侧视|长焦|广角|透视|焦距|机位|视角|镜头|\b(?:eye.level|low.angle|high.angle|bird.s.eye|aerial|orthographic|axonometric|wide.angle|telephoto|perspective|focal length|camera position|camera angle|lens)\b/i.test(text) || Boolean(statedLens(text));
}

export function explicitCameraMeasurements(text: string, current: CameraSettings): CameraSuggestions {
  const settings: CameraSuggestions = {};
  const frame = text.replace(/：/g, ":").match(/\b(16:9|3:2|4:3|1:1)\b/)?.[1] as CameraSettings["frame"] | undefined;
  if (frame) settings.frame = frame;
  const height = text.match(/(?:机位高度|相机高度|camera height)(?:为|约|约为|[:：=]|\s)*(\d+(?:\.\d+)?)\s*(?:米|m\b)/i)?.[1];
  if (height) settings.height = limitCamera("height", Number(height));
  const pitchMatch = text.match(/(俯角|仰角|俯仰角)(?:为|约|约为|[:：=]|\s)*(-?\d+(?:\.\d+)?)\s*(?:°|度)/);
  if (pitchMatch) settings.pitch = limitCamera("pitch", pitchMatch[1] === "俯角" ? -Math.abs(Number(pitchMatch[2])) : Number(pitchMatch[2]));
  const lens = statedLens(text);
  if (lens && Number(lens) > 0) {
    const ratio = frameRatios[settings.frame ?? current.frame];
    settings.fov = limitCamera("fov", Math.round(20 * Math.atan(18 / (Number(lens) * ratio)) / rad) / 10);
  }
  const angle = text.match(/(?:水平视场|水平视野|horizontal field of view|horizontal fov)(?:为|[:：=]|\s)*(\d{1,3})\s*(?:°|度)/i)?.[1];
  const fishAngle = text.match(/(?:鱼眼|fish.eye)(?:视场|视野角?| field of view|[：:\s])*([0-9]{2,3})\s*(?:°|度)/i)?.[1];
  if (angle && !/鱼眼|fish.eye|正交|orthographic/i.test(text)) {
    settings.fov = verticalFromHorizontal({ ...current, ...settings }, Number(angle));
  }
  if (fishAngle) {
    settings.projection = "fisheye";
    settings.fishFov = within(Number(fishAngle), fisheyeRange);
    settings.verticals = false;
  }
  return settings;
}

export function suggestCameraLocally(text: string, current: CameraSettings): CameraSuggestions {
  const settings: CameraSuggestions = {};
  if (/鱼眼|fish.eye/i.test(text)) {
    const angle = text.match(/(?:鱼眼|fish.eye)(?:视场|视野| field of view|[：:\s])*([0-9]{2,3})\s*(?:°|度)/i)?.[1];
    Object.assign(settings, { projection: "fisheye", fishFov: angle ? within(Number(angle), fisheyeRange) : defaultFishFov, verticals: false });
  } else if (/正交|轴测|orthographic|axonometric/i.test(text)) Object.assign(settings, cameraPresets.plan);
  else if (/鸟瞰|俯视|俯拍|aerial|bird.s.eye|high.angle/i.test(text)) {
    Object.assign(settings, { projection: "perspective", height: 14, pitch: -28, verticals: false });
  } else if (/仰拍|仰视|low.angle|looking up/i.test(text)) {
    Object.assign(settings, { projection: "perspective", height: 0.8, pitch: 11, verticals: false });
  } else if (/人视|平视|eye.level/i.test(text)) {
    Object.assign(settings, { projection: "perspective", height: 1.65, pitch: 0, verticals: true });
  }
  if (/正面|front.on|head.on/i.test(text)) settings.azimuth = 0;
  if (/侧视|side.view/i.test(text)) settings.azimuth = 90;
  if (/垂直线平行|竖线平行|垂直校正|竖线笔直|vertical correction|parallel verticals|straight verticals/i.test(text)) {
    settings.verticals = true;
  }
  const exact = explicitCameraMeasurements(text, current);
  if (exact.fov !== undefined) settings.projection ??= "perspective";
  else if (/广角|wide.angle/i.test(text)) settings.fov = 52;
  else if (/长焦|telephoto/i.test(text)) settings.fov = 23;
  return { ...settings, ...exact };
}

export function cameraInstruction(camera:CameraSettings,preview=false):Bilingual{
  const sentence=geometricInstruction(camera);
  const expr=camera.expression;
  if(!expr || preview)return sentence;
  const depth=expr.depth === "shallow" ? {zh:"浅景深意向；保持主要构件清楚",en:"Suggest shallow depth of field while keeping primary elements sharp"}:
    expr.depth==="moderate"?{zh:"中等景深，主体与相邻构件清楚",en:"Use moderate depth of field with the subject and neighboring elements readable"}:
    expr.depth==="deep"?{zh:"近远层次保持清楚",en:"Keep foreground and background legible"}:undefined;
  const motion=expr.motion==="freeze"?{zh:"凝固配景的瞬间",en:"Freeze incidental motion"}:
    expr.motion==="blur"?{zh:"仅让确实运动的配景留下轻微轨迹",en:"Keep subtle motion trails on moving entourage only"}:
    expr.motion==="long"?{zh:"长曝光观感，仅在实际有运动的元素上形成轨迹",en:"Suggest long exposure with trails only on genuinely moving elements"}:undefined;
  const aperture=expr.aperture && camera.projection!=="orthographic"?{zh:"参考 f/"+expr.aperture+" 的摄影景深意向",en:"Use f/"+expr.aperture+" as a photographic depth-of-field cue"}:undefined;
  const extras=[aperture,depth,motion];
  return {zh:[sentence.zh,...extras.map(x=>x?.zh)].filter(Boolean).join("。").replace(/。。/g,"。"),
    en:[sentence.en,...extras.map(x=>x?.en)].filter(Boolean).join(". ").replace(/\.\./g,".")};
}

function geometricInstruction(camera: CameraSettings): Bilingual {
  if (camera.shot) return camera.shot.description;
  if (camera.projection!=="fisheye") return describeView(viewFromCamera(camera));
  const angle=viewValue(camera);
  const tilt=camera.pitch< -2?["俯视","downward"]:camera.pitch>2?["仰视","upward"]:["平视","level"];
  const az=Math.round(camera.azimuth/5)*5;
  return {zh:`${camera.frame} 画幅，从正面偏转约 ${az}° 的方向${tilt[0]}，采用 ${angle}° 等距鱼眼投影，保留圆形像场与有意的径向弯曲。`,
    en:`Use a ${camera.frame} frame, a ${tilt[1]} view at azimuth ${az}° from the front, and a ${angle}° equidistant fisheye with a circular image field and intentional radial curvature.`};
}

// Match the old white-box camera exactly, including vertical correction and top/bottom face origins.
export function viewFromCamera(camera?: CameraSettings): CameraView {
  if (camera?.shot) return structuredClone(camera.shot.view);
  const view = initial();
  if (!camera) return view;
  const ratio = frameRatios[camera.frame];
  const corrected = camera.projection === "perspective" && camera.verticals;
  const overhead = camera.face === "top" || camera.face === "bottom";
  view.az = camera.azimuth;
  view.pitch = overhead ? (camera.face === "top" ? -90 : 90) : corrected ? 0 : camera.pitch;
  view.mode = camera.projection === "orthographic" ? (camera.face ? "standard" : "axon")
    : corrected ? (camera.azimuth % 90 === 0 ? "one" : "two") : "three";
  view.ratio = ratio;
  view.focal = 18 / (ratio * Math.tan(camera.fov * rad / 2));
  view.span = orthographicHeight(camera) * ratio;
  view.sy = corrected ? -Math.tan(camera.pitch * rad) / (2*Math.tan(camera.fov * rad / 2)) : 0;
  view.dims = [6.3,6.3,6.3];
  view.pivot = [0,3.15,0];
  view.dist = overhead ? 18 : camera.distance / Math.cos(view.pitch * rad);
  const eye: Vector3 = overhead ? [0,camera.face === "top" ? 21.15 : -14.85,0]
    : [Math.sin(view.az*rad)*camera.distance,camera.height,Math.cos(view.az*rad)*camera.distance];
  const { F } = basis(view);
  view.target = [eye[0]+F[0]*view.dist,eye[1]+F[1]*view.dist,eye[2]+F[2]*view.dist];
  return view;
}
