"use client";

import { useEffect, useRef, useState } from "react";
import { channelTypes } from "@/data/studioExamples";
import type { ChannelImage, ChannelRegion, StudioImage } from "@/data/studioExamples";
import { highlight, isCloseColor, regionMask, sampleRegion } from "@/lib/channelPixels";
import { loadStudioImage, prepareMaterialRegion, prepareReference } from "@/lib/studioImages";
import { studioRequest } from "@/lib/studioRequest";
import type { Bilingual, Locale } from "@/types/workbench";

interface Props {
  locale: Locale;
  brief: string;
  original: StudioImage | null;
  reframe: boolean;
  images: ChannelImage[];
  activeId: string;
  activeRegions: Record<string, string>;
  onSelectRegion: (imageId: string, regionId: string) => void;
  onSelect: (id: string) => void;
  onAdd: (files: FileList | null, type: ChannelImage["type"]) => void;
  onRemove: (id: string) => void;
  onChange: (id: string, update: (image: ChannelImage) => ChannelImage) => void;
}

const channelGuides = {
  material: { zh: "点色块选择材质区域，可对照原图识别材质。", en: "Pick colors to select material zones or inspect their appearance in the original." },
  mask: { zh: "点色块选择控制范围，填写需要改变或保留的内容。", en: "Pick colors to define the edit area and describe what to change or preserve." },
  depth: { zh: "用整张深度图约束前后层次和空间关系。灰阶是深度数据。", en: "Use the full depth map to guide spatial layers. Grayscale represents depth." },
  line: { zh: "用整张线稿约束轮廓、开口和构造边线。", en: "Use the full linework image to guide outlines, openings, and edges." }
};

interface Suggestion {
  name?: Bilingual;
  evidence: Bilingual;
  instruction: Bilingual;
}

