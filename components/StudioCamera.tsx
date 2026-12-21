"use client";

import {LensStudies} from "./LensStudies";
import { useEffect, useRef, useState } from "react";
import type { StudioImage } from "@/data/studioExamples";
import { cameraInstruction, suggestCameraLocally, viewFromCamera } from "@/lib/camera";
import { drawCameraPreview, previewSize } from "@/lib/cameraPreview";
import { technicalDescription, describeView, settingsFromView } from "@/lib/cameraShot";
import { basis } from "@/lib/camera3d/camera";
import { mountCameraEditor } from "@/lib/camera3d/editor";
import type { CameraEditor } from "@/lib/camera3d/editor";
import { studioRequest } from "@/lib/studioRequest";
import { frameRatios } from "@/types/camera";
import type { CameraSettings, CameraSuggestions, CameraView } from "@/types/camera";
import type { Locale } from "@/types/workbench";

interface Props {
  locale: Locale;
  brief: string;
  locked?: CameraSettings;
  original: StudioImage | null;
  initialReframe: boolean;
  onClose: () => void;
  onApply: (camera?: CameraSettings, reframe?: boolean, reference?: Blob) => void;
}

// A legacy suggestion is a partial edit. Preserve model proportions, picked pivot,
// custom crop and all other controls the suggestion did not address.
function suggestedView(current: CameraView, patch: CameraSuggestions): CameraView {
  const legacy = settingsFromView(current);
  const next = viewFromCamera({ ...legacy, shot: undefined, ...patch });
  const view = structuredClone(current);
  if (patch.frame) view.ratio = frameRatios[patch.frame];
  if (patch.fov !== undefined) view.focal = next.focal;
  if (patch.orthoSpan !== undefined) view.span = patch.orthoSpan * view.ratio;
  if (patch.projection || patch.verticals !== undefined || patch.face) view.mode = next.mode;
  if (patch.pitch !== undefined || patch.verticals !== undefined || patch.face) {
    view.pitch = next.pitch;
    view.sy = next.sy;
  }
  if (patch.azimuth !== undefined || patch.face) view.az = next.az;
  if (patch.distance !== undefined || patch.face) view.dist = next.dist;
  if (next.mode === "axon" && (patch.pitch !== undefined || patch.azimuth !== undefined)) view.mode = "axon";
  if (patch.pitch !== undefined && next.mode === "three") view.mode = "three";
  if (patch.face) { view.target = next.target; view.roll = 0; }
  if (patch.height !== undefined) view.target[1] += patch.height - basis(view).E[1];
  if (view.mode === "one" && view.az % 90 !== 0) view.mode = "two";
  if (view.mode === "one" || view.mode === "two") { view.pitch = 0; view.roll = 0; }
  return view;
}

