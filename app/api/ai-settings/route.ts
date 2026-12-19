import { NextResponse } from "next/server";
import { publicGate } from "@/lib/publicSafety";
import { activeModel, getStudioSession } from "@/lib/studioConnection";
import { modelJson, upstreamError, safeError, calls, ModelError } from "@/lib/modelJson";
import { modelFetch } from "@/lib/modelTransport";

export const runtime="nodejs";
export const maxDuration=90;
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export function GET(){
  return reply({active:"local",effectiveProvider:"local",textModel:"",visionModel:"",usage:[]});
}
export async function POST(request:Request){
  const denied=publicGate(request);
  if(denied)return denied;
  if(request.headers.get("x-archviz-operation")!=="test")return reply({error:"invalid-settings"},400);
  const {session}=getStudioSession(request);
  const config=activeModel(session);
  if(!config.apiKey)return reply({error:"missing-key"},401);
  try{
    const lists=await modelFetch(config,"/models",{headers:{Authorization:"Bearer "+config.apiKey},
      signal:AbortSignal.any([request.signal,AbortSignal.timeout(10000)])});
    if(!lists.ok)throw new ModelError(upstreamError(lists.status));
    const models=await lists.json() as {data?:{id:string}[]};
    if(!Array.isArray(models.data) || !models.data.some(model=>model.id==="deepseek-flash"))return reply({error:"text-model-not-found"},422);
    const text=await modelJson(request,session,config,"test-text",'Return JSON {"answer":number}.',"What is 2 + 5?",[],64);
    if(text.answer!==7)return reply({error:"invalid-schema"},502);
    // Two solid swatches in a project-owned PNG verify actual image input.
    const expected="blue";
    const image="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAIAAAAt/+nTAAAAO0lEQVR4nO3PMQ0AAAzDsEEYf4DFMQw7+lnKHcmT3WrlfQYAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4NsB4dgweWNpIu4AAAAASUVORK5CYII=";
    const visual=await modelJson(request,session,config,"test-vision",'Return JSON {"color":"red or blue"}.',"What color fills the right half of the image?",[image],64);
    if(visual.color!==expected)return reply({error:"vision-mismatch"},502);
    return reply({text:true,vision:true,calls:calls(session)});
  }catch(e){return reply({error:safeError(e)},502);}
}
