"use client";

import { useState } from "react";
import { purposes, purposesOf, referencePurposes } from "@/lib/referencePurpose";
import type { Purpose } from "@/lib/referencePurpose";
import type { ReferenceImage } from "@/data/studioExamples";
import type { Locale, VisualElement } from "@/types/workbench";

interface Props {
  image: ReferenceImage;
  locale: Locale;
  update: (patch:Partial<ReferenceImage>)=>void;
  adopt: (id:string)=>void;
}

export function ReferenceDirections({image,locale,update,adopt}:Props){
  const zh=locale==="zh",allowed=purposesOf(image);
  const [text,setText]=useState("");
  const [chosen,setChosen]=useState<Purpose>();
  const purpose=chosen && allowed.includes(chosen)?chosen:allowed[0];
  function add(){
    if(!purpose || !text.trim())return;
    const tag=referencePurposes[purpose], instruction={zh:text.trim(),en:text.trim()};
    const item:VisualElement={id:"manual-"+crypto.randomUUID(),purpose,section:tag.section,
      category:{zh:tag.zh,en:tag.en},instruction,description:instruction,evidence:{zh:"手动要求",en:"Manual direction"},certainty:"observed"};
    update({manual:[...(image.manual??[]),item]});adopt(item.id);setText("");
  }
  return <div className="studio-reference-directions">
    <fieldset><legend>{zh?"参考用途":"Reference purposes"}</legend><div className="studio-inline studio-wrap">
      {purposes.map(key=><button key={key} className="studio-button" aria-pressed={allowed.includes(key)}
        onClick={()=>update({purposes:allowed.includes(key)?allowed.filter(p=>p!==key):[...allowed,key]})}>{referencePurposes[key][locale]}</button>)}
    </div></fieldset>
    <label className="studio-inline"><input type="checkbox" checked={image.included!==false} onChange={e=>update({included:e.target.checked})}/>
      {zh?"生成时使用本图已采纳的要素":"Include adopted details in this prompt"}</label>
    {purpose && <details><summary>{zh?"手动参考要求":"Manual reference direction"}</summary>
      <label>{zh?"适用范围":"Purpose"} <select value={purpose} onChange={e=>setChosen(e.target.value as Purpose)}>{allowed.map(p=><option key={p} value={p}>{referencePurposes[p][locale]}</option>)}</select></label>
      <p className="studio-muted">{zh?"本图只编译所选用途能识别的属性。其他硬性要求请填到画面需求。":"This reference contributes recognized attributes for the selected purpose. Put other hard requirements in the brief."}</p>
      <textarea aria-label={zh?"手动参考要求":"Manual direction"} value={text} maxLength={750} rows={2} onChange={e=>setText(e.target.value)}/>
      <button className="studio-button" disabled={!text.trim()} onClick={add}>{zh?"采纳这条要求":"Adopt direction"}</button>
    </details>}
  </div>;
}