import { publicEdition } from "@/lib/edition";
let key="";
let controller=new AbortController();
export function setBrowserKey(value:string){
  controller.abort();
  controller=new AbortController();
  key=value;
}
export function hasBrowserKey(){return !!key;}
export function browserCredentials(signal?:AbortSignal):{headers:Record<string,string>;signal?:AbortSignal}{
  if(!publicEdition || !key)return {headers:{},signal};
  return {headers:{Authorization:"Bearer "+key},signal:signal?AbortSignal.any([signal,controller.signal]):controller.signal};
}
if(typeof window!=="undefined" && publicEdition)window.addEventListener("pagehide",()=>setBrowserKey(""));
