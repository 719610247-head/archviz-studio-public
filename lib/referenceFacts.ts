import type { Bilingual, ReferenceSection } from "@/types/workbench";

// Only IDs from this vocabulary may carry observations from an image into the compiler.
export const referenceFacts = {
  "light-stone":["materials","浅色石质表面","pale stone-like surfaces"],
  "dark-stone":["materials","深色石质表面","dark stone-like surfaces"],
  "horizontal-texture":["materials","横向细纹","fine horizontal surface texture"],
  "veining":["materials","不规则浅色纹理","irregular pale veining"],
  "clear-glazing":["materials","透明玻璃观感","transparent glazing"],
  "concrete":["materials","清水混凝土观感","fair-faced concrete appearance"],
  "metal":["materials","金属质感","metallic finish"],
  "brick":["materials","砖材肌理","brick texture"],
  "timber":["materials","木材纹理","timber grain"],
  "matte":["materials","低反光哑面","matte, low-reflectance finish"],
  "rough":["materials","粗糙表面","coarse surface texture"],
  "weathered":["materials","克制的表面风化痕迹","subtle weathering on surfaces"],
  "overcast":["lighting","阴天漫射光","diffuse overcast daylight"],
  "hard-light":["lighting","明确边界的直射光","direct light with defined shadow edges"],
  "warm-light":["lighting","暖色局部照明","localized warm lighting"],
  "cool-light":["lighting","冷色局部照明","localized cool lighting"],
  "soft-shadows":["lighting","柔和阴影过渡","soft shadow transitions"],
  "strong-contrast":["lighting","清晰的明暗层次","defined light and shade"],
  "low-saturation":["tone","低饱和色调","muted saturation"],
  "warm-grey":["tone","暖灰调","warm gray palette"],
  "cool-grey":["tone","冷灰调","cool gray palette"],
  "monochrome":["tone","单色明度关系","monochromatic tonal separation"],
  "axial":["composition","轴线与对称秩序","axial order and symmetry"],
  "layers":["composition","近、中、远景层次","foreground, midground and background layering"],
  "framing":["composition","局部框景","partial framing"],
  "leading-lines":["composition","引导线","leading lines"],
  "eye-level":["camera","人视机位","eye-level viewpoint"],
  "elevated":["camera","抬升机位","elevated viewpoint"],
  "corner":["camera","转角观察","corner view"],
  "low-volume":["form","低平体量关系","low horizontal massing"],
  "repeated-bays":["form","连续构件节奏","repeated structural bays"],
  "water-edge":["environment","临水场地意向","a waterside setting"],
  "vegetation":["environment","克制的地景植被","restrained site planting"],
  "people-scale":["entourage","少量人物用于尺度对照","a few figures as scale cues"],
  "occupied":["entourage","日常使用氛围","everyday occupancy"],
  "fine-grain":["style","细微颗粒","subtle fine grain"],
  "soft-highlights":["style","柔和高光过渡","soft highlight roll-off"],
  "documentary":["style","克制的纪实成像","restrained documentary rendering"]
} as const;

export type ReferenceFact = keyof typeof referenceFacts;
export type Purpose = typeof referenceFacts[ReferenceFact][0];
export const purposeSections: Record<Purpose,ReferenceSection> = {
  form:"architecture", composition:"view",camera:"view",materials:"materials",lighting:"lighting",
  tone:"style", environment:"entourage",entourage:"entourage",style:"style"
};
export function readPurposes(value:unknown):Purpose[]{
  return Array.isArray(value)?[...new Set(value.filter((item):item is Purpose=>typeof item==="string" && Object.hasOwn(purposeSections,item)))]:[];
}
export function scopedFacts(value:unknown, allowed:readonly Purpose[]):ReferenceFact[]{
  if(!Array.isArray(value))return [];
  return [...new Set(value.slice(0,30).filter((id):id is ReferenceFact =>
    typeof id==="string" && Object.hasOwn(referenceFacts,id) && allowed.includes(referenceFacts[id as ReferenceFact][0])))];
}
export function factText(ids:readonly ReferenceFact[]):Bilingual{
  return {zh:ids.map(id=>referenceFacts[id][1]).join("、"),en:ids.map(id=>referenceFacts[id][2]).join(", ")};
}

// Legacy and user-editable sentences are retained for review. Only known attributes are extracted.
const legacyTerms: Partial<Record<ReferenceFact,RegExp>> = {
  "light-stone":/浅.{0,4}石材|pale stone|light.colou?red stone/i, "dark-stone":/深.{0,4}石材|dark stone/i,
  "horizontal-texture":/横向.{0,5}(?:纹理|细纹)|horizontal.{0,18}texture/i, "veining":/纹脉|veining/i,
  "clear-glazing":/透明玻璃|transparent glaz|clear glass/i, "concrete":/混凝土|concrete/i,
  "metal":/金属|metal(?:lic)?/i, "brick":/砖|brick/i, "timber":/木纹|木材|timber|wood grain/i,
  "matte":/哑光|磨砂|matte/i, "rough":/粗糙|rough texture/i, "weathered":/风化|weathered/i,
  "overcast":/阴天|overcast/i, "hard-light":/直射光|direct light|hard light/i,
  "warm-light":/暖光|暖色照明|warm light/i, "cool-light":/冷光|cool light/i,
  "soft-shadows":/柔.{0,5}阴影|soft shadows/i, "strong-contrast":/明暗反差|strong contrast/i,
  "low-saturation":/低饱和|muted saturation|desaturated/i, "warm-grey":/暖灰|warm gr[ae]y/i,
  "cool-grey":/冷灰|cool gr[ae]y/i, "monochrome":/黑白|单色|monochrom/i,
  "axial":/轴线|对称|symmetr|axial/i, "layers":/层次|layering/i, "framing":/框景|framing/i,
  "leading-lines":/引导线|leading lines/i, "eye-level":/人视|eye.level/i, "elevated":/高机位|elevated view/i,
  "corner":/转角|corner view/i, "low-volume":/低平体量|low horizontal massing/i,
  "repeated-bays":/构件节奏|repeated .{0,12}bays/i, "water-edge":/滨水|临水|waterfront|waterside/i,
  "vegetation":/植被|planting/i, "people-scale":/人物.{0,5}尺度|figures.{0,10}scale/i,
  "occupied":/使用氛围|occupancy/i, "fine-grain":/细微颗粒|fine grain/i,
  "soft-highlights":/高光过渡|highlight roll.off/i, "documentary":/纪实|documentary/i
};
export function legacyFacts(text:Bilingual,purpose:Purpose):ReferenceFact[]{
  return (Object.keys(referenceFacts) as ReferenceFact[]).filter(id=>referenceFacts[id][0]===purpose &&
    legacyTerms[id]?.test(text.zh+" "+text.en));
}
