"use client";

import { useEffect, useRef, useState } from "react";
import { cinematicStyles, styleDimensions, styleDimensionLabels } from "@/data/cinematicStyles";
import type { StyleDimension } from "@/data/cinematicStyles";
import { cinematicTreatment, defaultStyleDimensions, recommendCinematicStyles } from "@/lib/cinematicTreatment";
import { StudioImaging } from "@/components/StudioImaging";
import type { CinematicSelection, ImagingSelection, Locale, PromptInput } from "@/types/workbench";

interface Props {
  locale: Locale;
  input: Pick<PromptInput, "brief" | "notes" | "references" | "controls" | "camera">;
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
  const [view, setView] = useState(entry);
  const [look, setLook] = useState<ImagingSelection>(imaging ?? {});
  const [styleId, setStyleId] = useState(applied?.id);
  const [dimensions, setDimensions] = useState<StyleDimension[]>(applied?.dimensions ?? defaultStyleDimensions);
  const suggested = recommendCinematicStyles(input.brief + "\n" + input.notes);
  const style = cinematicStyles.find(item => item.id === styleId);
  const ordered = [...cinematicStyles].sort((a,b) => (suggested.includes(b.id) ? 1 : 0) - (suggested.includes(a.id) ? 1 : 0));
  const treatment = cinematicTreatment({ ...input, imaging, cinematic: style && { id: style.id, dimensions: [...styleDimensions] } });

  useEffect(() => { dialog.current?.showModal(); }, []);

  function toggle(dimension: StyleDimension) {
    setDimensions(current => current.includes(dimension)
      ? current.filter(key => key !== dimension)
      : styleDimensions.filter(key => current.includes(key) || key === dimension));
  }

  return <dialog className="studio-dialog studio-cinema-dialog" ref={dialog} onClose={onClose} aria-labelledby="studio-cinema-title">
    <div className="studio-row studio-tool-head">
      <div><h2 id="studio-cinema-title">{view === "imaging" ? (zh ? "胶片与滤镜" : "Film and filters") : (zh ? "影视风格" : "Cinematic treatment")}</h2>
        <p className="studio-muted">{zh
          ? "借鉴光色和成像气质，保留建筑约束与已确认的镜头。"
          : "Borrow lighting, color, and image qualities while preserving architectural and camera constraints."}</p></div>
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
        <button className="studio-primary" onClick={() => onApplyImaging(look.base || look.filter ? look : undefined)}>
          {zh ? "应用成像预设" : "Apply imaging presets"}</button>
      </div>
    </> : <>
    <div className="studio-cinema-grid">
      <section className="studio-films" aria-label={zh ? "影视风格列表" : "Cinematic styles"}>
        {ordered.map(item => <button className="studio-film" key={item.id} type="button" aria-pressed={styleId === item.id}
          onClick={() => setStyleId(item.id)}>
          <span className="studio-film-colors" aria-hidden="true">{item.swatches.map(color => <i key={color} style={{ backgroundColor: color }} />)}</span>
          <strong>{item.title[locale]}</strong><small>{item.reference}{suggested.includes(item.id) ? (zh ? " · 匹配需求" : " · Brief match") : ""}</small>
        </button>)}
      </section>
      <section className="studio-film-details" aria-label={zh ? "采用的风格维度" : "Treatment dimensions"}>
        <h3>{style ? style.title[locale] : (zh ? "选择一个影视参考" : "Choose a cinematic reference")}</h3>
        <p className="studio-muted">{style
          ? (zh ? "勾选希望带入成稿的维度。" : "Select the qualities you want in the prompt.")
          : (zh ? "可以自由选择。没有匹配的需求不会自动套用风格。" : "Browse freely. A style is never applied automatically when no match is found.")}</p>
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
        onClick={() => { if (style) onApply({ id: style.id, dimensions: dimensions.filter(key => !treatment.blocked.includes(key)) }); }}>
        {zh ? "采用所选维度" : "Use selected qualities"}</button>
    </div>
    </>}
  </dialog>;
}
