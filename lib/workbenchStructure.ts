import type { Bilingual, PromptInput } from "@/types/workbench";

export const sectionTitles = {
  view: { zh: "视角与几何控制", en: "View and Geometry Control" },
  subject: { zh: "项目意图与主体", en: "Project Intent and Subject" },
  architecture: { zh: "建筑特征", en: "Architectural Features" },
  materials: { zh: "材料系统", en: "Material System" },
  lighting: { zh: "光线与氛围", en: "Lighting and Atmosphere" },
  entourage: { zh: "环境与配景", en: "Environment and Entourage" },
  style: { zh: "质量与表现风格", en: "Quality and Rendering Style" },
  negative: { zh: "负面提示词", en: "Negative Prompt" },
  edits: { zh: "局部编辑指令", en: "Local Edit Instructions" }
} as const satisfies Record<string, Bilingual>;

export type SectionKey = keyof typeof sectionTitles;
export type PromptSections = Partial<Record<SectionKey, Bilingual>>;

export function caseStructure(input:PromptInput){
 return {main:{id:"public-"+input.scene,negativePromptRules:[] as string[]},edit:undefined as {id:string;negativePromptRules:string[]}|undefined,matched:false};
}
export const taskStructure: Record<PromptInput["scene"], Required<Omit<PromptSections, "subject" | "edits">>> = {
  exterior: {
    view: { zh: "按指定机位取景，控制透视，保证立面节奏与入口关系可读。", en: "Frame the specified viewpoint with controlled perspective and legible facade rhythm and entry." },
    architecture: { zh: "交代主体体量、立面开口和场地交界，保留已有设计关系。", en: "Clarify the main massing, facade openings, and site edge while retaining the established design." },
    materials: { zh: "按项目资料区分立面、铺地、屋顶和景观材质，统一真实尺度。", en: "Distinguish facade, paving, roof, and landscape materials from the project references at a credible scale." },
    lighting: { zh: "统一光线方向、阴影和材质反射。", en: "Keep light direction, shadows, and material reflections consistent." },
    entourage: { zh: "用前、中、远景交代建筑与场地，配景保持比例且服从主体。", en: "Use foreground, middle ground, and background to explain the site. Keep entourage to scale and subordinate." },
    style: { zh: "采用建筑效果图表现，保证立面边线清晰、反射和材质细节可信。", en: "Use an architectural rendering with clean facade edges, credible reflections, and readable material detail." },
    negative: { zh: "排除扭曲透视、异常体量、重复构件、杂乱配景和过曝反射。", en: "Avoid warped perspective, distorted massing, cloned elements, cluttered entourage, and blown-out reflections." }
  },
  interior: {
    view: { zh: "让室内进深、视线和主要流线可读，控制垂直线。", en: "Keep interior depth, sight lines, and circulation legible with controlled verticals." },
    architecture: { zh: "保留空间边界、开口与天花关系，分清前后空间。", en: "Retain the enclosure, openings, and ceiling relationships and make spatial depth clear." },
    materials: { zh: "区分地面、墙面、顶棚与家具触感，接缝与反射服从真实尺度。", en: "Differentiate the floor, walls, ceiling, and furnishings with credible joints and reflectance." },
    lighting: { zh: "统一窗光、人工照明与暗部反射，保留明暗层次。", en: "Unify window light, artificial lighting, and shadow reflections while retaining tonal depth." },
    entourage: { zh: "仅保留有助于说明使用方式和空间尺度的家具及配景，流线保持通畅。", en: "Use only furnishings and entourage that clarify function and scale, and keep circulation clear." },
    style: { zh: "以真实建筑摄影质感表现室内，细节清晰，控制高光。", en: "Use a photographic interior rendering with clear detail and controlled highlights." },
    negative: { zh: "排除扭曲构件、阻塞流线、失真尺度、眩光和过度镜面反射。", en: "Avoid warped elements, blocked circulation, incorrect scale, harsh glare, and excessive mirror reflections." }
  },
  aerial: {
    view: { zh: "按指定鸟瞰机位交代屋顶、场地边界和周边城市关系。", en: "Use the specified elevated viewpoint to show roofs, site boundaries, and surrounding urban relationships." },
    architecture: { zh: "突出体量与屋顶层级，让入口、广场与主要流线清晰。", en: "Show the hierarchy of massing and roofs with legible entrances, plazas, and main routes." },
    materials: { zh: "按已有设计区分屋面、立面、铺装与植被，保持大尺度的统一性。", en: "Distinguish existing roof, facade, paving, and planting materials with consistent large-scale detail." },
    lighting: { zh: "用一致的光向和平衡明暗表达整体体量关系。", en: "Use consistent light direction and balanced values to reveal the overall massing." },
    entourage: { zh: "区分项目范围与周边街区，人物和车流只用于建立尺度与流线。", en: "Separate the project from adjacent blocks, using people and vehicles only to establish scale and circulation." },
    style: { zh: "采用清晰的建筑鸟瞰表达，主次有序，屋顶及开放空间可辨。", en: "Render a clear architectural aerial with distinct hierarchy and legible roofs and open space." },
    negative: { zh: "排除玩具比例、变形屋顶、比例漂移和背景杂乱。", en: "Avoid toy-like scale, warped roofs, inconsistent proportions, and cluttered surroundings." }
  },
  diagram: {
    view: { zh: "采用清晰的正交或轴测关系。多幅图保持视向、比例与边界一致。", en: "Use a clear orthographic or axonometric relationship with consistent viewpoint, scale, and boundaries across panels." },
    architecture: { zh: "拆解一个明确的建筑关系或推演过程，保留体量、边界、开口与流线的逻辑。", en: "Explain a defined architectural relationship or design sequence, preserving coherent massing, boundaries, openings, and circulation." },
    materials: { zh: "仅用中性底色、少量强调色或纹理编码区分需要说明的系统。", en: "Use neutral fills and a restrained accent or hatch to distinguish only the systems under study." },
    lighting: { zh: "使用低反差、统一的照明或浅阴影辅助层级。", en: "Use even lighting or light shadows to clarify hierarchy." },
    entourage: { zh: "只保留必要的用地边界、街道、空间节点与尺度参照。", en: "Retain only necessary site boundaries, streets, spatial nodes, and scale references." },
    style: { zh: "采用建筑分析图表达。线重分层，标签简短，箭头与图例语义一致，版面留白充足。", en: "Use a clean architectural diagram with lineweight hierarchy, short labels, consistent arrow and legend semantics, and ample whitespace." },
    negative: { zh: "排除无意义箭头、混乱图例、错位标签、重复体块和写实特效。", en: "Avoid meaningless arrows, conflicting legends, misplaced labels, duplicated masses, and photorealistic effects." }
  }
};

export { referenceSectionFor as sectionForReference } from "@/data/referenceSections";
