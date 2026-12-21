import { factText, purposeSections, scopedFacts } from "@/lib/referenceFacts";
import { imagingPresets } from "@/data/imagingPresets";
import { cinematicStyles, resolveCinematicStyle, styleDimensions } from "@/data/cinematicStyles";
import type { StyleDimension } from "@/data/cinematicStyles";
import type { CinematicSelection, ImagingSelection, PromptInput, ReferenceControl } from "@/types/workbench";
import { hasViewDescription } from "@/lib/camera";

export const defaultStyleDimensions: StyleDimension[] = ["palette", "atmosphere", "finish"];

export function recommendCinematicStyles(brief: string, scene?: PromptInput["scene"]) {
  const text = brief.toLowerCase();
  return cinematicStyles.map(style => ({
    id: style.id, score: style.terms.filter(term => text.includes(term.toLowerCase())).length * 2 + (scene && style.scenes.includes(scene) ? 1 : 0)
  })).filter(style => style.score > 0).sort((a,b) => b.score - a.score).map(style => style.id);
}

export function validatedCinematicSelection(value: unknown): CinematicSelection | undefined {
  if (!value || typeof value !== "object") return;
  const item = value as Partial<CinematicSelection>;
  const style=resolveCinematicStyle(item.id);
  if (!style || !Array.isArray(item.dimensions)) return;
  return { id: style.id, dimensions: styleDimensions.filter(key => item.dimensions?.includes(key)), intensity: cinematicIntensity(item.intensity) };
}

export function cinematicIntensity(value:unknown){
  return typeof value==="number" && Number.isFinite(value)?Math.round(Math.max(0,Math.min(100,value))):35;
}
// Each row describes a visible accent for its own style. Only compile an allowed channel.
const accents:Record<string,[StyleDimension,string,string]>={
 "architecture-documentary":["finish","保留节点接缝两侧的细微亮度差","Resolve subtle value changes across existing joints"],
 naturalism:["palette","压低鲜艳色块的峰值","Reduce peak saturation in vivid patches"],
 "social-realism":["finish","细分磨损处的灰阶","Separate gray values in worn surfaces"],
 everyday:["palette","让相邻中间色平缓衔接","Blend adjacent midtones gradually"],
 "axial-formalism":["palette","沿重复构件统一相近色阶","Unify similar hues across repeated elements"],
 "spatial-narrative":["atmosphere","以重叠边缘区分前后层次","Clarify depth through overlapping edges"],
 minimalism:["palette","收窄中性面之间的色相差","Narrow hue differences between neutral planes"],
 monumental:["finish","清楚交代体块转折处的边缘","Resolve edges at changes of plane"],
 "poetic-realism":["finish","让高光边缘缓慢回落到中间调","Ease bright edges gradually into midtones"],
 "urban-nostalgia":["palette","让中间调偏向暖灰","Bias midtones toward warm gray"],
 liminal:["atmosphere","保留过渡空间的远近层次","Separate depth planes within transitional spaces"],
 noir:["finish","细分近黑区域的灰阶","Separate near-black values"],
 chiaroscuro:["finish","细分亮面中接近白色的层次","Differentiate near-white tones on illuminated surfaces"],
 "atmospheric-scifi":["atmosphere","逐层减弱远景的局部反差","Reduce local contrast progressively with distance"],
 "urban-neon":["palette","分离发光面与邻近区域的色相","Separate luminous hues from adjacent tones"],
 "retro-film":["finish","在中间调保留细颗粒","Retain fine grain in midtones"],
 editorial:["finish","加强材料交界处的微反差","Increase microcontrast at material junctions"]
};
function graded(style:typeof cinematicStyles[number],key:StyleDimension,strength:number){
 const trait=style.traits[key],accent=accents[style.id];
 if(accent?.[0]!==key)return trait;
 if(strength<=20)return {zh:"轻微"+accent[1],en:"Subtly "+accent[2].toLowerCase()};
 if(strength<=50)return trait;
 const level=strength<=80?["适度","Moderately "]:["着重","Distinctly "];
 return {zh:trait.zh+"，"+level[0]+accent[1],en:trait.en+". "+level[1]+accent[2].toLowerCase()};
}
const categoryRules: [StyleDimension, RegExp][] = [
  ["lighting", /灯光|光线|布光|光照|照明|lighting|light source/i],
  ["palette", /色彩|色调|调色|色板|palette|colou?r|grading/i],
  ["atmosphere", /氛围|空气|天气|天空|atmosphere|weather|sky/i],
  ["finish", /成像|后期|质感|颗粒|film grain|finish|post.process/i]
];

const explicitRules: [StyleDimension, RegExp][] = [
  ["lighting", /阴天|侧光|光影|斜光|sunset|side light|直射光|自然光|光线|暖光|冷光|日照|逆光|顶光|散射光|漫射光|柔光|掠射光|灯光|布光|照明|overcast|diffuse|soft light|daylight|sunlight|backlight|lighting|warm light|light source/i],
  ["palette", /色调|色温|色彩|低饱和|黑白|冷暖|调色|monochrome|black and white|palette|saturat|grading/i],
  ["atmosphere", /雨后|雨夜|下雨|落雪|雾|晴朗|潮湿|rain|overcast|snow|fog|haze|humid|clear sky/i],
  ["finish", /颗粒|胶片感|成像质感|grain|analog look|digital sheen/i]
];

