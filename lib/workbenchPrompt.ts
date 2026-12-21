import { contradictsBrief } from "@/lib/promptConflicts";
import type { Bilingual, Locale, PromptInput, PromptResult } from "@/types/workbench";
import type { PromptContribution, PromptOrigin, PromptTrace } from "@/types/knowledge";
import { cameraInstruction, lensMode } from "@/lib/camera";
import { cinematicTreatment, eligibleReferences, imagingTreatment } from "@/lib/cinematicTreatment";
import { styleDimensionLabels } from "@/data/cinematicStyles";
import { caseStructure, sectionForReference, sectionTitles, taskStructure } from "@/lib/workbenchStructure";
import type { PromptSections, SectionKey } from "@/lib/workbenchStructure";

export const sampleBrief: Bilingual = {
  zh: "为滨水公共建筑制作一张雨后改造效果图。保留原有体量、开口与人视构图，入口有暖光，湿润铺地上有微弱倒影。",
  en: "Create a post-rain renovation rendering of a waterfront public building. Preserve the original massing, openings, and eye-level composition. Add warm entrance light with subtle reflections on the wet pavement."
};

export const sceneLabels: Record<PromptInput["scene"], Bilingual> = {
  exterior: { zh: "建筑外部效果图", en: "Exterior architectural visualization" },
  interior: { zh: "室内效果图", en: "Interior architectural visualization" },
  aerial: { zh: "高位场地总览", en: "Elevated architectural site overview" },
  diagram: { zh: "建筑分析图", en: "Architectural analysis diagram" }
};

function sentence(text: string, locale: Locale) {
  const trimmed = text.trim();
  return trimmed && !/[.。!?！？]$/.test(trimmed) ? trimmed + (locale === "zh" ? "。" : ".") : trimmed;
}

function combine(locale: Locale, lines: (string | undefined)[]) {
  return [...new Set(lines.filter((line): line is string => !!line).map(line => sentence(line, locale)))].join(locale === "zh" ? "" : " ");
}

const regionGuidance = {
  material: { zh: "仅替换被选材质区域，匹配光向、尺度与接缝。", en: "Replace only the selected material zones, matching light direction, scale, and joints." },
  mask: { zh: "局部改动限定在指定遮罩中，保留遮罩外区域。", en: "Limit the edit to the selected mask and keep the surroundings intact." },
  depth: { zh: "整张深度图用于约束前后层次与遮挡。", en: "Use the full depth map to constrain spatial layers and occlusion." },
  line: { zh: "整张线稿用于约束轮廓、开口和结构边线。", en: "Use the full line map to constrain outlines, openings, and structural edges." }
};

const knownCaseRules:Record<string,string>={};
function selectedCaseRules(input: PromptInput) {
  const { main, edit, matched } = caseStructure(input);
  return [...(matched ? [main] : []), ...(edit && !input.reframeOriginal ? [edit] : [])].flatMap(record =>
    record.negativePromptRules.filter(rule => knownCaseRules[rule]).map(rule => ({
      entryId: `case:${record.id}`, text: { zh: knownCaseRules[rule], en: rule }
    }))
  );
}

