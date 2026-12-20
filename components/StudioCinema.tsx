"use client";

import {Card,Study,Detail} from "./VisualLibrary";
import {visual,matches,families} from "@/data/visualLibrary";
import { useEffect, useRef, useState } from "react";
import { cinematicStyles, resolveCinematicStyle, styleDimensions, styleDimensionLabels } from "@/data/cinematicStyles";
import type { StyleDimension } from "@/data/cinematicStyles";
import { cinematicTreatment, cinematicIntensity, validateImagingSelection, defaultStyleDimensions, recommendCinematicStyles } from "@/lib/cinematicTreatment";
import { useStyleSources } from "@/components/PrivateCinemaIndex";
import { StudioImaging } from "@/components/StudioImaging";
import type { CinematicSelection, ImagingSelection, Locale, PromptInput } from "@/types/workbench";

interface Props {
  locale: Locale;
  input: Pick<PromptInput, "brief" | "notes" | "references" | "controls" | "camera" | "scene">;
  applied?: CinematicSelection;
  imaging?: ImagingSelection;
  entry: "film" | "imaging";
  onApplyImaging: (selection?: ImagingSelection) => void;
  onApply: (selection?: CinematicSelection) => void;
  onClose: () => void;
}

export function StudioCinema({ locale, input, applied, imaging, entry, onApplyImaging, onApply, onClose }: Props) {
  const zh = locale === "zh";
  const dialog = useRef<HTMLDialogElement>(null);
  const [query,search]=useState(""),[family,filter]=useState(""),[detail,show]=useState("");
  const [view, setView] = useState(entry);
  const [look, setLook] = useState<ImagingSelection>(validateImagingSelection(imaging) ?? {});
  const [styleId, setStyleId] = useState(resolveCinematicStyle(applied?.id)?.id);
  const [intensity,setIntensity]=useState(cinematicIntensity(applied?.intensity));
  const [dimensions, setDimensions] = useState<StyleDimension[]>(applied?.dimensions ?? defaultStyleDimensions);
  const sources=useStyleSources(locale,view==="film",query,family,setStyleId,show);
  const suggested = recommendCinematicStyles(input.brief + "\n" + input.notes,input.scene);
  const style = resolveCinematicStyle(styleId);
  const ordered = [...cinematicStyles].sort((a,b) => (suggested.includes(b.id) ? 1 : 0) - (suggested.includes(a.id) ? 1 : 0));
  const treatment = cinematicTreatment({ ...input, imaging, cinematic: style && { id: style.id, dimensions: [...styleDimensions] } });

  useEffect(() => {
    const trigger=document.activeElement;
    dialog.current?.showModal();
    return ()=>{if(trigger instanceof HTMLElement) trigger.focus({preventScroll:true})};
  }, []);

  function toggle(dimension: StyleDimension) {
    setDimensions(current => current.includes(dimension)
      ? current.filter(key => key !== dimension)
      : styleDimensions.filter(key => current.includes(key) || key === dimension));
  }

  return <dialog className="studio-dialog studio-cinema-dialog" ref={dialog} onClose={onClose} aria-labelledby="studio-cinema-title">
    <div className="studio-row studio-tool-head">
      <div><h2 id="studio-cinema-title">{view === "imaging" ? (zh ? "胶片与滤镜" : "Film and filters") : (zh ? "影视风格" : "Cinematic treatment")}</h2>
        </div>
      <button className="studio-button" onClick={onClose}>{zh ? "关闭" : "Close"}</button>
    </div>
    <div className="studio-inline studio-cinema-switch" aria-label={zh ? "成像设置分类" : "Image treatment sections"}>
      <button className="studio-button" aria-pressed={view === "film"} onClick={() => setView("film")}>
        {zh ? "场景风格" : "Scene styles"}</button>
      <button className="studio-button" aria-pressed={view === "imaging"} onClick={() => setView("imaging")}>
        {zh ? "胶片与滤镜" : "Film and filters"}</button>
    </div>
    {view === "imaging" ? <>
      <StudioImaging locale={locale} input={input} value={look} onChange={setLook} />
      <div className="studio-row studio-tool-footer">
        <button className="studio-link" disabled={!imaging} onClick={() => onApplyImaging(undefined)}>
          {zh ? "移除成像预设" : "Clear imaging presets"}</button>
        <button className="studio-primary" onClick={() => onApplyImaging(validateImagingSelection(look))}>
          {zh ? "应用成像预设" : "Apply imaging presets"}</button>
      </div>
    </> : <>
    <div className="studio-cinema-grid">
      <section aria-label={zh?"影视风格列表":"Styles"}>
        <div className="vl-bar">
          <input type="search" placeholder={zh?"搜索风格、光线或色彩":"Search looks"} aria-label={zh?"搜索影视风格":"Search looks"} value={query} onChange={e=>search(e.target.value)}/>
          <select aria-label={zh?"风格类别":"Style family"} value={family} onChange={e=>filter(e.target.value)}><option value="">{zh?"全部风格":"All styles"}</option>{families.map(f=><option key={f[1]} value={f[1]}>{f[zh?0:1]}</option>)}</select>
          {sources.selector}
        </div>
        <div className="vl-grid" key={family+query}>{sources.includeGeneral&&ordered.filter(s=>{
          const a=visual(s.id)!;return (!family||family===a.family?.[1])&&matches(a,query)
        }).map(item=><Card key={item.id} id={item.id} locale={locale} selected={styleId===item.id}
          choose={()=>setStyleId(item.id)} inspect={()=>show(item.id)}/>)}{sources.cards}</div>
        {detail&&<Detail locale={locale} id={detail} close={()=>show("")}/>}
      </section>
      <section key={styleId} className="studio-film-details" aria-label={zh ? "采用的风格维度" : "Treatment dimensions"}>
        <h3>{style?.title[locale]??(zh?"推荐预览 · ":"Suggested · ")+ordered[0].title[locale]}</h3>
        {!style&&<Study a={visual(ordered[0].id)!} locale={locale}/>}
        {style && <>

          {treatment.cameraConflict && <p role="status">{zh?"锁定镜头优先。仅使用兼容的光色及成像维度。":"The locked camera takes priority. Use compatible light, color and finish only."}</p>}
          <label>{zh?"影视语义强度":"Cinematic wording intensity"} · {intensity}
            <input type="range" min={0} max={100} step={1} value={intensity} onChange={e=>setIntensity(Number(e.target.value))}/>
          </label>
          <small>{zh?"仅影响措辞 · 0 关闭":"Wording only · 0 disables"}</small>
        </>}
        {style&&<Study concise key={style.id} locale={locale} a={visual(style.id)!}/>}
        {style && styleDimensions.map(dimension => <label className="studio-film-trait" key={dimension}>
          <input type="checkbox" checked={dimensions.includes(dimension) && !treatment.blocked.includes(dimension)}
            disabled={treatment.blocked.includes(dimension)} onChange={() => toggle(dimension)} />
          <span><strong>{styleDimensionLabels[dimension][locale]}</strong>
            <small>{treatment.blocked.includes(dimension) ? (zh ? "已有明确要求，优先保留" : "An explicit direction takes priority") : style.traits[dimension][locale]}</small></span>
        </label>)}
      </section>
    </div>
    <div className="studio-row studio-tool-footer">
      <button className="studio-link" disabled={!applied} onClick={() => onApply(undefined)}>{zh ? "移除影视风格" : "Clear treatment"}</button>
      <button className="studio-primary" disabled={!style || !dimensions.some(key => !treatment.blocked.includes(key))}
        onClick={() => { if (style) onApply({ id: style.id, intensity, dimensions: dimensions.filter(key => !treatment.blocked.includes(key)) }); }}>
        {zh ? "采用所选维度" : "Use selected qualities"}</button>
    </div>
    </>}
  </dialog>;
}
