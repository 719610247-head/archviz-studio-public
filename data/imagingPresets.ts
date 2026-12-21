import { bilingual, professionalKnowledge, sources } from "@/data/professionalKnowledge";
import type { StyleDimension } from "@/data/cinematicStyles";
import type { Bilingual } from "@/types/workbench";

interface ImagingPreset {
  id:string;
  group:"base"|"filter"|"grade"|"polarizer"|"exposure";
  name:string;
  category:Bilingual;
  description:Bilingual;
  traits:Partial<Record<StyleDimension,Bilingual>>;
  source:string;
}

const category:Record<string,Bilingual>={
 "motion-negative-and-reversal":bilingual("电影拍摄胶片","Motion-picture capture"),
 "still-film":bilingual("静态摄影胶片","Still film"),
 "black-white":bilingual("黑白拍摄胶片","Black-and-white capture"),
 "digital-simulation":bilingual("数字胶片模拟","Digital film simulation"),
 "optical-filter":bilingual("光学滤镜","Optical filters"),
 "print-emulation":bilingual("印片模拟","Print emulation"),
 "digital-grade":bilingual("数字调色与后期","Grading and post")
};
export const imagingPresets:ImagingPreset[] = [
  ...professionalKnowledge.flatMap<ImagingPreset>(item=>item.slot?[{
    id:item.id,group:item.id==="cpl"?"polarizer":["nd","gnd"].includes(item.id)?"exposure":item.slot,name:item.name.en,category:category[item.subcategory],
    description:item.technicalDescription,source:item.evidence[0]?.url??"",
    traits:Object.fromEntries(item.affectedDimensions.map(key=>[key,item.positivePrompt]))
  }]:[]),
  {id:"alexa-35",group:"base",name:"ARRI ALEXA 35 · REVEAL",category:bilingual("数字成像","Digital imaging"),
   description:bilingual("保留旧项目的数字成像选项。","Digital imaging preset for existing drafts."),
   traits:{palette:bilingual("自然材料颜色与平稳明暗","Natural material colors and balanced tones")},source:sources.grade}
];