export function StudioCamera({locale, brief, locked, original, initialReframe, onClose, onApply}: Props) {
  const zh = locale === "zh";
  const dialog = useRef<HTMLDialogElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const editor = useRef<CameraEditor>();
  const [lensKey,setLensKey]=useState("");
  const technical=useRef<HTMLParagraphElement>(null);
  const reading = useRef<HTMLParagraphElement>(null);
  const fishCanvas = useRef<HTMLCanvasElement>(null);
  const seed = useRef(viewFromCamera(locked));
  const request = useRef<AbortController>();
  const mounted = useRef(false);
  const [fish, setFish] = useState(locked?.projection === "fisheye" ? locked : undefined);
  const [expression,setExpression]=useState<CameraSettings["expression"]>(locked?.expression);
  const [reframe, setReframe] = useState(initialReframe);
  const [busy, setBusy] = useState(false);
  const [inferring, setInferring] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const trigger=document.activeElement;
    mounted.current = true;
    if (!dialog.current?.open) dialog.current?.showModal();
    return () => { if(trigger instanceof HTMLElement) trigger.focus({preventScroll:true}); mounted.current = false; request.current?.abort(); };
  }, []);

  useEffect(() => {
    if (fish) {
      if (fishCanvas.current) drawCameraPreview(fishCanvas.current, fish);
      if (reading.current) reading.current.textContent = cameraInstruction(fish, true)[locale];
      return;
    }
    if (!surface.current) return;
    const active = mountCameraEditor(surface.current, seed.current, locale, view => {
      setLensKey(view.mode+":"+view.focal);
      if (reading.current) reading.current.textContent = describeView(view)[locale];
      if(technical.current)technical.current.textContent=technicalDescription(view)[locale];
    });
    editor.current = active;
    return () => { active.dispose(); editor.current = undefined; };
  }, [locale, fish]);

  async function infer() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const before = editor.current?.snapshot();
    const current = fish ?? settingsFromView(before!);
    setInferring(true);
    setMessage("");
    let suggestion: CameraSuggestions;
    try {
      const data = await studioRequest<{camera: CameraSuggestions}>({ action: "suggest-camera", brief, frame: current.frame }, controller.signal);
      suggestion = data.camera;
    } catch { suggestion = suggestCameraLocally(brief, current); }
    if (controller.signal.aborted || !mounted.current) return;
    setInferring(false);
    if (JSON.stringify(before) !== JSON.stringify(editor.current?.snapshot())) return;
    if (!Object.keys(suggestion).length) {
      setMessage(zh ? "描述中没有可确定的镜头参数。" : "No camera settings could be inferred from the brief.");
      return;
    }
    const legacy = { ...current, shot: undefined, face: undefined, ...suggestion };
    if (legacy.projection === "fisheye") setFish(legacy);
    else if (fish) { seed.current = viewFromCamera(legacy); setFish(undefined); }
    else if (before) editor.current?.replace(suggestedView(before, suggestion));
    setMessage(zh ? "建议已填入取景器，应用前可继续调整。" : "Suggested settings are ready to review.");
  }

  async function capture(apply: boolean) {
    if (busy) return;
    request.current?.abort();
    setInferring(false);
    setBusy(true);
    setMessage("");
    try {
      let image: Blob;
      let settings: CameraSettings;
      if (fish && fishCanvas.current) {
        settings = fish;
        image = await new Promise<Blob>((resolve, reject) => fishCanvas.current!.toBlob(blob => blob ? resolve(blob) : reject(), "image/png"));
      } else {
        const snapshot = editor.current!.capture();
        settings = settingsFromView(snapshot.view);
        image = await snapshot.image;
      }
      if (!mounted.current) return;
      if (apply) { onApply({...settings,expression}, reframe, image); return; }
      const url = URL.createObjectURL(image);
      const link = document.createElement("a");
      link.href = url;
      link.download = "ArchViz-" + (settings.shot?.view.mode ?? settings.projection) + ".png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      if (mounted.current) setMessage(zh ? "取景图导出失败，请重试。" : "Could not export the framing image. Try again.");
    } finally { if (mounted.current) setBusy(false); }
  }

  return <dialog ref={dialog} className="studio-dialog camera-workbench" aria-labelledby="camera-title"
    onCancel={e => { e.preventDefault(); onClose(); }} onClose={onClose}>
    <header className="camera-heading">
      <h2 id="camera-title">{zh ? "专业镜头" : "Camera studio"}</h2>
      <button className="studio-link" onClick={onClose}>{zh ? "关闭" : "Close"}</button>
    </header>
    <div className="camera-usage">
      <div className="studio-inline studio-wrap">
        <button className="studio-button" aria-pressed={!reframe} onClick={() => setReframe(false)}>{zh ? "文生图取景" : "Text-to-image framing"}</button>
        <button className="studio-button" aria-pressed={reframe} disabled={!original} onClick={() => setReframe(true)}>{zh ? "图生图 · 更换原图视角" : "Image-to-image reframe"}</button>
      </div>
      <span className="studio-muted">{reframe ? (zh ? "原图提供建筑身份，白模确定目标视角。" : "Use the original for identity and the white box for framing.")
        : !original ? (zh ? "导入原图后可换视角。" : "Add an original image to enable reframing.") : null}</span>
    </div>
    {fish ? <section className="camera-legacy">
      <h3>{zh ? "鱼眼 · 等距投影" : "Fisheye · equidistant projection"}</h3>
      <canvas ref={fishCanvas} {...previewSize(fish)} aria-label={zh ? "鱼眼取景参考" : "Fisheye framing reference"} />
      <label>{zh ? "鱼眼视野角" : "Fisheye angle"} <input type="number" min={100} max={180} value={fish.fishFov ?? 175}
        onChange={e => { const value = e.target.valueAsNumber; if (value >= 100 && value <= 180) setFish({...fish, fishFov:value}); }} /> °</label>
      <button className="studio-button" onClick={() => { seed.current=viewFromCamera({...fish,projection:"perspective",verticals:false});setFish(undefined); }}>{zh ? "改用三维透视取景" : "Switch to 3D perspective"}</button>
    </section> : <div ref={surface} className="camera-editor" />}
    <details className="camera-reading">
      <summary>{zh?"摄影表达 · 仅用于提示词":"Photographic expression · prompt only"}</summary>
      <div className="studio-inline studio-wrap">
        <label>{zh?"光圈意向":"Aperture cue"}<select value={expression?.aperture??""} onChange={e=>setExpression({...expression,aperture:Number(e.target.value)||undefined})}>
          <option value="">{zh?"无":"None"}</option>{[1.4,2.8,4,5.6,8,11,16].map(value=><option key={value} value={value}>f/{value}</option>)}
        </select></label>
        <label>{zh?"景深意向":"Depth-of-field cue"}<select value={expression?.depth??""} onChange={e=>setExpression({...expression,depth:(e.target.value||undefined) as NonNullable<CameraSettings["expression"]>["depth"]})}>
          <option value="">{zh?"无":"None"}</option><option value="shallow">{zh?"浅":"Shallow"}</option><option value="moderate">{zh?"中":"Moderate"}</option><option value="deep">{zh?"深":"Deep"}</option>
        </select></label>
        <label>{zh?"运动表达":"Motion cue"}<select value={expression?.motion??""} onChange={e=>setExpression({...expression,motion:(e.target.value||undefined) as NonNullable<CameraSettings["expression"]>["motion"]})}>
          <option value="">{zh?"无":"None"}</option><option value="freeze">{zh?"凝固":"Freeze"}</option><option value="blur">{zh?"轻微模糊":"Motion blur"}</option><option value="long">{zh?"长曝光":"Long exposure"}</option>
        </select></label>
      </div>
    </details>
    {!fish&&<LensStudies lensKey={lensKey} locale={locale} editor={()=>editor.current}/>}
    <details className="camera-reading"><summary>{zh ? "镜头描述" : "Camera description"}</summary><p ref={reading}/></details>
    {!fish && <details className="camera-reading"><summary>{zh?"技术参数":"Technical parameters"}</summary><p ref={technical}/></details>}
    <p role="status" className="studio-muted camera-message">{message}</p>
    <footer className="camera-actions">
      <button className="studio-link" disabled={!brief.trim() || busy || inferring} onClick={infer}>{inferring ? (zh ? "识别中…" : "Reading…") : (zh ? "从描述建议镜头" : "Suggest from brief")}</button>
      {locked && <button className="studio-link" disabled={busy} onClick={() => onApply(undefined)}>{zh ? "解除锁定" : "Unlock"}</button>}
      <div className="studio-inline studio-wrap">
        <button className="studio-button" onClick={onClose}>{zh ? "取消" : "Cancel"}</button>
        <button className="studio-button" disabled={busy} onClick={() => capture(false)}>{zh ? "导出白模 PNG" : "Export PNG"}</button>
        <button className="studio-primary" disabled={busy} onClick={() => capture(true)}>{zh ? "应用镜头" : "Apply camera"}</button>
      </div>
    </footer>
  </dialog>;
}
