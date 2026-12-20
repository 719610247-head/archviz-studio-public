import {initial, direction, fit, frame, bounds, ortho} from "@/lib/camera3d/camera.js";
import type {CameraView} from "@/types/camera";

export const angles = {
 one:["一点透视","One point"], two:["两点透视","Two point"], three:["三点透视","Three point"],
 standard:["标准正投影","Orthographic"],iso:["等轴测","Isometric"],axon:["自定义轴测","Axonometric"],
 eye:["人视","Eye level"],low:["低机位","Low"],raised:["抬升机位","Raised"],aerial:["鸟瞰","Aerial"],
 top:["垂直俯视","Top"],symmetry:["对称构图","Symmetry"],thirds:["三分构图","Thirds"],
 wide:["环境全景","Wide context"],detail:["建筑局部","Detail"]
};
export function visualView(id:string, current?:CameraView){
 const s=structuredClone(current??initial());
 const goal=bounds(s);
 if(id.startsWith("lens-")||id.startsWith("match-")){
   if(ortho(s))s.mode="three";
   s.focal=Number(id.split("-")[1]);
   if(!current){s.target=[0,2,0];s.sy=0;s.dist=26}
   if(id.startsWith("match-"))frame(s,{size:.68,center:[0,.03]});
   return s;
 }
 if(["one","two","three","standard","iso","axon"].includes(id)){
   s.mode=id as CameraView["mode"];
   Object.assign(s,direction(s,s.mode));
   if(s.mode==="three" && Math.abs(s.pitch)<1)s.pitch=-17;
   if(s.mode==="two" && Math.abs(Math.sin(s.az*Math.PI/90))<.01)s.az+=28;
   if(s.mode==="axon"&&!current)s.pitch=-21;
   if(current)frame(s,goal);else fit(s);
   return s;
 }
 s.mode=id==="top"?"standard":id==="symmetry"?"one":["low","raised","aerial"].includes(id)?"three":"two";
 s.roll=0;s.az=["top","symmetry"].includes(id)?0:34;
 s.pitch=({low:9,raised:-16,aerial:-48,top:-90} as Record<string,number>)[id]??0;
 if(id==="low")s.focal=18;
 fit(s);
 if(id==="eye"){s.target[1]=s.dims[2]*.42;frame(s,{size:.68,center:[0,0]})}
 if(id==="thirds")frame(s,{size:.52,center:[-.333,0]});
 if(id==="wide"||id==="detail")frame(s,{size:id==="wide"?.34:1.35,center:[0,0]});
 return s;
}
