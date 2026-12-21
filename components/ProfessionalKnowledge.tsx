"use client";
import {Thumb} from "./VisualLibrary";
import {useState} from "react";
import {professionalCategories,professionalKnowledge} from "@/data/professionalKnowledge";
import type {Locale} from "@/types/workbench";

export function ProfessionalKnowledge({locale,compact=false}:{locale:Locale;compact?:boolean}){
  const zh=locale==="zh";
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState(compact?"photography":"");
  const categories=Object.entries(professionalCategories);
  const entries=professionalKnowledge.filter(item=>(!category || category===item.category) &&
    [...item.aliases,item.visualSemantics[locale], item.subcategory].join(" ").toLowerCase().includes(query.toLowerCase().trim()));
  return <div className="studio-professional-knowledge">
    <div className="studio-inline studio-wrap">
      <label>{zh?"检索":"Search"}<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      {!compact && <label>{zh?"类别":"Category"}<select value={category} onChange={e=>setCategory(e.target.value)}>
        <option value="">{zh?"所有类别":"All categories"}</option>
        {categories.map(([key,name])=><option key={key} value={key}>{name[locale]}</option>)}
      </select></label>}
    </div>
    <p className="studio-muted">{zh?"卡片区分摄影技术和提示词近似。光圈、虚化与光学质感仅用于提示词。":"Optical traits and aperture guidance describe prompts. The viewport controls framing."}</p>
    <div className="studio-professional-cards">{entries.map(item=><details key={item.id}>
      <summary>{item.name[locale]}</summary>
      <Thumb id={item.id} locale={locale}/>
      <p>{item.technicalDescription[locale]}</p><p>{item.visualSemantics[locale]}</p>
      <small>{item.verificationStatus==="technical-source"?(zh?"资料可查":"Source documented"):(zh?"编辑归纳 · 待专项核验":"Editorial summary · further verification pending")}</small>
      {item.evidence.map(source=><p key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{zh?"技术资料":"Technical reference"}</a></p>)}
    </details>)}</div>
  </div>;
}