export function StudioChannels({ brief, locale, original, reframe, images, activeId, activeRegions, onSelectRegion, onSelect, onAdd, onRemove, onChange }: Props) {
  const zh = locale === "zh";
  const active = images.find(item => item.id === activeId) ?? images[0];
  const [compare, setCompare] = useState(false);
  const [importType, setImportType] = useState<ChannelImage["type"]>("material");
  const [feedback, setFeedback] = useState("");
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [working, setWorking] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [component,setComponent] = useState(false);
  const [mapSize,setMapSize] = useState([0,0]);
  const [originalSize,setOriginalSize] = useState([0,0]);
  const source = useRef<ImageData>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const activeUrl = active?.url;
  const continuous = active?.type === "depth" || active?.type === "line";
  const editableRegions = (active?.regions ?? []).filter(region => !continuous || !region.color);
  const selected = editableRegions.find(item => item.id === activeRegions[active?.id ?? ""]) ?? editableRegions[0];
  const sameAspect = originalSize[0]>0 && mapSize[0]>0 && Math.abs(originalSize[0]*mapSize[1]/(originalSize[1]*mapSize[0])-1)<.005;
  const aligned = !!original && active?.baseId === original.id && sameAspect;
  useEffect(() => {
    let live=true;setOriginalSize([0,0]);
    if(original) loadStudioImage(original.url).then(i=>{if(live)setOriginalSize([i.naturalWidth,i.naturalHeight]);}).catch(()=>{});
    return ()=>{live=false;};
  },[original?.url]);

  useEffect(() => {
    setFeedback("");
    setSuggestion(null);
    setWorking(false);
    return () => requestRef.current?.abort();
  }, [active?.id, selected?.id, selected?.instruction, original?.id]);

  useEffect(() => {
    setMapReady(false);source.current=undefined;setMapSize([0,0]);
    if (!activeUrl) return;
    let ignore = false;
    loadStudioImage(activeUrl).then(image => {
      const canvas = canvasRef.current;
      if (ignore || !canvas) return;
      canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
      const context=canvas.getContext("2d",{willReadFrequently:true})!;
      context.drawImage(image,0,0);
      source.current=context.getImageData(0,0,canvas.width,canvas.height);
      setMapSize([canvas.width,canvas.height]);
      setMapReady(true);
    }).catch(() => {
      if (!ignore) setFeedback(zh ? "无法读取这张通道图。" : "This channel image could not be read.");
    });
    return () => { ignore = true; };
  }, [activeUrl, zh]);

  useEffect(()=>{
    const pixels=source.current, ctx=canvasRef.current?.getContext("2d");
    if(!mapReady || !pixels || !ctx)return;
    ctx.putImageData(selected?.color ? highlight(pixels,regionMask(pixels,selected.color,selected.seed).mask) : pixels,0,0);
  },[mapReady,activeUrl,selected?.id,selected?.color,selected?.seed]);

  function choose(region: ChannelRegion) {
    if (!active) return;
    setFeedback("");
    if (!active.regions.some(item => item.id === region.id)) {
      onChange(active.id, image => ({ ...image, regions: [...image.regions, region] }));
    }
    onSelectRegion(active.id, region.id);
  }

  function updateRegion(fields: Partial<ChannelRegion>) {
    if (!active || !selected) return;
    onChange(active.id, image => ({
      ...image, regions: image.regions.map(region => region.id === selected.id ? { ...region, confirmed:false, ...fields } : region)
    }));
  }

  function pick(event: React.MouseEvent<HTMLCanvasElement>) {
    if (!active || continuous || !mapReady) return;
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(canvas.width - 1, Math.floor((event.clientX - rect.left) * canvas.width / rect.width));
    const y = Math.min(canvas.height - 1, Math.floor((event.clientY - rect.top) * canvas.height / rect.height));
    if (x < 0 || y < 0) return;
    const pixels=source.current;
    if(!pixels)return;
    const hit=sampleRegion(pixels,x,y);
    if(!hit){setFeedback(zh?"透明像素不属于控制区域。":"Transparent pixels are outside the regions.");return;}
    const rgb=parseInt(hit.color.slice(1),16);
    const known=active.regions.find(r=>r.color && isCloseColor(rgb,parseInt(r.color.slice(1),16)));
    const color=known?.color ?? hit.color;
    const seed=component?regionMask(pixels,color,hit.index).first:undefined;
    if(seed===-1)return;
    const existing=active.regions.find(r=>r.color.toLowerCase()===color.toLowerCase() && r.seed===seed);
    choose(existing ?? {id:seed===undefined?color:color+"@"+seed,color,seed,
      name:(zh?"区域 ":"Region ")+String(active.regions.length+1).padStart(2,"0"),instruction:"",confirmed:false});

  }

  async function suggestFromText() {
    if (!selected?.instruction.trim()) {
      setFeedback(zh ? "请先填写期望的材质、光影或保留要求。" : "Enter the material, lighting, or preservation requirement first.");
      return;
    }
    const directions = selected.instruction.trim().replace(/[。.!！?？]$/, "");
    const isChinese = /\p{Script=Han}/u.test(directions);
    const evidence = {
      zh: "原图材质无法核实。以下建议按你的文字整理。",
      en: "The source material could not be verified. This suggestion uses your written direction."
    };
    const refined = isChinese ? `保留既有轮廓。仅在指定区域${directions}，自然衔接周边材质与光影。`
      : `Preserve the existing profile. Apply the following only in the selected region: ${directions}. Keep transitions to adjacent surfaces natural.`;
    const controller = new AbortController();
    requestRef.current?.abort();
    requestRef.current = controller;
    setWorking(true);
    setFeedback("");
    setSuggestion(null);
    try {
      const result = await studioRequest<{ instruction: Bilingual }>({
        action: "refine-control", region: selected.name, brief: selected.instruction
      }, controller.signal);
      if (!controller.signal.aborted) setSuggestion({ evidence, instruction: result.instruction });
    } catch {
      if (!controller.signal.aborted) {
        setSuggestion({ evidence, instruction: { zh: refined, en: refined } });
        setFeedback(zh ? "本地文字建议" : "Local text suggestion");
      }
    } finally {
      if (!controller.signal.aborted) setWorking(false);
    }
  }

  async function inspect(refresh=false) {
    if (!active || !selected?.color || !original || !aligned) return;
    const controller = new AbortController();
    requestRef.current?.abort();
    requestRef.current = controller;
    setWorking(true);
    setFeedback("");
    setSuggestion(null);
    try {
      const {image,channelImage,mapImage} = await prepareMaterialRegion(original.url, active.url, selected.color, selected.seed);
      const originalImage=await prepareReference(original.url);
      const result=await studioRequest<Suggestion & {cached:boolean}>({action:"region",image,originalImage,channelImage,mapImage,regionColor:selected.color,refresh,
        region:selected.id,brief:JSON.stringify({brief,name:selected.name,instruction:selected.instruction})
      },controller.signal);
      if(!controller.signal.aborted){
        setSuggestion(result);
        setFeedback(result.cached?(zh?"已复用选区分析":"Cached region analysis"):(zh?"已分析选区，请核对建议":"Review the region suggestion"));
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        const code = error instanceof Error ? error.message : "";
        setFeedback(code === "alignment"
          ? (zh ? "原图和通道图画幅不同，请确认对齐。" : "The image and channel aspect ratios differ.")
          : (zh ? "暂时无法识别原图。可以按已填写的文字优化。" : "Image inspection is unavailable. You can refine your written direction."));
      }
    } finally {
      if (!controller.signal.aborted) setWorking(false);
    }
  }

  return <section className="studio-channels" aria-label={zh ? "通道控制" : "Channel controls"}>
    <div className="studio-row"><h3>{zh ? "通道控制" : "Channel controls"}</h3>
      <span className="studio-muted">{images.length} {zh ? "张通道图" : "channels"}</span></div>
    <p className="studio-muted">{zh ? "导入通道图并点选色块。对照原图识别材质，或根据填写的文字获得修改建议。" : "Import a map and click its colors. Inspect the corresponding material in the original or refine a written instruction."}</p>
    <input className="studio-hidden" type="file" accept="image/png,image/jpeg,image/webp" multiple
      aria-label={zh ? "导入通道图" : "Import channels"} ref={fileRef} onChange={event => {
        onAdd(event.target.files, importType); event.currentTarget.value = ""; setCompare(false);
      }} />
    <div className="studio-row studio-wrap studio-channel-import">
      <label className="studio-inline">{zh ? "上传类型" : "Upload type"}
        <select aria-label={zh?"上传类型":"Upload type"} value={importType} onChange={event => setImportType(event.target.value as ChannelImage["type"])}>
          {Object.entries(channelTypes).map(([key, title]) => <option value={key} key={key}>{title[locale]}</option>)}
        </select>
      </label>
      <button className="studio-button" onClick={() => fileRef.current?.click()}>
        ＋ {zh ? "上传" : "Upload "}{channelTypes[importType][locale]}
      </button>
    </div>
    <p className="studio-muted">{channelGuides[importType][locale]}</p>
    <div className="studio-strip" aria-label={zh ? "通道图列表" : "Channel list"}>
      {images.map(item => <button className="studio-thumb" key={item.id} aria-pressed={active?.id === item.id}
        onClick={() => { onSelect(item.id); setCompare(false); }}>
        <img src={item.url} alt="" /><span title={item.name}>{item.name}</span>
        <span className="studio-channel-badge">{channelTypes[item.type][locale]}</span>
      </button>)}
    </div>
    {!active && <p className="studio-muted">{zh ? "上传材质分区图、遮罩、深度图或线稿。建议使用与原图对齐的 PNG。" : "Import a material ID map, mask, depth map, or linework. An aligned PNG works best."}</p>}
    {active && <div className="studio-channel-grid">
      <div>
        <div className="studio-row studio-wrap">
          <strong>{channelTypes[active.type][locale]}</strong>
          <div className="studio-inline">
            {original && <button className="studio-link" onClick={() => setCompare(state => !state)}>
              {compare ? (zh ? "返回通道" : "Back to map") : (zh ? "对照原图" : "Compare original")}
            </button>}
            <button className="studio-link" onClick={() => { setCompare(false); onRemove(active.id); }}>{zh ? "移除图" : "Remove"}</button>
          </div>
        </div>
        <p className="studio-muted">{channelGuides[active.type][locale]}{active.sample
          ? (zh ? "下方区域为示例预先标注。" : "The sample regions below are pre-labeled.") : ""}</p>
        {!continuous && <label className="studio-inline"><input type="checkbox" checked={component} onChange={e=>setComponent(e.target.checked)} />{zh?"仅选连续色块":"Select connected patch only"}</label>}
        <p className="studio-muted">{mapSize[0]>0 && `${mapSize.join(" × ")} px`}{original && originalSize[0]>0 && ` · ${zh?"原图":"Original"} ${originalSize.join(" × ")} px`}</p>
        {reframe && <p className="studio-muted">{zh?"换视角时按区域名称和要求表达局部修改，原图像素位置仅供对照。":"Reframing uses region names and directions as semantic constraints."}</p>}
        <div className="studio-map">
          <canvas ref={canvasRef} hidden={compare && !!original} onClick={pick}
            aria-label={zh ? "点击通道色块以编辑区域" : "Click a color to edit its region"} data-ready={mapReady} />
          {compare && original && <img src={original.url} alt={zh ? "项目原图" : "Project original"} />}
        </div>
        <div className="studio-inline studio-wrap">
          {editableRegions.map(region => <button className="studio-button" key={region.id} aria-pressed={selected?.id === region.id}
            onClick={() => choose(region)}>
            {region.color && <i className="studio-swatch" style={{ backgroundColor: region.color }} />}{region.name || region.color}
          </button>)}
          {(!continuous || !editableRegions.length) && <button className="studio-link" onClick={() => choose({
            id: crypto.randomUUID(), color: "", name: continuous ? (zh ? "整张通道图" : "Whole map") : (zh ? "自定义区域" : "Custom region"), instruction: ""
          })}>＋ {continuous ? (zh ? "整图控制指令" : "Whole-map direction") : (zh ? "文字区域" : "Text region")}</button>}
        </div>
        {original && !aligned && <p className="studio-muted">
          {zh ? "请核对视角与位置。不同画幅仅提供语义参考。" : "This channel needs to be aligned with the current original."}{" "}
          <button className="studio-link" disabled={!sameAspect} onClick={() => onChange(active.id, image => ({ ...image, baseId: original.id }))}>
            {zh ? "确认同视角对齐" : "Confirm alignment"}
          </button>
        </p>}
      </div>
      <div className="studio-region">
        {selected ? <>
          <h4>{selected.color && <i className="studio-swatch" style={{backgroundColor:selected.color}}/>} {selected.color || selected.name}</h4>
          <label>{zh?"区域要求":"Region intent"}<select aria-label={zh?"区域要求":"Region intent"} value={selected.action??"modify"} onChange={e=>updateRegion({action:e.target.value as "modify"|"preserve"})}>
            <option value="modify">{zh?"修改":"Modify"}</option><option value="preserve">{zh?"保留":"Preserve"}</option></select></label>
          <label>{zh ? "区域名称" : "Region name"}<input value={selected.name}
            onChange={event => updateRegion({ name: event.target.value })} maxLength={100} /></label>
          <label>{zh ? "控制指令" : "Control instruction"}<textarea aria-label={zh ? "控制指令" : "Control instruction"} value={selected.instruction}
            onChange={event => updateRegion({ instruction: event.target.value })} rows={3} maxLength={900}
            placeholder={zh ? "例如保留开口，把墙面换成浅灰色石材。" : "Keep the openings and use light-gray stone."} /></label>
          <div className="studio-inline studio-wrap">
            {!continuous && <button className="studio-button" disabled={working || !aligned || !selected.color} onClick={()=>void inspect()}>
              {working ? (zh ? "识别中…" : "Inspecting…") : (zh ? "识别原图材质" : "Inspect original material")}
            </button>}
            <button className="studio-link" disabled={working} onClick={() => void suggestFromText()}>{zh ? "分析文字并建议" : "Analyze and refine text"}</button>
          </div>
          {!aligned && active.type === "material" && selected.color && <p className="studio-muted">{zh
            ? "添加并关联原图后，可识别色块对应的原图材质。"
            : "Add and align the original to inspect the material under this channel color."}</p>}
          <div className="studio-inline studio-wrap">
            <button className="studio-button" disabled={!selected.instruction.trim() || selected.confirmed!==false} onClick={()=>updateRegion({confirmed:true})}>{selected.instruction.trim() && selected.confirmed!==false?(zh?"已确认":"Confirmed"):(zh?"确认区域":"Confirm region")}</button>
            <button className="studio-link" onClick={()=>onChange(active.id,image=>({...image,regions:image.regions.filter(r=>r.id!==selected.id)}))}>{zh?"删除区域":"Delete region"}</button>
          </div>

          {suggestion && <div className="studio-suggestion">
            {aligned && <button className="studio-link" disabled={working} onClick={()=>void inspect(true)}>{zh?"重新识别选区":"Reanalyze region"}</button>}
            {suggestion.name && <strong>{suggestion.name[locale]}</strong>}<p>{suggestion.evidence[locale]}</p>
            <p>{suggestion.instruction[locale]}</p>
            <button className="studio-button" onClick={() => updateRegion({ name:suggestion.name?.[locale] ?? selected.name, instruction: suggestion.instruction[locale] })}>
              {zh ? "采用建议" : "Apply suggestion"}
            </button>
          </div>}
        </> : <p className="studio-muted">{continuous ? (zh ? "添加整图控制指令，对应整张通道图。" : "Add a direction for this entire channel map.") : (zh ? "点击色块，或添加文字区域后填写指令。" : "Click a color or add a named region to enter an instruction.")}</p>}
      </div>
    </div>}
    {feedback && <p className="studio-muted" role="status">{feedback}</p>}
    {images.some(image => image.regions.some(region => region.instruction.trim())) && <div className="studio-inline studio-wrap studio-channel-summary">
      <span className="studio-muted">{zh ? "已编辑区域" : "Edited regions"}</span>
      {images.flatMap(image => image.regions.filter(region => region.instruction.trim() && (!(image.type === "depth" || image.type === "line") || !region.color)).map(region =>
        <button className="studio-tag" key={image.id + region.id} onClick={() => {
          onSelect(image.id); setCompare(false);
          onSelectRegion(image.id, region.id);
        }}>{image.name} · {region.name || region.color}</button>
      ))}
    </div>}
  </section>;
}