export function composeStructuredPrompt(input: PromptInput, model: PromptSections = {}, controlTranslations: {region:Bilingual; instruction:Bilingual}[] = [], translated?: {brief:Bilingual; notes:Bilingual}): Bilingual & { trace: PromptTrace } {
  const camera = input.camera && cameraInstruction(input.camera);
  const style = cinematicTreatment(input);
  const imaging = imagingTreatment(input);
  const base = taskStructure[input.scene];

  const references = eligibleReferences(input);
  const { main, edit } = caseStructure(input);
  const trace: PromptTrace = {
    version: 1,
    entries: [],
    exclusions: [],
    contextCaseIds: model.subject ? [main, ...(edit ? [edit] : [])].map(record => `case:${record.id}`) : []
  };
  for (const item of input.references.filter(reference => !eligibleReferences({...input,references:[reference]}).length)) {
    trace.exclusions?.push({
      label: item.sourceName ? { zh: item.sourceName + " · " + item.category.zh, en: item.sourceName + " · " + item.category.en } : item.category,
      reason: { zh: "参考属性超出用途，或与锁定镜头、指定光色冲突。", en: "The element is out of scope or conflicts with locked framing or explicit light and color." }
    });
  }
  for (const key of style.blocked) {
    if (!input.cinematic) continue;
    const imagingWins = style.imagingOverrides.includes(key);
    trace.exclusions?.push({
      entryId: `film:${input.cinematic.id}`, label: styleDimensionLabels[key],
      reason: imagingWins
        ? { zh: "同一维度由已选成像预设负责。", en: "The selected imaging preset controls this dimension." }
        : { zh: "已有明确要求，影视风格不覆盖该维度。", en: "An explicit direction takes priority over the cinematic preset." }
    });
  }
  if(style.cameraConflict)trace.exclusions?.push({entryId:"film:"+input.cinematic?.id,label:{zh:"构图",en:"Composition"},
    reason:{zh:"轴线取景建议与锁定镜头冲突。",en:"Axial framing conflicts with the locked camera."}});
  for (const preset of imaging) for (const key of preset.blocked) {
    trace.exclusions?.push({
      entryId: `imaging:${preset.item.id}`, label: styleDimensionLabels[key],
      reason: preset.reflectionBlocked ? {zh:"保留反射的要求优先。",en:"The instruction to retain reflections takes priority."} : { zh: "同类后期或明确要求优先。", en: "Explicit directions and overlapping post-production settings take priority." }
    });
  }
  const append = (section: SectionKey, text: Bilingual | undefined, origin: PromptOrigin,
    source: Pick<PromptContribution, "entryId" | "label"> = {}) => {
    if (!text?.zh.trim() || !text.en.trim()) return;
    if (["rule","model","case","preset"].includes(origin) && contradictsBrief(input.brief+" "+input.notes,text.zh+" "+text.en)) {
      trace.exclusions?.push({label:text,reason:{zh:"与用户明确要求冲突。",en:"Conflicts with the explicit brief."}});return;
    }
    if (input.reframeOriginal && origin !== "user" && /(?:保持|保留|锁定|维持)(?:原始?|原图)(?:的)?(?:构图|视角|像素|遮罩)|(?:preserve|keep|retain) (?:the )?original (?:composition|viewpoint|pixel)|masked.out areas/i.test(text.zh+" "+text.en)) return;
    trace.entries.push({
      section, origin, text: { zh: sentence(text.zh, "zh"), en: sentence(text.en, "en") }, ...source
    });
  };

  const sameText = (value: string): Bilingual => ({ zh: value, en: value });
  const rawBrief = input.brief === sampleBrief.zh || input.brief === sampleBrief.en ? sampleBrief : translated?.brief ?? sameText(input.brief);
  if (input.original && input.reframeOriginal && camera) {
    append("view", {
      zh: "以原图为图生图内容参考。用锁定的新机位取代原有构图与取景方向，保留建筑体量、开口、材质和场地关系。",
      en: "Use the original image as the image-to-image content reference. Replace the old viewpoint and composition with the locked camera while preserving massing, openings, materials, and site relationships."
    }, "rule");
    if (input.camera?.shot) append("view", {
      zh: "以白模取景确定目标视角与裁切，以原图保留建筑身份与可见设计特征；对遮挡部分仅作与可见信息一致的推断。",
      en: "Follow the white-box framing for the target viewpoint and crop. Preserve the identity and visible design features of the original architecture. Infer occluded areas conservatively from visible evidence."
    }, "rule");
  } else if (input.original) {
    append("view", {
      zh: "以原图为建筑几何基准，保留未指定修改的区域。",
      en: "Use the original as the architectural geometry baseline and preserve regions outside the requested changes."
    }, "rule");
  }
  if (input.camera && camera) {
    append("view", camera, "user", {
      entryId: `camera:${input.camera.shot?.view.mode ?? (input.camera.face ? "face-" + input.camera.face : lensMode(input.camera))}`,
      label: { zh: "已锁定镜头", en: "Locked camera" }
    });
  } else {
    append("view", model.view ?? base.view, model.view ? "model" : "rule");
  }
  append("subject", sceneLabels[input.scene], "user", { label: { zh: "生成任务", en: "Output task" } });
  const subject=model.subject && !contradictsBrief(input.brief+" "+input.notes,model.subject.zh+" "+model.subject.en)?model.subject:undefined;
  append("subject", subject ?? rawBrief, subject ? "model" : "user");
  append("subject", translated?.notes ?? sameText(input.notes), "user", { label: { zh: "附加约束", en: "Additional constraints" } });
  const normalSections = ["architecture", "materials", "lighting", "entourage", "style"] as const;
  for (const key of normalSections) append(key, model[key] ?? base[key], model[key] ? "model" : "rule");
  for (const reference of references) append(reference.section ?? sectionForReference(reference.category), reference.instruction, "reference", {
    entryId:reference.sourceId ? "reference:"+reference.sourceId+":"+reference.purpose : undefined,
    label: reference.sourceName ? sameText(reference.sourceName) : reference.category
  });
  for (const idea of input.inspiration) append("style", idea, "preset", {
    entryId: idea.presetId ? `studio:${idea.presetId}` : undefined,
    label: { zh: "灵感库已选建议", en: "Selected inspiration direction" }
  });
  for (const trait of style.active) append(trait.key === "lighting" || trait.key === "atmosphere" ? "lighting" : "style",
    trait.instruction, "preset", { entryId: `film:${input.cinematic?.id}` });
  for (const { item, active } of imaging) {
    if (!active.length) continue;
    const entryId = `imaging:${item.id}`;
    append("style", { zh: `成像参考 ${item.name}`, en: `Imaging reference: ${item.name}` }, "preset", { entryId });
    for (const trait of active) append("style", trait.instruction, "preset", { entryId });
  }
  if (input.camera?.projection === "fisheye") {
    append("negative", {
      zh: "保留有意的鱼眼弯曲，避免额外变形、异常体量、重复构件及过度反射。",
      en: "Preserve the intentional fisheye curvature. Avoid additional warping, distorted massing, duplicated elements, and excessive reflections."
    }, "rule");
  } else {
    append("negative", base.negative, "rule");
    append("negative", model.negative, "model");
  }
  for (const item of selectedCaseRules(input)) append("negative", item.text, "case", { entryId: item.entryId });
  if (!input.reframeOriginal && input.controls.some(c=>/ @ \d+% x \d+%$/.test(c.region))) append("edits",{
    zh:"百分比标记从通道图左上角定位单个连通色块。该局部要求优先于同色类别的通用要求。",
    en:"Percentage markers locate a connected patch from the map’s top-left corner. Its local direction takes precedence over the shared color-class direction."
  },"rule");
  for (const [index,item] of input.controls.entries()) {
    const preserve=item.region.startsWith("保留 / Preserve · ");
    if(input.reframeOriginal || !item.kind) append("edits", {
      zh:"按命名构件解释通道要求；在目标视角中定位对应构件。",en:"Apply channel directions to the named features as seen from the target viewpoint."
    },"rule");
    else if(!preserve)append("edits",regionGuidance[item.kind],"rule");
    const translation=controlTranslations[index];
    const name=item.region.replace(/^保留 \/ Preserve · /,"");
    function direction(locale:Locale){
      const label=translation?.region[locale] || name;
      const location=[item.source,label,item.color].filter(Boolean).join(" / ");
      const prefix=preserve?(locale==="zh"?"保留 · ":"Preserve · "):"";
      return prefix+(location?location+(locale==="zh"?"：":": "):"")+(translation?.instruction[locale] || item.instruction);
    }
    append("edits",{zh:direction("zh"),en:direction("en")},"user");
  }

  function compose(locale: Locale) {
    const imagingEntry=(line:PromptContribution)=>line.entryId?.startsWith("imaging:");
    const categories: [Bilingual,(line:PromptContribution)=>boolean][]=[
      [{zh:"建筑主体与生成意图",en:"Subject and visualization intent"},line=>line.section==="subject"],
      [{zh:"建筑特征与保留项",en:"Architectural features and preservation"},line=>line.section==="architecture"],
      [{zh:"摄影机与构图",en:"Camera and composition"},line=>line.section==="view"],
      [{zh:"材料与局部控制",en:"Materials and regional controls"},line=>line.section==="materials"||line.section==="edits"],
      [{zh:"光线与环境",en:"Light and environment"},line=>line.section==="lighting" || (line.section==="entourage" && line.origin==="reference" && line.entryId?.endsWith(":environment")===true)],
      [{zh:"色彩与影视风格",en:"Color and cinematic character"},line=>line.section==="style" && !imagingEntry(line) && line.origin!=="rule" && line.origin!=="model"],
      [{zh:"胶片、滤镜与成像",en:"Film, filters and imaging"},line=>line.section==="style" && !!imagingEntry(line)],
      [{zh:"人物尺度与配景",en:"Human scale and context"},line=>line.section==="entourage" && !(line.origin==="reference" && line.entryId?.endsWith(":environment"))],
      [{zh:"质量要求",en:"Quality requirements"},line=>line.section==="style" && (line.origin==="rule"||line.origin==="model")],
      [sectionTitles.negative,line=>line.section==="negative"]
    ];
    return categories.flatMap(([title,applies])=>{
      const content=combine(locale,trace.entries.filter(applies).map(line=>line.text[locale]));
      if(!content)return [];
      return [(locale==="zh"?"【"+title.zh+"】":"["+title.en+"]")+"\n"+content];
    }).join("\n\n");
  }

  return { zh: compose("zh"), en: compose("en"), trace };
}

export function buildLocalPrompt(input: PromptInput): PromptResult {
  const manualText = [input.brief, input.notes, ...input.references.filter(r=>r.instruction.en===r.instruction.zh).map(r=>r.instruction.zh), ...input.controls.flatMap(control => [control.region, control.instruction])]
    .filter(text => text !== sampleBrief.zh && text !== sampleBrief.en);
  const translationPending: Locale[] = [];
  if (manualText.some(text => /\p{Script=Han}/u.test(text))) translationPending.push("en");
  if (manualText.some(text => /[A-Za-z]{3,}/.test(text) && !/\p{Script=Han}/u.test(text))) translationPending.push("zh");
  return { ...composeStructuredPrompt(input), source: "local", translationPending };
}
