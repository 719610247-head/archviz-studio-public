import { bounds, basis, fov, modes, ortho } from "@/lib/camera3d/camera";
import { frameRatios } from "@/types/camera";
import type { CameraSettings, CameraView, Vector3 } from "@/types/camera";

const frames = { ...frameRatios, "9:16": 9/16, "3:4": 3/4, "21:9": 21/9 };
const enModes = {
  one: "one-point perspective", two: "two-point perspective", three: "free three-point perspective",
  standard: "standard orthographic view", iso: "isometric view", axon: "custom axonometric view"
};
const fmt = (n: number) => String(Number(n.toFixed(2)));
const vector = (v: Vector3) => v.map(fmt).join(", ");

export function technicalDescription(v: CameraView) {
  const frame = Object.entries(frames).find(([,r]) => Math.abs(r-v.ratio)<1e-8)?.[0] ?? fmt(v.ratio)+":1";
  const h = fmt(basis(v).E[1]);
  const lens = ortho(v)
    ? { zh: `平行投影，水平取景范围 ${fmt(v.span)}`, en: `parallel rays across a horizontal span of ${fmt(v.span)}` }
    : { zh: `${fmt(v.focal)} mm 全画幅等效，水平视野 ${fmt(fov(v.focal))}°`, en: `${fmt(v.focal)} mm full-frame equivalent, horizontal FOV ${fmt(fov(v.focal))}°` };
  const vertical = v.mode === "one" || v.mode === "two";
  return {
    zh: `${frame} 画幅，${modes[v.mode]}，${lens.zh}。以建筑正面为 0°、向右为正，方位角 ${fmt(v.az)}°，俯仰 ${fmt(v.pitch)}°（向上为正），横滚 ${fmt(v.roll)}°。${vertical ? "保持建筑竖线平行。" : ""}机位高度 ${h}，观察距离 ${fmt(v.dist)}，目标点 (${vector(v.target)})，均为白模相对单位。画幅移轴（右、上为正）${fmt(v.sx*100)}%、${fmt(v.sy*100)}%。`,
    en: `${frame} frame, ${enModes[v.mode]}, ${lens.en}. Azimuth ${fmt(v.az)}° from the front, positive to the right, pitch ${fmt(v.pitch)}° (up positive), roll ${fmt(v.roll)}°. ${vertical ? "Keep architectural verticals parallel. " : ""}Camera height ${h}, viewing distance ${fmt(v.dist)}, target (${vector(v.target)}) in relative model units. Frame shift ${fmt(v.sx*100)}% horizontal and ${fmt(v.sy*100)}% vertical, positive right and up.`
  };
}

