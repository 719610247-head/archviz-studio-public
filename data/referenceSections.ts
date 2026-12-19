import type { Bilingual, ReferenceSection } from "@/types/workbench";

export const referenceSections = ["view", "subject", "architecture", "materials", "lighting", "entourage", "style", "negative"] as const;

export const referenceSectionLabels: Record<ReferenceSection, Bilingual> = {
  view: { zh: "视角与几何控制", en: "View and geometry" },
  subject: { zh: "画面主体", en: "Subject" },
  architecture: { zh: "建筑特征", en: "Architectural features" },
  materials: { zh: "材料系统", en: "Materials" },
  lighting: { zh: "光线与氛围", en: "Lighting and atmosphere" },
  entourage: { zh: "环境与配景", en: "Environment and entourage" },
  style: { zh: "表现风格", en: "Rendering style" },
  negative: { zh: "限制与负面建议", en: "Limitations and negative guidance" }
};

export function referenceSectionFor(category: Bilingual): ReferenceSection {
  const text = category.zh + " " + category.en;
  const routes: [ReferenceSection, RegExp][] = [
    ["view", /镜头|机位|视角|透视|构图|camera|lens|viewpoint|perspective|composition/i],
    ["subject", /主体|主题|场景类型|subject|program|main scene/i],
    ["materials", /材质|材料|material|texture|surface/i],
    ["lighting", /光线|灯光|光照|天气|天空|氛围|lighting|light source|weather|sky|atmosphere/i],
    ["architecture", /开口|立面|体量|屋顶|构件|opening|facade|massing|roof/i],
    ["entourage", /环境|人物|人群|配景|道路|场地|environment|people|entourage|context|street|landscape/i],
    ["negative", /负面|限制|排除|negative|avoid|limitation/i]
  ];
  return routes.find(([, rule]) => rule.test(text))?.[0] ?? "style";
}
