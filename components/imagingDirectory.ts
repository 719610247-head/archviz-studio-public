import { imagingPresets } from "@/data/imagingPresets";
import { professionalKnowledge } from "@/data/professionalKnowledge";

export const sections = {
  motion:["电影拍摄胶片","Motion capture film"],
  still:["静态摄影胶片","Still photography"],
  print:["电影印片","Print emulation"],
  digital:["数字模拟","Digital simulation"],
  diffusion:["柔化与扩散","Diffusion"],
  reflection:["偏振与反射控制","Polarization"],
  density:["曝光控制","Exposure control"],
  effect:["特殊光学效果","Optical effects"],
  protection:["防护滤镜","Protection"],
  grade:["数字调色","Grading"]
};

type Preset=typeof imagingPresets[number];
type Section=keyof typeof sections;
const knowledge=new Map(professionalKnowledge.map(x=>[x.id,x]));
export const entry=(x:Preset)=>knowledge.get(x.id);
export type Series={name:string;en:string;section:Section;items:Preset[];cue:string[]};

// Presentation groups only. Application and conflicts still use the original slot and ID.
function group(section:Section,name:string,ids:string,zh:string,en:string,english=name):Series{
  const keys=ids.split(" ");
  const items=keys.map(id=>imagingPresets.find(x=>x.id===id)!);
  return {name,en:english,section,items,cue:[zh,en]};
}
const groups=[
  group("motion","Kodak VISION3","vision3-50d vision3-250d vision3-200t vision3-500t","日光与钨丝灯负片 · 亮部层次","Daylight and tungsten negatives · highlight detail"),
  group("still","Kodak Portra","portra-160 portra-400 portra-800","柔和中间调 · 自然材质色","Soft midtones · natural surfaces"),
  group("still","Kodak EKTACOLOR PRO","ektacolor-160 ektacolor-400 ektacolor-800","材料本色 · 亮部细节","Material color · highlight detail"),
  group("still","Kodak T-MAX","tmax-100 tmax-400","黑白灰阶 · 清晰边界","Monochrome · clear edges"),
  group("still","Ilford DELTA","delta-100 delta-400","细腻灰阶 · 暗部纹理","Smooth values · shadow texture"),
  group("still","Ilford Plus","hp5 fp4","经典黑白 · 颗粒层次","Classic monochrome · grain"),
  group("digital","Fujifilm",imagingPresets.filter(x=>entry(x)?.subcategory==="digital-simulation").map(x=>x.id).join(" "),"数字胶片模拟 · 彩色与黑白","Film simulations · color and monochrome"),
  group("diffusion","Black Pro-Mist","pro-mist-1-8 pro-mist-1-4","高光扩散 · 两档光学规格","Highlight diffusion · two optical grades"),
  group("grade","基础调色","temperature saturation contrast rolloff shadow-detail warm-cool monochrome","色温、反差与影调","Temperature, contrast and tone","Color controls"),
  group("grade","质感与光效","grain halation diffusion vignette","颗粒、高光与边缘","Grain, highlights and edges","Texture and light"),
  group("grade","风格调色","grading bleach teal-orange film-emulation matte-look","后期观感与冷暖分离","Post looks and color separation","Creative grades")
];
const singles:Record<string,Section>={
  "alexa-35":"digital",cpl:"reflection",nd:"density",gnd:"density","uv-clear":"protection",
  streak:"effect","ultra-contrast":"effect"
};
for(const x of imagingPresets){
  if(groups.some(g=>g.items.includes(x)))continue;
  const item=entry(x);
  const section=singles[x.id]??(item?.subcategory==="print-emulation"?"print":
    item?.subcategory==="motion-negative-and-reversal"?"motion":item?.subcategory==="optical-filter"?"diffusion":"still");
  groups.push({section,name:item?.name.zh??x.name,en:x.name,items:[x],cue:[]});
}
export const series=groups;
export const containing=(id?:string)=>series.find(g=>g.items.some(x=>x.id===id));
const normalize=(s:string)=>s.toLowerCase().replace(/[\s·-]/g,"");
export function searchSeries(query:string,section:string){
  const words=query.trim().split(/\s+/).map(normalize);
  return series.filter(g=>!section||g.section===section).flatMap(g=>{
    const common=[g.name,g.en,...sections[g.section],...g.cue];
    const results=g.items.filter(x=>{
      const item=entry(x);
      const terms=[...common,x.name,x.id,item?.name.zh??"",...item?.aliases??[],item?.positivePrompt.zh??"",item?.positivePrompt.en??""].map(normalize);
      return words.every(w=>terms.some(t=>t.includes(w)));
    });
    return results.length?[{g,results}]:[];
  });
}
