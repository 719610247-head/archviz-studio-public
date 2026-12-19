import "server-only";
import { modelFetch } from "./modelTransport";
import { beginModelRequest, modelTokenOptions, type ModelConnection, type getStudioSession } from "./studioConnection";

type Session = ReturnType<typeof getStudioSession>["session"];
type Call = { httpStatus?:number; responseModel?:string; at?:string; hitTokens?:number; model:string; task:string; elapsedMs:number; input:number|null; output:number|null; cached:boolean; status:string };

export function calls(session:Session){return session.events ?? [];}
function append(session:Session,call:Call){
  const rows=calls(session);
  rows.unshift(call);
  session.events=rows.slice(0,60);
}
export function cacheHit(session:Session, model:string,task:string){
  append(session,{model,task,elapsedMs:0,input:0,output:0,cached:true,status:"ok"});
}
export function upstreamError(status:number){
  return ({401:"credential-rejected",402:"insufficient-balance",403:"permission-denied",404:"model-not-found",422:"invalid-model-input",429:"rate-limited",400:"invalid-model-input"} as Record<number,string>)[status] ?? "service-failed";
}
const parsedCalls=new WeakMap<object,Call>();
export class ModelError extends Error {}
export function invalidOutput(value:object,reason="invalid-schema"){
  const call=parsedCalls.get(value);
  if(call)call.status=reason;
  return new ModelError(reason);
}
export function safeError(e:unknown){return e instanceof ModelError ? e.message : "network-failed";}
export async function modelJson(request:Request,session:Session,config:ModelConnection,task:string,system:string,input:string,images:string[],limit:number){
  const content=images.length ? [{type:"text",text:input},...images.map(url=>({type:"image_url",image_url:{url}}))] : input;
  const payload=JSON.stringify({model:config.model,messages:[{role:"system",content:system},{role:"user",content}],response_format:{type:"json_object"},...modelTokenOptions(config,limit)});
  for(let attempt=0;;attempt++){
    const start=Date.now(), report=beginModelRequest(session,config);
    const event:Call={at:new Date(start).toISOString(),model:config.model,task,elapsedMs:0,input:null,output:null,cached:false,status:"ok"};
    const timeout=AbortSignal.timeout(60000);
    try{
      const response=await modelFetch(config,"/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+config.apiKey},body:payload,cache:"no-store",redirect:"error",signal:AbortSignal.any([request.signal,timeout])});
      event.httpStatus=response.status;
      if(!response.ok){
        event.status=upstreamError(response.status);
        if(attempt===0 && response.status===503 && !request.signal.aborted) continue;
        throw new ModelError(event.status);
      }
      const data=await response.json();report(data.usage);
      if(typeof data.model==="string")event.responseModel=data.model;
      if(Number.isSafeInteger(data.usage?.prompt_cache_hit_tokens))event.hitTokens=data.usage.prompt_cache_hit_tokens;
      event.input=Number.isSafeInteger(data.usage?.prompt_tokens)?data.usage.prompt_tokens:null;
      event.output=Number.isSafeInteger(data.usage?.completion_tokens)?data.usage.completion_tokens:null;
      const choice=data.choices?.[0];
      if(choice?.finish_reason==="length") throw new ModelError("truncated");
      if(!choice?.message?.content?.trim()) throw new ModelError("empty-response");
      const obj=JSON.parse(choice.message.content);
      if(!obj || typeof obj!=="object" || Array.isArray(obj)) throw new ModelError("invalid-json");
      parsedCalls.set(obj,event);
      return obj as Record<string,unknown>;
    } catch(e){
      event.status=e instanceof SyntaxError?"invalid-json":timeout.aborted?"timeout":request.signal.aborted?"cancelled":safeError(e);
      throw new ModelError(event.status);
    } finally {event.elapsedMs=Date.now()-start;append(session,event);}
  }
}