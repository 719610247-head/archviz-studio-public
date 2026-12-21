import type { Bilingual, PromptInput } from "@/types/workbench";

export const styleDimensions = ["lighting","palette","atmosphere","finish"] as const;
export type StyleDimension = typeof styleDimensions[number];
type Pair=[string,string];
type Row=[id:string,title:Pair,mood:Pair,light:Pair,color:Pair,finish:Pair,tags:string[],axis?:true];
export interface CinematicStyle {
  id:string; title:Bilingual; reference:string; swatches:string[]; terms:string[];
  traits:Record<StyleDimension,Bilingual>;
  scenes:PromptInput["scene"][];
  composition:Bilingual;
  axis?:boolean;
  source?:string;
}
const b=([zh,en]:Pair):Bilingual=>({zh,en});
// Original editorial abstractions for buildings. The examples are research leads, not camera recipes.
const catalog:Row[]=[
 ["architecture-documentary",["建筑摄影纪实","Architectural documentary"],["准确呈现建筑的使用状态","Show the building as used"],["使用现场已有光向","Use the existing direction of light"],["优先保留材料本色","Prioritize faithful surface colors"],["边线清晰，细节可读","Crisp lines and readable detail"],["纪实","documentary","建筑记录"]],
 ["naturalism",["自然主义纪实","Observational naturalism"],["表现非摆拍的空间感受","Keep the space unstaged"],["使用可信原有光源与缓和过渡","Use credible existing light sources and gentle transitions"],["自然的低强度色彩","Naturally restrained colors"],["保留材料肌理和暗部细节","Keep texture and shadow detail"],["自然主义","naturalism","naturalistic","阴天","overcast"]],
 ["social-realism",["社会现实主义","Social realism"],["以建筑使用线索解释场所","Let signs of use explain the place"],["保留已存在光源的方向","Preserve existing source direction"],["中性而有层次的城市材料色","Neutral, layered urban surface colors"],["保留磨损与细部证据","Leave visible wear and evidence intact"],["社会","social realism","社区"]],
 ["everyday",["日常人文影像","Everyday observational imagery"],["保留普通空间和日常节奏","Observe the everyday spatial rhythm"],["采用柔和的现有散射光","Use soft available light"],["保留细微冷暖和低饱和关系","Retain subtle warm-cool balance and restrained saturation"],["轻微成像纹理","Use light image texture"],["日常","everyday","人文"]],
 ["axial-formalism",["轴线形式主义","Axial formalism"],["构件节奏服务空间秩序","Let repetition establish spatial order"],["按既有轴向组织均匀明暗","Organize values along the existing axes"],["少量受控的色带","Use a restrained palette of connected tones"],["清楚表达重复构件边界","Keep repeated edges readable"],["轴线","对称","axial","symmetry"],true],
 ["spatial-narrative",["空间层级叙事","Layered spatial narrative"],["用已有遮挡和近远关系表达顺序","Use existing overlaps to establish spatial order"],["轻分离近处和背景光区","Gently separate foreground and background light zones"],["让材料色区分层次","Separate layers with existing material colors"],["多层空间保持可读","Keep multiple spatial layers readable"],["层级","层次","layered","narrative"]],
 ["minimalism",["极简空间主义","Spatial minimalism"],["让留白和几何边界主导","Let negative space and existing edges lead"],["柔和而方向清楚的照明","Soft lighting with a readable direction"],["小范围中性色","A narrow neutral palette"],["无多余纹理增强","Avoid unnecessary texture amplification"],["极简","minimal"]],
 ["monumental",["纪念性与崇高感","Monumentality and the sublime"],["用已有尺度对照加强体量感","Use existing scale cues to convey mass"],["用可辨的大面明暗塑形","Shape existing volumes with broad readable values"],["保留材料本色及克制反差","Keep true material colors with controlled contrast"],["清晰立面轮廓及细部","Readable silhouettes and facade edges"],["纪念","monumental","sublime"]],
 ["poetic-realism",["诗意现实主义","Poetic realism"],["在真实物理关系中保留安静氛围","Keep a quiet atmosphere grounded in the actual scene"],["扩散自然高光","Use gentle transitions in existing highlights"],["温和的低饱和色彩关系","Soft, subdued colors"],["轻微高光过渡和细颗粒","Gentle highlight roll-off and fine grain"],["诗意","poetic"]],
 ["urban-nostalgia",["都市怀旧","Urban nostalgia"],["借现有材质和使用痕迹表达时间","Let the existing surfaces and traces of use suggest time"],["保留可见灯源范围","Keep the apparent extent of visible light sources"],["低饱和暖灰与可辨的暗色区","Use muted warm grays and readable dark areas"],["颗粒细微，边界不软化","Use fine grain and keep edges readable"],["怀旧","nostalgia"]],
 ["liminal",["阈限空间","Liminal spaces"],["让门槛、廊道和视线过渡可读","Make existing thresholds and corridors legible"],["强调已有亮暗区的变化","Emphasize transitions between existing light zones"],["保持冷静的中性颜色","Use a neutral, quiet palette"],["控制反差，不抹掉边线","Moderate contrast and retain edges"],["阈限","liminal"]],
 ["noir",["黑色电影","Film noir"],["以明暗组织既有空间","Organize the scene through light and dark"],["使用有方向的高反差光，保留阴影信息","Use directional high-contrast light while retaining shadow information"],["收敛色彩，凸显层次","Restrict color and emphasize tonal layers"],["保留局部高光与暗部质感","Preserve local highlights and shadow texture"],["黑色电影","noir"]],
 ["chiaroscuro",["戏剧性明暗","Dramatic chiaroscuro"],["既有体块间体现主次","Establish hierarchy among existing volumes"],["塑形侧光和受控暗部","Use shaping side light and controlled shadows"],["减少非必要色彩对抗","Reduce unnecessary palette contrast"],["保持受光面的细部","Keep detail on lit surfaces"],["明暗","chiaroscuro","侧光"]],
 ["atmospheric-scifi",["氛围科幻","Atmospheric science fiction"],["借空气透视表现现有建筑尺度","Use atmospheric perspective for the existing scale"],["保留原光源方向与边界","Preserve the direction and limits of actual light sources"],["收敛冷暖色区","Keep localized cool-warm relationships"],["从清晰前景渐变至远景","Allow gradual falloff from clear foreground to distance"],["科幻","science fiction","scifi","sci-fi"]],
 ["urban-neon",["都市霓虹","Urban neon treatment"],["视觉重心来自场景已存在的发光面","Let only existing luminous surfaces carry emphasis"],["控制既有亮部，避免引入额外灯具","Control existing highlights without inserting fixtures"],["只在既有人工光周边保留局部色彩","Keep color localized around existing practical lights"],["抑制过曝和过宽光晕","Avoid clipped highlights and sprawling glow"],["霓虹","neon"]],
 ["retro-film",["复古电影影像","Retro film character"],["保留建筑现状，通过成像表现年代感","Keep the existing structure and express period character through imaging"],["调和现存高光与暗部","Balance existing highlights and shadows"],["使用收敛的旧照片色彩","Use a subdued period-inspired palette"],["细微颗粒及柔和高光","Fine grain and gentle highlight response"],["复古","retro","film"]],
 ["editorial",["当代建筑杂志摄影","Contemporary architecture editorial"],["呈现设计逻辑和材料节点","Make design and junctions legible"],["兼顾水平和竖向光照","Balance illumination across horizontal and vertical planes"],["维持干净而分明的材质颜色","Keep clean, distinct material colors"],["清晰边界与适度微反差","Use clear edges and moderate microcontrast"],["杂志","editorial","architecture photography"]]
];
export const cinematicStyles:CinematicStyle[]=catalog.map(([id,title,mood,light,color,finish,tags,axis])=>({
 id,title:b(title),reference:"Editorial visual study",swatches:["#747d7d","#9b9486","#d8d8d0"],
 terms:[...tags,...title],traits:{lighting:b(light),palette:b(color),atmosphere:b(mood),finish:b(finish)},
 composition:axis?b(["保留既有视角，强调重复和轴线节奏","Keep the existing viewpoint and emphasize repetition and axial rhythm"]):
  b(["在既有取景内组织明暗与空间层次","Organize light and layers within the existing frame"]),
 scenes:id==="liminal"?["interior"]:["interior","exterior"],axis
}));
const oldStyles:Record<string,string>={brutalist:"monumental","neon-dystopia":"urban-neon","slow-longing":"urban-nostalgia","storybook-symmetry":"axial-formalism","metaphysical-decay":"poetic-realism","desert-myth":"monumental","domestic-memory":"everyday","warm-near-future":"minimalism"};
export function resolveCinematicStyle(id:string|undefined){
  return cinematicStyles.find(entry=>entry.id===(id && oldStyles[id] || id));
}
export const styleDimensionLabels:Record<StyleDimension,Bilingual>={
 lighting:b(["灯光","Lighting"]),palette:b(["色彩","Color"]),atmosphere:b(["氛围","Atmosphere"]),finish:b(["成像质感","Image finish"])
};
