"use client";
import {Library,type AddStudy} from "./VisualLibrary";
import { useEffect, useRef } from "react";
import type { Locale } from "@/types/workbench";

export function PublicGuide({locale,demos,close,choose,add}:{add:AddStudy;locale:Locale;demos:boolean;close:()=>void;choose:(index:number)=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const zh=locale==="zh";
  useEffect(()=>{dialog.current?.showModal();},[]);
  return <dialog ref={dialog} onClose={close} aria-labelledby="public-guide" className="studio-dialog">
    <header className="studio-row studio-tool-head"><h2 id="public-guide">{demos?(zh?"示例案例":"Demos"):(zh?"使用指南":"Guide")}</h2>
      <button className="studio-button" onClick={close}>{zh?"关闭":"Close"}</button></header>
    {demos&&<Library add={add} locale={locale}/>}
    {demos ? <div className="studio-strip">{["exterior","interior","massing"].map((name,i)=><button className="studio-thumb" key={name} onClick={()=>choose(i)}>
      <img src={"/demos/"+name+".svg"} alt=""/><span>{(zh?["建筑外部","建筑室内","白模取景"]:["Exterior","Interior","Massing"])[i]}</span>
    </button>)}</div> : <ol>
      <li>{zh?"填写需求，上传原图或载入示例。":"Describe the project and upload an image or load a demo."}</li>
      <li>{zh?"锁定镜头，选择参考用途，在通道图中确认局部改动。":"Lock the camera, choose reference purposes, and confirm regional edits."}</li>
      <li>{zh?"本地规则可直接生成。需要文字或视觉 AI 时，在 AI 连接中使用自己的 DeepSeek 密钥。":"Generate locally or connect your own DeepSeek key for text and image analysis."}</li>
    </ol>}
  </dialog>;
}
