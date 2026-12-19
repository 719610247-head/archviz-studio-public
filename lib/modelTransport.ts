import "server-only";
import type { ModelConnection } from "./studioConnection";

export function modelFetch(config:ModelConnection,path:"/models"|"/chat/completions",init:RequestInit){
  if(config.provider!=="deepseek" || config.baseUrl!=="https://api.deepseek.com" || config.model!=="deepseek-flash"){
    throw new Error("invalid-provider");
  }
  return fetch("https://api.deepseek.com"+path,{...init,cache:"no-store",redirect:"error"});
}