export function eligibleReferences(input: Pick<PromptInput, "camera" | "brief" | "notes" | "references">):ReferenceControl[] {
  const lockedCamera=!!input.camera || hasViewDescription(input.brief+"\n"+input.notes);
  const explicit=input.brief+" "+input.notes;
  const lightLocked=explicitRules[0][1].test(explicit) || /漫射光|柔光|diffuse|soft light/i.test(explicit);
  const toneLocked=explicitRules[1][1].test(explicit);
  return input.references.flatMap(item=>{
    if(!item.purpose || (lockedCamera && isCameraReference(item)) ||
      (lightLocked && item.purpose==="lighting") || (toneLocked && item.purpose==="tone"))return [];
    const facts=scopedFacts(item.facts,[item.purpose]);
    return facts.length?[{...item,facts,section:purposeSections[item.purpose],instruction:factText(facts)}]:[];
  });
}

export function conflictingReferences(input: Pick<PromptInput,"camera"|"brief"|"notes"|"references">) {
  const permitted=eligibleReferences(input);
  const pairs=[["overcast","hard-light"],["soft-shadows","hard-light"],["monochrome","warm-grey"],["monochrome","cool-grey"]] as const;
  const present=new Set(permitted.flatMap(item=>item.facts??[]));
  return pairs.find(([first,second])=>present.has(first)&&present.has(second));
}

export function isCameraReference(reference: ReferenceControl) {
  return reference.section === "view" || /镜头|机位|视角|透视|构图|camera|lens|viewpoint|perspective|composition/i.test(reference.category.zh + " " + reference.category.en);
}

type TreatmentInput = Pick<PromptInput, "brief" | "notes" | "references" | "controls" | "cinematic" | "camera" | "imaging">;

export function validateImagingSelection(value: unknown): ImagingSelection | undefined {
  if (!value || typeof value !== "object") return;
  const input = value as Partial<ImagingSelection>;
  const base = imagingPresets.find(item => item.group === "base" && item.id === input.base)?.id;
  const oldFilter=imagingPresets.find(item=>item.id===input.filter);
  const filter = oldFilter?.group==="filter" ? oldFilter.id : undefined;
  const polarizer=imagingPresets.find(item=>item.group==="polarizer" && item.id===(input.polarizer??input.filter))?.id;
  const exposure=imagingPresets.find(item=>item.group==="exposure" && item.id===(input.exposure??input.filter))?.id;
  const grade = imagingPresets.find(item => item.group === "grade" && item.id === input.grade)?.id;
  return base || filter || grade || polarizer || exposure ? { base, filter, grade, polarizer, exposure } : undefined;
}

function lockedDimensions(input: TreatmentInput) {
  const directives = [input.brief, input.notes, ...input.controls.map(control => control.instruction)].join("\n");
  const references = eligibleReferences(input);
  const lockedFromPurposes=references.flatMap(({purpose})=>purpose==="lighting"?["lighting","atmosphere"] as const : purpose==="tone"?["palette"] as const : purpose==="style"?["finish"] as const:[]);
  const used = categoryRules.filter(([key, rule]) => references.some(ref =>
    // A material finish describes a surface, not photographic processing.
    !(key === "finish" && ref.section === "materials") && rule.test(ref.category.zh + " " + ref.category.en))
    || input.controls.some(control => rule.test(control.source + " " + control.region))).map(([key]) => key);
  return new Set<StyleDimension>([
    ...lockedFromPurposes, ...used, ...explicitRules.filter(([, rule]) => rule.test(directives)).map(([key]) => key)
  ]);
}

export function imagingTreatment(input: TreatmentInput) {
  const blocked = lockedDimensions(input);
  const selection = validateImagingSelection(input.imaging);
  const gradeKeys=new Set(Object.keys(imagingPresets.find(item=>item.id===selection?.grade)?.traits??{}).filter(key=>!blocked.has(key as StyleDimension)));
  const preserveReflections=/保留[^。！？；]{0,42}(?:倒影|反射)|(?:keep|preserve|retain)\b[^.!?;]{0,85}\breflect/i.test([input.brief,input.notes,...input.controls.map(c=>c.instruction)].join(" "));
  return imagingPresets.filter(item => item.id === selection?.[item.group])
    .map(item => ({
      item,
      reflectionBlocked:item.id==="cpl" && preserveReflections,
      active: styleDimensions.flatMap(key => !blocked.has(key) && (item.group==="grade" || !gradeKeys.has(key)) && !(item.id==="cpl" && preserveReflections) && item.traits[key] ? [{ key, instruction: item.traits[key] }] : []),
      blocked: styleDimensions.filter(key => (blocked.has(key) || (item.group!=="grade" && gradeKeys.has(key)) || (item.id==="cpl" && preserveReflections)) && item.traits[key])
    }));
}

export function cinematicTreatment(input: TreatmentInput) {
  const style = resolveCinematicStyle(input.cinematic?.id);
  const strength=cinematicIntensity(input.cinematic?.intensity);
  const dimensions = strength ? input.cinematic?.dimensions ?? [] : [];
  const blocked = lockedDimensions(input);
  const imagingKeys = new Set(imagingTreatment(input).flatMap(preset => preset.active.map(trait => trait.key)));
  const imagingOverrides = dimensions.filter(key => !blocked.has(key) && imagingKeys.has(key));
  imagingKeys.forEach(key => blocked.add(key));
  return {
    imagingOverrides,
    cameraConflict:!!style?.axis && !!input.camera && input.camera.shot?.view.mode!=="one",
    active: style ? styleDimensions.filter(key=>dimensions.includes(key)&&!blocked.has(key)).map(key => ({ key, instruction: graded(style,key,strength) })) : [],
    blocked: dimensions.filter(key => blocked.has(key))
  };
}