export function describeView(v:CameraView) {
  const pair=(zh:string,en:string)=>({zh,en});
  const axis=Math.abs(v.az-Math.round(v.az/90)*90)<3;
  const level=Math.abs(v.pitch)<2;
  const directions=[pair("正面","front"),pair("右前方","front right"),pair("右侧","right side"),pair("右后方","rear right"),pair("背面","rear"),pair("左后方","rear left"),pair("左侧","left side"),pair("左前方","front left")];
  const side=directions[((Math.round(v.az/45)%8)+8)%8];
  const top=Math.abs(v.pitch)>87;
  const heading=top?pair(v.pitch<0?"从正上方俯看":"从正下方仰看",v.pitch<0?"Look straight down":"Look straight up"):pair(`从建筑${side.zh}取景`,`View the building from the ${side.en}`);
  const fromFront=Math.abs(((v.az%360+540)%360)-180);
  const nearRear=fromFront>90,offset=Math.round((nearRear?180-fromFront:fromFront)/5)*5;
  const bearing=!top && offset>5 && offset<85?pair(`（相对${nearRear?"背面":"正面"}约 ${offset}°）`,` (about ${offset}° off the ${nearRear?"rear":"front"} axis)`):pair("","");
  const projection=ortho(v)
    ? v.mode==="standard"?pair(top?(v.pitch<0?"正投影平面":"正投影底视"):"正投影立面","an orthographic "+(top?(v.pitch<0?"plan":"underside view"):"elevation"))
      :v.mode==="iso"?pair("等轴测，三轴等比例缩短","an isometric view with equal axis foreshortening"):pair("自定义轴测，平行边保持平行","an axonometric view with parallel edges")
    :level?(axis?pair("近一点透视，沿主轴表达纵深","near one-point perspective along a principal axis"):pair(Math.abs(v.pitch)>.05?"近两点透视，转角构图":"两点透视，以建筑转角展开两侧立面",Math.abs(v.pitch)>.05?"near two-point perspective at the corner":"two-point perspective across the building corner"))
      :pair(axis?"沿主轴取景，竖边随俯仰收束":"三点透视，表现竖向透视收缩",axis?"an axial view with converging verticals":"three-point perspective with converging verticals");
  const pitch=level?pair("光轴水平","a level optical axis"):v.pitch>0?pair("仰视","an upward tilt"):v.pitch< -55?pair("鸟瞰","a bird’s-eye angle"):pair("俯视","a downward tilt");
  const elevation=basis(v).E[1]/v.dims[2];
  const station=elevation>1?pair("高机位","an elevated camera"):elevation<.25?pair("低机位","a low camera"):pair("建筑中下部高度取景","a camera below roof level");
  const lens=v.focal<32?pair("广角，突出近远层次","wide angle with strong near-to-far separation"):v.focal>70?pair("长焦，收窄取景","telephoto with a narrow field of view"):pair("自然视野","a natural field of view");
  const frame=Object.entries(frames).find(([,r])=>Math.abs(r-v.ratio)<1e-8)?.[0]??fmt(v.ratio)+":1";
  const [x,y]=bounds(v).center;
  const placement=pair((x<-.18?"偏左":x>.18?"偏右":"水平居中")+(y>.18?"、偏上":y<-.18?"、偏下":""),(x<-.18?"left of center":x>.18?"right of center":"horizontally centered")+(y>.18?", high in the frame":y<-.18?", low in the frame":""));
  const {F,R,U}=basis(v);
  const horizon=Math.abs(U[1])<.001?NaN:2*v.sy-v.ratio*(F[1]*v.focal/18-2*v.sx*R[1])/U[1];
  const line=!ortho(v)&&Math.abs(horizon)<1?pair(horizon>.25?"地平线偏高":horizon<-.25?"地平线偏低":"地平线接近画幅中央",horizon>.25?"a high horizon":horizon<-.25?"a low horizon":"a central horizon"):undefined;
  const upright=!ortho(v)&&Math.abs(v.pitch)<.05&&Math.abs(v.roll)<1;
  return {
    zh:`${heading.zh}${bearing.zh}，${projection.zh}。${station.zh}，${pitch.zh}${upright?"，保持建筑竖线平行":""}${Math.abs(v.roll)>1?"，保留有意的画面倾斜":""}。${ortho(v)?"":fmt(v.focal)+" mm 全画幅等效，"+lens.zh+"。"}${frame} 画幅，主体${placement.zh}${line?"，"+line.zh:""}。按白模取景确定空间方向与留白。`,
    en:`${heading.en}${bearing.en} using ${projection.en}. Use ${station.en} with ${pitch.en}${upright?", keeping verticals parallel":""}${Math.abs(v.roll)>1?", retaining the deliberate camera roll":""}. ${ortho(v)?"":fmt(v.focal)+" mm full-frame equivalent, "+lens.en+". "}${frame} frame, subject ${placement.en}${line?", with "+line.en:""}. Follow the white-box framing for orientation and negative space.`
  };
}

// Older consumers still receive their vertical FOV, horizontal distance and supported frame key.
export function settingsFromView(view: CameraView): CameraSettings {
  const position = basis(view).E;
  const frame = (Object.keys(frameRatios) as CameraSettings["frame"][]).reduce((best, key) =>
    Math.abs(frameRatios[key]-view.ratio)<Math.abs(frameRatios[best]-view.ratio) ? key : best, "3:2");
  return {
    frame, azimuth: view.az, pitch: view.pitch, height: position[1],
    distance: Math.hypot(position[0]-view.target[0],position[2]-view.target[2]),
    projection: ortho(view) ? "orthographic" : "perspective", verticals: view.mode==="one" || view.mode==="two",
    fov: 2*Math.atan(18/(view.focal*frameRatios[frame]))*180/Math.PI, orthoSpan: view.span/view.ratio,
    shot: { version: 2, view, position, horizontalFov: fov(view.focal), description: describeView(view) }
  };
}

export function readShot(value: unknown): CameraSettings | undefined {
  if (!value || typeof value !== "object" || !("version" in value) || value.version!==2 || !("view" in value)) return;
  const v=value.view;
  if (!v || typeof v!=="object") return;
  const source=v as Record<string, unknown>;
  const finite=(x: unknown): x is number => typeof x==="number" && Number.isFinite(x) && Math.abs(x)<1e12;
  const triple=(x: unknown): x is Vector3 => Array.isArray(x) && x.length===3 && x.every(finite);
  const {mode,az,pitch,roll,sx,sy,ratio,focal,span,dist,target,pivot,dims}=source;
  if (typeof mode!=="string" || !Object.hasOwn(modes,mode) || !finite(az) || !finite(pitch) || !finite(roll)
    || !finite(sx) || !finite(sy) || !finite(ratio) || ratio<.1 || ratio>10 || !finite(focal) || focal<=0
    || !finite(span) || span<=0 || !finite(dist) || dist<=0 || !triple(target) || !triple(pivot)
    || !triple(dims) || dims.some(n=>n<=0)) return;
  return settingsFromView({mode:mode as CameraView["mode"],az,pitch,roll,sx,sy,ratio,focal,span,dist,target,pivot,dims});
}