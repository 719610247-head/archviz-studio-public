"use client";

import {useRef,useState} from "react";
import {Card,Detail,Study,Thumb} from "./VisualLibrary";
import {containing,entry,searchSeries,sections,type Series} from "./imagingDirectory";
import {visual} from "@/data/visualLibrary";
import {styleDimensionLabels} from "@/data/cinematicStyles";
import {imagingTreatment} from "@/lib/cinematicTreatment";
import type {ImagingSelection,Locale,PromptInput} from "@/types/workbench";

export interface StudioImagingProps {
  locale: Locale;
  input: Pick<PromptInput, "brief" | "notes" | "references" | "controls" | "camera">;
  value: ImagingSelection;
  onChange: (value: ImagingSelection) => void;
}

export function StudioImaging({ locale, input, value, onChange }: StudioImagingProps) {
  const zh=locale==="zh",n=zh?0:1;
  const applied=imagingTreatment({...input,imaging:value});
  const [query,search]=useState(""),[section,filter]=useState("");
  const [opened,open]=useState<Series>();
  const [preview,show]=useState(applied[0]?.item.id??"");
  const [detail,inspect]=useState("");
  const grid=useRef<HTMLDivElement>(null);
  const back=useRef<HTMLButtonElement>(null);
  const hits=searchSeries(query,section);
  const match=query.trim()&&hits.length===1?hits[0]:undefined;
  const current=opened??(match&&match.g.items.length>1?match.g:undefined);
  const selected=(g:Series)=>g.items.find(x=>value[x.group]===x.id);
  const first=match?.results[0]??hits[0]?.g.items[0];
  const example=current?(opened?current.items.find(x=>x.id===preview)??selected(current)??current.items[0]:first):
    query?first:hits.flatMap(h=>h.results).find(x=>x.id===preview)??first;
  const study=visual(example?.id);

  function browse(g:Series,id?:string){
    search("");open(g);show(id??selected(g)?.id??g.items[0].id);
    requestAnimationFrame(()=>back.current?.focus({preventScroll:true}));
  }
  function directory(){
    const index=current?.items[0].id;
    open(undefined);search("");
    requestAnimationFrame(()=>grid.current?.querySelector<HTMLButtonElement>('[data-series="'+index+'"] button')?.focus());
  }
  function choose(x:Series["items"][number]){
    const g=containing(x.id)!;
    if(query){search("");if(g.items.length>1)open(g)}
    show(x.id);
    onChange({...value,[x.group]:x.id===value[x.group]?undefined:x.id});
  }
  function model(x:Series["items"][number],highlight=false){
    const k=entry(x);
    return <Card key={x.id} id={x.id} locale={locale} selected={x.id===value[x.group]}
      title={k?.name[locale]??x.name} subtitle={highlight?(zh?"搜索匹配":"Search match"):sections[containing(x.id)!.section][n]}
      hint={k?.positivePrompt[locale]} choose={()=>choose(x)} inspect={()=>inspect(x.id)}/>;
  }
  return <div className="studio-imaging">
    <section>
      <div className="vl-bar">
        <input type="search" value={query} aria-label={zh?"检索成像预设":"Search imaging presets"}
          placeholder={zh?"搜索系列、型号或滤镜":"Search series, stock or filter"}
          onChange={e=>{open(undefined);search(e.target.value);filter("")}}/>
        <select aria-label={zh?"成像分类":"Imaging category"} value={section}
          onChange={e=>{open(undefined);filter(e.target.value);search("");show("")}}>
          <option value="">{zh?"全部类型":"All types"}</option>
          {Object.entries(sections).map(([key,title])=><option key={key} value={key}>{title[n]}</option>)}
        </select>
      </div>
      {current&&<div className="vl-path">
        <button type="button" className="studio-link" ref={back} onClick={directory}>{zh?"‹ 返回系列":"‹ All series"}</button>
        <strong>{zh?current.name:current.en}</strong>
        <small>{current.items.length} {zh?"款":"options"}</small>
      </div>}
      <div className="vl-grid" ref={grid} key={current?.name??section+query}>
        {current?[...current.items].sort((a,b)=>Number(!!match?.results.includes(b))-Number(!!match?.results.includes(a))).map(x=>model(x,!!match&&match.results.length<current.items.length&&match.results.includes(x))):
        hits.map(({g})=>{
          if(g.items.length===1)return model(g.items[0]);
          const active=selected(g);
          return <article key={g.name} className="vl-card vl-series" data-series={g.items[0].id}>
            <button type="button" onClick={()=>browse(g)} aria-expanded="false" data-active={!!active}>
              <Thumb id={active?.id??g.items[0].id} locale={locale}/>
              {active&&<b aria-hidden>✓</b>}
              <strong>{zh?g.name:g.en}</strong>
              <small>{sections[g.section][n]} · {g.items.length} {zh?"款":"options"} ›</small>
              <span>{active?(zh?"已选 · ":"Selected · ")+(entry(active)?.name[locale]??active.name):g.cue[n]}</span>
            </button>
          </article>;
        })}
      </div>
      {detail&&<Detail id={detail} locale={locale} close={()=>inspect("")}/>}
    </section>
    <section className="studio-film-details studio-imaging-details" aria-label={zh?"成像预设效果":"Imaging qualities"}>
      {applied.length>0&&<div className="vl-selection">
        {applied.map(({item,blocked,reflectionBlocked})=><div key={item.id}>
          <div className="vl-chip">
            <button type="button" onClick={()=>{
              const g=containing(item.id)!;
              filter("");search("");
              if(g.items.length>1)browse(g,item.id);else{open(undefined);show(item.id)}
            }}>{entry(item)?.name[locale]??item.name}</button>
            <button type="button" aria-label={(zh?"取消选择 ":"Deselect ")+item.name}
              onClick={()=>onChange({...value,[item.group]:undefined})}>×</button>
          </div>
          {reflectionBlocked?<p role="status">{zh?"玻璃或水面反射已明确要求保留，CPL 未进入成稿。":"CPL is omitted because reflections must be retained."}</p>:
            blocked.length>0&&<p role="status">{zh?"优先保留已明确指定的 ":"Explicit directions take priority for "}{blocked.map(key=>styleDimensionLabels[key][locale]).join(" · ")}</p>}
        </div>)}
      </div>}
      {example&&<>
        <h3>{entry(example)?.name[locale]??example.name} · {value[example.group]===example.id?(zh?"已选":"Selected"):(zh?"预览":"Preview")}</h3>
        {study?<Study key={example.id} a={study} locale={locale}/>:<>
          <Thumb id={example.id} locale={locale}/><p>{example.description[locale]}</p>
          <a href={example.source} target="_blank" rel="noreferrer">{zh?"资料来源":"Source"}</a>
        </>}
      </>}
    </section>
  </div>;
}
