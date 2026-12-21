"use client";
import {useState,useRef,useEffect} from "react";
import {professionalKnowledge} from "@/data/professionalKnowledge";
import {assets,visual,sceneNames,matches,families,type Visual} from "@/data/visualLibrary";
import {purposes,referencePurposes,type Purpose} from "@/lib/referencePurpose";
import type {Locale} from "@/types/workbench";

export type AddStudy=(a:Visual,purpose:Purpose)=>void;
type Language={locale:Locale};
export function Thumb({id,locale,full=false,unavailable}:{id?:string;full?:boolean;unavailable?:()=>void}&Language){
 const a=visual(id);
 const [failed,setFailed]=useState("");
 const src=full?a?.fullImage:a?.thumbnail;
 if(!a||failed===src)return <span className="vl-empty">{locale==="zh"?a?"图像暂不可用":"示例待补充":a?"Image unavailable":"Example pending"}</span>;
 return <img className="vl-img" width="480" height="320" loading={full?"eager":"lazy"} decoding="async" src={src}
 alt={locale==="zh"?a.altZh:a.altEn} onError={()=>{setFailed(src!);unavailable?.()}}/>;
}

export function Card({id,locale,selected,choose,inspect,title,subtitle,hint}:{id:string;selected?:boolean;choose:()=>void;inspect?:()=>void;title?:string;subtitle?:string;hint?:string}&Language){
 const a=visual(id),z=locale==="zh",n=z?0:1;
 const name=title??a?.title[n]??id;
 const keywords=a?.style?[a.style.traits.palette[locale],a.style.traits.finish[locale]].join(" · "):a?.item?.positivePrompt[locale];
 return <article className="vl-card" data-id={id}>
  <button type="button" aria-pressed={selected} onClick={choose}>
   <Thumb id={id} locale={locale}/>
   {selected&&<b aria-hidden>✓</b>}
   {a&&a.beforeImage&&!a.style&&<span className="vl-colors" aria-hidden>{a.colors.map((c,i)=><i key={i} style={{background:c}}/>)}</span>}
   <strong>{name}</strong>
   <small>{subtitle??(a?.title[1-n]!==name?a?.title[1-n]:a?.item?.subcategory.replaceAll("-"," "))}</small>
   {(hint||keywords)&&<span>{hint??keywords}</span>}
  </button>
  {inspect&&<button className="studio-link" type="button" aria-label={(z?"查看详情 ":"Details ")+name} onClick={inspect}>{z?"查看详情 ↗":"Details ↗"}</button>}
 </article>;
}
const pairings=["35 mm · Portra 160 · UV","50 mm · Portra 400 · CPL","28 mm · ETERNA · Black Frost","35 mm · T-MAX 100 · UV","50 mm · Gold 200 · Glimmerglass","35 mm · DOUBLE-X · GND","24 mm · VISION3 500T · Pro-Mist 1/8"];
export function Study({a,locale,concise=false}:{a:Visual;concise?:boolean}&Language){
 const z=locale==="zh",n=z?0:1,[split,set]=useState(46);
 const white=a.sceneId==="W",style=a.style;
 const [failed,fail]=useState(false);
 const compare=a.beforeImage&&!style&&!failed;
 return <div className="vl-study">
  <div className="vl-photo">
    <Thumb id={a.assetId} locale={locale} full unavailable={()=>fail(true)}/>
    {compare&&<>
     <img className="vl-before" src={a.beforeImage} alt={z?"原始 AI 场景":"AI original"} onError={()=>fail(true)} style={{clipPath:"inset(0 "+(100-split)+"% 0 0)"}}/>
     <i style={{left:split+"%"}}/><input type="range" aria-label={z?"拖动比较原图和效果":"Compare before and after"} value={split} onChange={e=>set(+e.target.value)}/>
    </>}
  </div>
  {compare&&<small className="studio-row"><span>Before · {split}%</span><span>After</span></small>}
  {failed&&<small role="status">{z?"图像不可用，暂停比较":"Comparison unavailable"}</small>}
  <small>{style&&(z?"适用示例 · ":"Example · ")}{sceneNames[a.sceneId][n]} · {white?"WebGL 2":a.beforeImage?(z?"AI 底图 · 数字近似":"AI base · digital approximation"):(z?"AI 生成示意":"AI study")}</small>
  {style&&!concise&&<p>{style.traits.atmosphere[locale]} · {style.traits.lighting[locale]} · {style.traits.palette[locale]}</p>}
  {style&&<p>{z?"建议搭配，需单独选用":"Optional pairing"} · {pairings[families.indexOf(a.family!)]}</p>}
  {a.item&&<p>{a.item.technicalDescription[locale]} {style?"":a.item.visualSemantics[locale]}</p>}
  {a.assetId==="nd"&&<p>{z?"减光本身不会产生运动模糊。":"Density alone does not add motion blur."}</p>}
  {a.assetId==="cpl"&&<p>{z?"保留必要反射，实际效果随角度变化。":"Retain essential reflections. Results vary by angle."}</p>}
  <details><summary>{z?"来源、许可与适用边界":"Source, rights and scope"}</summary>
    <p>ArchViz Studio · {z?"原创公开演示，仅用于参数理解。实际渲染效果待验证。":"Original public study. Rendering response unverified."}</p>
    {!white&&<p>{z?"AI 场景与编辑示意，未使用实拍样片或标定 LUT。":"AI scene study without measured film data or calibrated LUTs."}</p>}
    <a href={a.sourceUrl} target="_blank" rel="noreferrer">{z?"查看基准案例":"View source study"}</a>
    {a.item?.evidence.map(x=><p key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{z?"技术资料":"Technical source"}</a></p>)}
  </details>
 </div>;
}

