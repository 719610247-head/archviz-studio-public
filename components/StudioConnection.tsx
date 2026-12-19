"use client";
import { useEffect, useRef, useState } from "react";
import { hasBrowserKey, setBrowserKey } from "@/lib/byok";
import type { Locale } from "@/types/workbench";
import type { StudioConnectionInfo } from "@/types/studioConnection";

export function StudioConnection({locale,onClose,onChange}:{locale:Locale;initial:StudioConnectionInfo|null;onClose:()=>void;onChange:(value:StudioConnectionInfo)=>void}){
  const zh=locale==="zh";
  const dialog=useRef<HTMLDialogElement>(null);
  const request=useRef<AbortController|null>(null);
  const [value,setValue]=useState("");
  const [connected,setConnected]=useState(hasBrowserKey);
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState("");
  useEffect(()=>{dialog.current?.showModal();return()=>request.current?.abort();},[]);
  function change(active:boolean){
    setConnected(active);
    onChange({active:active?"deepseek":"local",effectiveProvider:active?"deepseek":"local",
      textModel:active?"deepseek-flash":"",visionModel:active?"deepseek-flash":"",usage:[],
      profiles:{} as StudioConnectionInfo["profiles"],server:{provider:"local",textModel:"",visionModel:""}});
  }
  async function connect(event:React.FormEvent){
    event.preventDefault();
    const candidate=value.trim();
    if(!/^[a-zA-Z0-9_-]{10,128}$/.test(candidate)){setFeedback(zh?"请检查密钥格式。":"Check the key format.");return;}
    const ctrl=new AbortController();
    request.current=ctrl;
    setBusy(true);setFeedback("");setValue("");
    try {
      const response=await fetch("/api/ai-settings",{method:"POST",headers:{
        Authorization:"Bearer "+candidate,"Content-Type":"application/json","X-ArchViz-Operation":"test"
      },body:"{}",signal:ctrl.signal,cache:"no-store"});
      const result=await response.json();
      if(ctrl.signal.aborted)return;
      if(!response.ok || !result.text || !result.vision){
        setFeedback((zh?"连接失败 · ":"Connection failed · ")+(result.error ?? response.status));
        return;
      }
      setBrowserKey(candidate);change(true);
      setFeedback(zh?"文字与图片测试通过。":"Text and image checks passed.");
    }catch{
      if(!ctrl.signal.aborted)setFeedback(zh?"网络请求失败。":"Network request failed.");
    }finally{if(!ctrl.signal.aborted)setBusy(false);}
  }
  function disconnect(){
    request.current?.abort();
    setBrowserKey("");change(false);
    setBusy(false);setValue("");setFeedback(zh?"已断开并清除密钥。":"Disconnected and cleared.");
  }
  return <dialog ref={dialog} className="studio-dialog studio-ai-dialog" onClose={onClose} aria-labelledby="byok-title">
    <header className="studio-row studio-tool-head"><h2 id="byok-title">{zh?"AI 连接":"AI connection"}</h2>
      <button className="studio-button" onClick={onClose}>{zh?"关闭":"Close"}</button></header>
    <p>DeepSeek · deepseek-flash · {connected?(zh?"本页已连接":"Connected in this page"):(zh?"本地模式":"Local mode")}</p>
    <p className="studio-muted">{zh?"密钥只保留在当前页面内存，刷新即清除。测试和云端任务由你的 DeepSeek 账户计费；主动分析时图片会经本站转发至 DeepSeek。":"Your key stays in page memory until refresh. Tests and cloud work use your DeepSeek balance. The site relays images to DeepSeek when you request analysis."}</p>
    {connected ? <button className="studio-button" onClick={disconnect}>{zh?"断开并清除密钥":"Disconnect and clear key"}</button> :
      <form onSubmit={connect} className="studio-ai-fields">
        <label className="studio-ai-key">DeepSeek API Key<input type="password" autoComplete="off" spellCheck={false}
          value={value} required maxLength={128} disabled={busy} onChange={event=>setValue(event.target.value)} /></label>
        <div className="studio-row studio-wrap"><button type="submit" className="studio-primary" disabled={busy}>{busy?(zh?"检测中…":"Testing…"):(zh?"测试并连接":"Test and connect")}</button>
        <a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noreferrer">{zh?"获取 API Key ↗":"Get a key ↗"}</a></div>
      </form>}
    <p role="status" className="studio-ai-status">{feedback}</p>
  </dialog>;
}
