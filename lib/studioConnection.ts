import "server-only";
import type { NextResponse } from "next/server";
import { publicKey } from "@/lib/publicSafety";

export type ModelConnection = {provider:string;apiKey:string;baseUrl:string;model:string};
export function getStudioSession(request:Request){
  return {session:{key:publicKey(request),events:undefined as import("@/types/studioConnection").StudioConnectionInfo["calls"]}};
}
export function sameStudioOrigin(_request:Request){return true;}
export function attachStudioSession(response:NextResponse,_request:Request,_context:unknown){
  response.headers.set("Cache-Control","private, no-store");
  return response;
}
export function activeModel(session:ReturnType<typeof getStudioSession>["session"],_vision?:boolean):ModelConnection {
  return {provider:"deepseek",baseUrl:"https://api.deepseek.com",apiKey:session.key,model:"deepseek-flash"};
}
export function modelTokenOptions(_config:ModelConnection,limit:number){
  return {max_tokens:limit,thinking:{type:"disabled"}};
}
export function beginModelRequest(_session:unknown,_config:ModelConnection){return (_usage:unknown)=>{};}