export function Detail({id,locale,close,add}:{add?:AddStudy;id:string;close:()=>void}&Language){
 const [purpose,setPurpose]=useState<Purpose|"">("");
 const ref=useRef<HTMLDialogElement>(null),a=visual(id),z=locale==="zh";
 useEffect(()=>{const d=ref.current;if(d&&!d.open)d.showModal()},[]);
 return <dialog aria-label={a?.title[z?0:1]??id} className="studio-dialog vl-modal" ref={ref} onCancel={e=>e.stopPropagation()} onClose={e=>{e.stopPropagation();close()}}>
  <header className="studio-row"><h3>{a?.title[z?0:1]??id}</h3><button className="studio-button" onClick={()=>ref.current?.close()}>{z?"关闭详情":"Close details"}</button></header>
  {a&&add&&a.visibility==="public"&&a.rightsStatus==="original-public-demo"&&<div className="vl-bar">
    <select aria-label={z?"项目参考用途":"Project purpose"} value={purpose} onChange={e=>setPurpose(e.target.value as Purpose|"")}>
     <option value="">{z?"先选择参考用途":"Choose a purpose"}</option>
     {purposes.map(p=><option key={p} value={p}>{referencePurposes[p][locale]}</option>)}
    </select>
    <button type="button" className="studio-button" disabled={!purpose} onClick={()=>{if(purpose){ref.current?.close();add(a,purpose)}}}>{z?"添加为项目参考图":"Add to project references"}</button>
  </div>}
  {a?<Study a={a} locale={locale}/>:<><Thumb id={id} locale={locale}/><p>{professionalKnowledge.find(x=>x.id===id)?.technicalDescription[locale]}</p></>}
 </dialog>
}
export function Library({locale,add}:Language&{add:AddStudy}){
 const z=locale==="zh",[open,toggle]=useState(false),[q,search]=useState(""),[scene,setScene]=useState(""),[id,select]=useState(""),[count,more]=useState(12);
 const list=assets.filter(a=>(!scene||a.sceneId===scene)&&matches(a,q));
 return <details className="vl-library" onToggle={e=>toggle(e.currentTarget.open)}>
 <summary>{z?"专业视觉素材库":"Visual studies"}</summary>
 {open&&<>
 <div className="vl-bar"><input type="search" aria-label={z?"组合标签":"Combine tags"} placeholder={z?"镜头、胶片、风格、光色，空格组合":"Lens, stock, style, light…"} value={q} onChange={e=>{search(e.target.value);more(12)}}/>
 <select aria-label={z?"场景":"Scene"} value={scene} onChange={e=>{setScene(e.target.value);more(12)}}><option value="">{z?"全部场景":"All scenes"}</option>
 {Object.entries(sceneNames).map(([k,v])=><option value={k} key={k}>{v[z?0:1]}</option>)}</select></div>
 <div className="vl-grid">{list.slice(0,count).map(a=><Card locale={locale} id={a.assetId} key={a.assetId} choose={()=>select(a.assetId)}/>)}</div>
 {!list.length&&<p>{z?"暂无匹配":"No matches"}</p>}
 {count<list.length&&<button className="studio-button" onClick={()=>more(count+12)}>{z?"更多":"More"}</button>}
 {id&&<Detail add={add} id={id} locale={locale} close={()=>select("")}/>}
 </>}
 </details>
}
