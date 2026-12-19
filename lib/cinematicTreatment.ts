import { imagingPresets } from "@/data/imagingPresets";
import { cinematicStyles, styleDimensions } from "@/data/cinematicStyles";
import type { StyleDimension } from "@/data/cinematicStyles";
import type { CinematicSelection, ImagingSelection, PromptInput, ReferenceControl } from "@/types/workbench";
import { hasViewDescription } from "@/lib/camera";

export const defaultStyleDimensions: StyleDimension[] = ["palette", "atmosphere", "finish"];

export function recommendCinematicStyles(brief: string) {
  const text = brief.toLowerCase();
  return cinematicStyles.map(style => ({
    id: style.id, score: style.terms.filter(term => text.includes(term)).length
  })).filter(style => style.score > 0).sort((a,b) => b.score - a.score).map(style => style.id);
}

export function validatedCinematicSelection(value: unknown): CinematicSelection | undefined {
  if (!value || typeof value !== "object") return;
  const item = value as Partial<CinematicSelection>;
  if (!cinematicStyles.some(style => style.id === item.id) || !Array.isArray(item.dimensions)) return;
  return { id: item.id!, dimensions: styleDimensions.filter(key => item.dimensions?.includes(key)) };
}

const categoryRules: [StyleDimension, RegExp][] = [
  ["lighting", /灯光|光线|布光|光照|照明|lighting|light source/i],
  ["palette", /色彩|色调|调色|色板|palette|colou?r|grading/i],
  ["atmosphere", /氛围|空气|天气|天空|atmosphere|weather|sky/i],
  ["finish", /成像|后期|质感|颗粒|film grain|finish|post.process/i]
];

const explicitRules: [StyleDimension, RegExp][] = [
  ["lighting", /暖光|冷光|日照|逆光|顶光|散射光|掠射光|灯光|布光|照明|overcast light|daylight|sunlight|backlight|lighting|warm light|light source/i],
  ["palette", /色调|色温|色彩|低饱和|黑白|冷暖|调色|monochrome|black and white|palette|saturat|grading/i],
  ["atmosphere", /雨后|雨夜|下雨|落雪|雾|晴朗|潮湿|rain|overcast|snow|fog|haze|humid|clear sky/i],
  ["finish", /颗粒|胶片感|成像质感|grain|analog look|digital sheen/i]
];

export function eligibleReferences(input: Pick<PromptInput, "camera" | "brief" | "notes" | "references">) {
  if (!input.camera && !hasViewDescription(input.brief + "\n" + input.notes)) return input.references;
  return input.references.filter(item => !isCameraReference(item));
}

export function isCameraReference(reference: ReferenceControl) {
  return reference.section === "view" || /镜头|机位|视角|透视|构图|camera|lens|viewpoint|perspective|composition/i.test(reference.category.zh + " " + reference.category.en);
}

type TreatmentInput = Pick<PromptInput, "brief" | "notes" | "references" | "controls" | "cinematic" | "camera" | "imaging">;

export function validateImagingSelection(value: unknown): ImagingSelection | undefined {
  if (!value || typeof value !== "object") return;
  const input = value as Partial<ImagingSelection>;
  const base = imagingPresets.find(item => item.group === "base" && item.id === input.base)?.id;
  const filter = imagingPresets.find(item => item.group === "filter" && item.id === input.filter)?.id;
  return base || filter ? { base, filter } : undefined;
}

function lockedDimensions(input: TreatmentInput) {
  const directives = [input.brief, input.notes, ...input.controls.map(control => control.instruction)].join("\n");
  const references = eligibleReferences(input);
  const used = categoryRules.filter(([key, rule]) => references.some(ref =>
    // A material finish describes a surface, not photographic processing.
    !(key === "finish" && ref.section === "materials") && rule.test(ref.category.zh + " " + ref.category.en))
    || input.controls.some(control => rule.test(control.source + " " + control.region))).map(([key]) => key);
  return new Set<StyleDimension>([
    ...used, ...explicitRules.filter(([, rule]) => rule.test(directives)).map(([key]) => key)
  ]);
}

export function imagingTreatment(input: TreatmentInput) {
  const blocked = lockedDimensions(input);
  const selection = validateImagingSelection(input.imaging);
  return imagingPresets.filter(item => item.id === selection?.base || item.id === selection?.filter)
    .map(item => ({
      item,
      active: styleDimensions.flatMap(key => !blocked.has(key) && item.traits[key] ? [{ key, instruction: item.traits[key] }] : []),
      blocked: styleDimensions.filter(key => blocked.has(key) && item.traits[key])
    }));
}

export function cinematicTreatment(input: TreatmentInput) {
  const style = cinematicStyles.find(item => item.id === input.cinematic?.id);
  const dimensions = input.cinematic?.dimensions ?? [];
  const blocked = lockedDimensions(input);
  const imagingKeys = new Set(imagingTreatment(input).flatMap(preset => preset.active.map(trait => trait.key)));
  const imagingOverrides = dimensions.filter(key => !blocked.has(key) && imagingKeys.has(key));
  imagingKeys.forEach(key => blocked.add(key));
  return {
    imagingOverrides,
    active: style ? dimensions.filter(key => !blocked.has(key)).map(key => ({ key, instruction: style.traits[key] })) : [],
    blocked: dimensions.filter(key => blocked.has(key))
  };
}
