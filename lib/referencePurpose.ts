import { factText, legacyFacts } from "@/lib/referenceFacts";
import { exampleReferences, type ReferenceImage } from "@/data/studioExamples";
import { referenceSectionFor } from "@/data/referenceSections";
import type { Bilingual, ReferenceSection, VisualElement } from "@/types/workbench";

export const referencePurposes = {
  form:{zh:"建筑形态",en:"Architectural form",section:"architecture"},
  composition:{zh:"空间构图",en:"Spatial composition",section:"view"},
  camera:{zh:"摄影视角",en:"Camera viewpoint",section:"view"},
  materials:{zh:"材质与构造",en:"Materials and construction",section:"materials"},
  lighting:{zh:"光线与氛围",en:"Light and atmosphere",section:"lighting"},
  tone:{zh:"色彩与影调",en:"Color and tone",section:"style"},
  environment:{zh:"景观与环境",en:"Landscape and setting",section:"entourage"},
  entourage:{zh:"人物及使用氛围",en:"People and occupancy",section:"entourage"},
  style:{zh:"整体视觉风格",en:"Visual style",section:"style"}
} as const satisfies Record<string,Bilingual & {section:ReferenceSection}>;
export type Purpose = keyof typeof referencePurposes;
export const purposes = Object.keys(referencePurposes) as Purpose[];
export const purposesOf = (image:ReferenceImage) => image.purposes ?? purposes;

export function purposeOf(element:VisualElement):Purpose {
  if(element.purpose)return element.purpose;
  const section=element.section ?? referenceSectionFor(element.category);
  const label=element.category.zh+" "+element.category.en;
  if(/色彩|色调|影调|调色|palette|colou?r|tonal/i.test(label))return "tone";
  if(/构图|布局|composition|framing|layout/i.test(label))return "composition";
  switch(section){
    case "view":return "camera";
    case "architecture":case "subject":return "form";
    case "lighting":return "lighting";
    case "materials":return "materials";
    case "entourage":return /人物|人群|people|figure|occupancy/i.test(label) ? "entourage" : "environment";
    default:return "style";
  }
}

export function referenceElements(image:ReferenceImage):VisualElement[] {
  const allowed=purposesOf(image);
  return [...(image.elements??(image.sample?exampleReferences.find(e=>e.id===image.id)?.elements:undefined)??[]),...(image.manual??[])].filter(e=>allowed.includes(purposeOf(e))).map(e=>
    image.edits?.[e.id] ? {...e,instruction:image.edits[e.id],facts:undefined} : e);
}
export function compileReference(element:VisualElement){
  const purpose=purposeOf(element);
  const facts=element.facts ?? legacyFacts(element.instruction,purpose);
  if(!facts.length)return;
  return {purpose,facts,section:referencePurposes[purpose].section,category:referencePurposes[purpose],instruction:factText(facts)};

}