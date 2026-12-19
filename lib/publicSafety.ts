import "server-only";
import { NextResponse } from "next/server";

const limits=new Map<string,{count:number;until:number}>();
function reject(error:string,status:number){
  return NextResponse.json({error},{status,headers:{"Cache-Control":"no-store"}});
}
export function publicKey(request:Request){
  const raw=request.headers.get("authorization") ?? "";
  return /^Bearer ([a-zA-Z0-9_-]{10,128})$/.exec(raw)?.[1] ?? "";
}
export function publicGate(request:Request){
  const url=new URL(request.url);
  const host=request.headers.get("host");
  const local=host==="127.0.0.1:3188";
  const expected=(local?"http://":"https://")+host;
  if(!host || (!local && url.protocol!=="https:") || request.headers.get("origin")!==expected ||
    request.headers.get("sec-fetch-site")==="cross-site")return reject("cross-origin",403);
  if(!request.headers.get("content-type")?.startsWith("application/json"))return reject("invalid-input",415);
  if(Number(request.headers.get("content-length"))>3_200_000)return reject("body-too-large",413);
  if(request.headers.has("authorization") && !publicKey(request))return reject("credential-rejected",401);
  if(!publicKey(request))return;
  const client=process.env.VERCEL ? request.headers.get("x-vercel-forwarded-for") ?? "unknown" : "local";
  const now=Date.now();
  for(const [k,v] of limits)if(v.until<=now)limits.delete(k);
  const bucket=limits.get(client) ?? {count:0,until:now+60_000};
  if(bucket.count>=12 || (!limits.has(client) && limits.size>=1024))return reject("rate-limited",429);
  bucket.count++;
  limits.set(client,bucket);
}
function jpegSize(bytes:Buffer){
  if(bytes.readUInt16BE(0)!==0xffd8)return;
  for(let pos=2;pos+9<bytes.length;){
    if(bytes[pos++]!==255)return;
    while(bytes[pos]===255)pos++;
    const marker=bytes[pos++];
    if(marker===0xda || marker===0xd9 || pos+2>=bytes.length)return;
    const length=bytes.readUInt16BE(pos);
    if(length<2 || pos+length>bytes.length)return;
    if([0xc0,0xc1,0xc2].includes(marker) && length>=8)return [bytes.readUInt16BE(pos+5),bytes.readUInt16BE(pos+3)];
    pos+=length;
  }
}
export function validPublicImages(images:string[]){
  return images.length<=4 && images.every(image=>{
    const split=image.indexOf(",");
    if(split<0 || image.length>1_150_000)return false;
    const bytes=Buffer.from(image.slice(split+1),"base64");
    if(bytes.length<32)return false;
    const dims=image.startsWith("data:image/png;") && bytes.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex"))
      && bytes.toString("ascii",12,16)==="IHDR"
      ? [bytes.readUInt32BE(16),bytes.readUInt32BE(20)] : image.startsWith("data:image/jpeg;") ? jpegSize(bytes) : undefined;
    return !!dims && dims.every(side=>side>0 && side<=1600);
  });
}
