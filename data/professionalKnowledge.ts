import { cinematicStyles } from "@/data/cinematicStyles";
import type { Bilingual, PromptInput } from "@/types/workbench";

export const sources = {
  lens:"https://global.canon/en/technology/canon-tech/tech/iclenses/",
  shift:"https://www.nikonusa.com/learn-and-explore/c/tips-and-techniques/the-pc-lens-advantage-what-you-see-is-what-you-ll-get",
  cameraFilm:"https://www.kodak.com/en/motion/products/camera-films/",
  still:"https://www.kodak.com/en/still-film/products/",
  print:"https://www.kodak.com/en/motion/product/post/print-films/vision-color-2383-3383/",
  ilford:"https://www.ilfordphoto.com/black-white-film",
  fuji:"https://www.fujifilm-x.com/en-us/products/film-simulation/",
  tiffen:"https://tiffen.com/pages/diffusion-guide",
  schneider:"https://schneiderkreuznach.com/en/cine-optics/filters/cine-filters/diffusion-and-mist",
  filter:"https://www.nikonusa.com/learn-and-explore/c/tips-and-techniques/guide-to-lens-filters-to-improve-photography",
  grade:"https://www.arri.com/en/learn/image-science/arri-look-files/look-library-faq"
} as const;
export const professionalCategories = {
  photography:{zh:"建筑摄影",en:"Architectural photography"}, film:{zh:"拍摄胶片",en:"Capture film"},
  imaging:{zh:"滤镜与调色",en:"Filters and grading"}, cinema:{zh:"影视美学",en:"Cinematic aesthetics"},
  architecture:{zh:"建筑视觉表达",en:"Architectural expression"}
} satisfies Record<string,Bilingual>;
type Category=keyof typeof professionalCategories;
export type Slot = "base"|"filter"|"grade";
export interface ProfessionalEntry {
  id:string;
  category:Category;
  subcategory:string;
  name:Bilingual;
  aliases:string[];
  technicalDescription:Bilingual;
  visualSemantics:Bilingual;
  positivePrompt:Bilingual;
  negativePrompt:Bilingual;
  applicableScenes:PromptInput["scene"][];
  affectedDimensions:string[];
  prohibitedDimensions:string[];
  compatibility:string[];
  conflicts:string[];
  defaultIntensity:number;
  evidence:{url:string;accessed:string}[];
  evidenceType:"professional-source"|"editorial-synthesis";
  verificationStatus:"technical-source"|"needs-verification";
  renderVerification:"pending";
  visibility:"public";
  licenseStatus:"original-summary-no-assets";
  slot?:Slot;
}
export const bilingual=(zh:string,en:string):Bilingual=>({zh,en});
type Row = [id:string,zh:string,en:string,techZh:string,techEn:string,promptZh:string,promptEn:string];
function entries(category:Category,subcategory:string,rows:Row[],source?:keyof typeof sources,slot?:Slot,checked=!!source){
 return rows.map(([id,zh,en,techZh,techEn,promptZh,promptEn]):ProfessionalEntry=>{
  const visualSemantics=bilingual(promptZh,promptEn);
  return {
   id,category,subcategory,name:bilingual(zh,en),aliases:[id,zh,en],
   technicalDescription:bilingual(techZh,techEn),visualSemantics,positivePrompt:visualSemantics,
   negativePrompt:bilingual("保留已确认的体量、开口、镜头及表面边界","Preserve the confirmed massing, openings, camera and surface boundaries"),
   applicableScenes:category==="cinema"||slot?["exterior","interior","aerial"]:["exterior","interior","aerial","diagram"],
   affectedDimensions:slot==="base"?["palette","finish"]:slot==="grade"?["palette"]:slot==="filter"?["finish"]:[],
   prohibitedDimensions:["massing","openings","locked-camera","confirmed-region"],compatibility:slot?["locked-camera"]:[],
   conflicts:slot==="base"?["other-base"]:id==="cpl"?["preserve-reflections"]:slot==="filter"?["other-filter-in-same-slot"]:[],
   defaultIntensity:35,evidence:source?[{url:sources[source],accessed:"2026-12-19"}]:[],
   evidenceType:checked?"professional-source":"editorial-synthesis",
   verificationStatus:checked?"technical-source":"needs-verification",renderVerification:"pending",
   visibility:"public",licenseStatus:"original-summary-no-assets",slot
  };
 });
}
export function lensUse(focal:number):Bilingual{
 if(focal<=20)return bilingual("超广取景，适用于狭小室内或大型空间","Ultra-wide framing for tight interiors or large spaces");
 if(focal<=28)return bilingual("建筑广角，兼顾主体与周边空间","Wide architectural framing for the subject and its surroundings");
 if(focal<=35)return bilingual("建筑环境取景，兼顾人文尺度","Environmental framing that retains a human sense of scale");
 if(focal<=50)return bilingual("较克制的取景范围","A restrained field of view");
 if(focal<=100)return bilingual("收窄取景，突出局部立面和节点","A narrower field for facade details and junctions");
 return bilingual("远距离观察时选取建筑群与空间层叠","Selective distant framing for building groups and layered spaces");
}
const lenses=entries("photography","focal-length",[14,18,20,24,28,35,50,85,100,135,200].map(f=>{
 const use=lensUse(f);
 return ["lens-"+f,f+" mm 全画幅等效",f+" mm full-frame equivalent",
  "固定机位时焦距改变取景范围。改变机位才改变物体间相对透视。",
  "At a fixed position, focal length changes framing. Moving the camera changes relative perspective.",
  use.zh,use.en];
}),"lens");
const cameraTerms=entries("photography","camera-and-composition",[
 ["shift","移轴","Shift","平移镜头成像范围可在保持机身水平时重新取景；倾斜镜头改变焦平面方向。","Shift reframes with a level camera; tilt changes the plane of focus.","保持竖线并按需改变画面中心","Reframe while keeping architectural verticals straight"],
 ["orthographic","正交与轴测","Orthographic and axonometric","平行投影中的同方向平行线保持平行，无近大远小。","Parallel projection preserves parallel lines without perspective size falloff.","用等尺度平行线表达构件","Show relationships with parallel projection"],
 ["eye","人视","Eye-level","以行走者的视平线观察。","Frames from an observer’s eye level.","清晰表达入口与人文尺度","Show entrances and a human sense of scale"],
 ["low","低机位","Low viewpoint","取景点较低，仰俯角仍独立决定竖线。","A low camera position remains independent of pitch.","强调基座与竖向体块","Emphasize the plinth and vertical masses"],
 ["raised","抬升机位","Raised viewpoint","抬升观察位置以减少近处遮挡。","Raise the observation point to reduce foreground occlusion.","呈现场地层次","Reveal layers of the site"],
 ["aerial","鸟瞰与垂直俯视","Aerial and nadir","高位斜视与接近垂直向下的画面分别表现体积与平面秩序。","Elevated oblique views emphasize volume; nadir views emphasize plan order.","突出场地组织和屋面关系","Emphasize site organization and roof relationships"],
 ["scale","环境全景至节点特写","Establishing view to junction detail","由环境、整栋、中景、局部至节点逐级缩小表达范围。","Progress from context and building-wide views to mid shots, details and junctions.","使取景范围与建筑表达任务一致","Match the field to the architectural question"],
 ["focus","浅、中、深景深","Shallow, moderate and deep focus","可接受清晰范围由光圈、距离、画幅和清晰度判据共同决定。","Acceptable focus depends on aperture, distances, format and the sharpness criterion.","项目信息需要时保持多层空间清晰","Keep layers legible when the project requires it"],
 ["exposure","凝固、运动模糊与长曝光","Frozen motion, blur and long exposure","曝光时间会改变运动物体在像面上的轨迹。","Exposure duration controls how moving subjects trace across the image.","建筑保持清楚，按需表现运动轨迹","Keep architecture sharp and describe motion only when intended"],
 ["lens-type","球面、变形宽银幕与低畸变","Spherical, anamorphic and low-distortion lenses","变形镜头横向压缩成像再还原，低畸变是另一项独立指标。","Anamorphic lenses squeeze and then desqueeze the image; distortion correction is a separate property.","按明确意图选择表达，保留构件直线","Preserve straight details unless a lens treatment was explicitly requested"],
 ["aspect","输出画幅","Aspect ratios","1:1、4:3、3:2、16:9、9:16、4:5 与 2.39:1 组织不同留白。","Square, classic, landscape, portrait and scope crops allocate different negative space.","在已锁定画幅内维持主体比例","Maintain subject proportions in the locked frame"]
],"shift",undefined,false);
const apertures=entries("photography","aperture",[1.4,2.8,4,5.6,8,11,16].map(n=>[
 "aperture-"+n,"光圈 f/"+n,"Aperture f/"+n,
 "f 数是焦距与入瞳直径之比；相同构图下的景深仍取决于各项拍摄条件。",
 "The f-number is the ratio of focal length to entrance pupil diameter; focus behavior depends on conditions.",
 n<=2.8?"适度分离细部与背景":n>=8?"尽量保持建筑层次清晰":"保持主体与相邻构件可读",
 n<=2.8?"Gently separate the detail from its background":n>=8?"Keep architectural layers legible":"Keep the subject and adjacent elements readable"
]),"lens");
const capture=entries("film","motion-negative-and-reversal",[
 ["vision3-50d","Kodak VISION3 50D","Kodak VISION3 50D 5203/7203","EI 50 日光彩色负片，低感、细颗粒。","EI 50 daylight color negative with fine grain.","清晰的亮部材料与很细的颗粒","Clean bright materials and restrained fine grain"],
 ["vision3-250d","Kodak VISION3 250D","Kodak VISION3 250D 5207/7207","EI 250 日光彩色负片。","EI 250 daylight-balanced color negative.","自然材料色，细颗粒与柔和高光","Natural material colors, fine grain and gentle highlights"],
 ["vision3-200t","Kodak VISION3 200T","Kodak VISION3 200T 5213/7213","EI 200 钨丝灯平衡彩负。","EI 200 tungsten-balanced color negative.","保留室内实用灯和暗部的分离","Keep practical lighting and shadow detail distinct"],
 ["vision3-500t","Kodak VISION3 500T","Kodak VISION3 500T 5219/7219","EI 500 钨丝灯平衡彩负，面向较低照度。","EI 500 tungsten-balanced color negative suited to lower illumination.","压住高光，同时保留暗部细节","Control highlights while preserving shadow detail"],
 ["ektachrome-100d","EKTACHROME 100D","Kodak EKTACHROME 100D 5294/7294","EI 100 日光型彩色反转片。","EI 100 daylight-balanced color reversal film.","清晰的色彩分离，注意高光边界","Defined color separation with controlled highlights"],
 ["double-x","EASTMAN DOUBLE-X","EASTMAN DOUBLE-X 5222","全色黑白电影负片；日光 EI 250，钨丝灯 EI 200。","Panchromatic motion negative rated EI 250 in daylight and EI 200 under tungsten.","用单色明度分离石材与阴影","Separate stone and shadows through monochrome luminance"],
 ["tri-x-7266","TRI-X 7266 黑白反转","Kodak TRI-X 7266","黑白反转片；感光取决于光源和工艺，查具体技术表。","Black-and-white reversal stock; use its data sheet for the illuminant-specific exposure index.","明确灰阶并保留适度颗粒","Defined gray tones with moderate visible grain"]
],"cameraFilm","base");
const stillRows:Row[]=[
 ["portra-160","Kodak Portra 160","Kodak Portra 160","ISO 160 彩负，参考历史技术资料；供货状态待核实。","ISO 160 color negative; current availability unverified.","低感细颗粒、柔和中间调","Fine grain and gentle midtones"],
 ["portra-400","Kodak Portra 400","Kodak Portra 400","ISO 400 彩负；供货状态待核实。","ISO 400 color negative; current availability unverified.","自然中间色，保留材质色区分","Neutral midtones with visible material color separation"],
 ["portra-800","Kodak Portra 800","Kodak Portra 800","ISO 800 彩负；供货状态待核实。","ISO 800 color negative; current availability unverified.","低照度室内保留阴影质感","Readable shadow texture in dim interiors"],
 ["ektar-100","Kodak Ektar 100","Kodak Ektar 100","ISO 100 彩负，细颗粒。","ISO 100 fine-grained color negative.","清晰色彩边界，控制饱和度","Clear color boundaries and controlled saturation"],
 ["gold-200","Kodak Gold 200","Kodak Gold 200","ISO 200 彩负。","ISO 200 color negative.","适度暖灰，保留日光层次","Restrained warm tones and separated daylight values"],
 ["ultramax-400","Kodak Ultramax 400","Kodak Ultramax 400","ISO 400 彩负。","ISO 400 color negative.","明快而不过饱和的日常建筑色彩","Bright yet restrained everyday colors"],
 ["e100","Kodak EKTACHROME E100","Kodak EKTACHROME E100","ISO 100 日光彩色反转片。","ISO 100 daylight color reversal film.","准确表达色区，保留亮部细节","Defined color areas and readable highlights"],
 ["tri-x-400","Kodak TRI-X 400","Kodak TRI-X 400","ISO 400 黑白负片。","ISO 400 black-and-white negative.","黑白调阶与适度颗粒","Monochrome tonal separation and moderate grain"],
 ["tmax-100","Kodak T-MAX 100","Kodak T-MAX 100","ISO 100 黑白负片。","ISO 100 black-and-white negative.","精细灰阶与清晰构件边界","Fine gray tones and clear architectural edges"],
 ["tmax-400","Kodak T-MAX 400","Kodak T-MAX 400","ISO 400 黑白负片。","ISO 400 black-and-white negative.","清楚的黑白轮廓和阴影层次","Clear monochrome edges and separated shadows"],
 ...[160,400,800].map((n):Row=>["ektacolor-"+n,"Kodak EKTACOLOR PRO "+n,"Kodak EKTACOLOR PRO "+n,
   "官方目录列出 PRO "+n+"。与同感光度 Portra 的配方是否相同尚未核实。",
   "Kodak lists PRO "+n+". Formula equivalence with same-speed Portra remains unverified.",
   "平衡材料本色并保留亮部细节","Keep material colors balanced and preserve highlights"])
];
const still=entries("film","still-film",stillRows,"still","base",false);
const ilford=entries("film","black-white",[
 ["hp5","Ilford HP5 Plus","Ilford HP5 Plus","ISO 400 黑白负片。","ISO 400 black-and-white negative.","可辨阴影与经典颗粒","Readable shadows with visible classic grain"],
 ["fp4","Ilford FP4 Plus","Ilford FP4 Plus","ISO 125 黑白负片。","ISO 125 black-and-white negative.","细致灰阶与建筑边界","Fine gray tones and preserved architectural edges"],
 ["delta-100","Ilford Delta 100","Ilford Delta 100","ISO 100 黑白负片。","ISO 100 black-and-white negative.","平滑灰阶与精细纹理","Smooth gray separation and fine texture"],
 ["delta-400","Ilford Delta 400","Ilford Delta 400","ISO 400 黑白负片。","ISO 400 black-and-white negative.","保留暗部材料和清晰边缘","Readable shadow materials and crisp edges"]
],"ilford","base");
const simulation=entries("imaging","digital-simulation",[
 ["provia","PROVIA 标准","Fujifilm PROVIA","标准数字胶片模拟。","Standard digital film simulation.","平衡色彩及中等反差","Balanced colors and moderate contrast"],
 ["velvia","Velvia 鲜艳","Fujifilm Velvia","高饱和倾向数字模拟。","Digital look with a vivid palette.","受控鲜明色彩，保留建筑中性色","Vivid accents with neutral building surfaces"],
 ["astia","ASTIA 柔和","Fujifilm ASTIA","数字柔和色彩模拟。","A soft digital color simulation.","柔和颜色过渡与可辨材质","Soft color transitions with readable surfaces"],
 ["classic-chrome","Classic Chrome","Fujifilm Classic Chrome","数字纪实取向模拟。","Documentary-oriented digital simulation.","压低饱和度并保留灰度对照","Muted color with clear tonal separation"],
 ["classic-neg","Classic Neg.","Fujifilm Classic Neg.","数字彩负印象模拟。","Digital interpretation of color-negative character.","克制色彩及清晰明暗关系","Restrained color and a distinct tonal response"],
 ["nostalgic-neg","Nostalgic Neg.","Fujifilm Nostalgic Neg.","数字怀旧色彩模拟。","Nostalgic digital color simulation.","轻暖高光与低饱和中间调","Gently warm highlights and subdued midtones"],
 ["eterna","ETERNA","Fujifilm ETERNA","低反差电影取向数字模拟。","Low-contrast cinema-oriented digital simulation.","柔和反差与收敛色彩","Soft contrast and subdued colors"],
 ["eterna-bb","ETERNA Bleach Bypass","Fujifilm ETERNA Bleach Bypass","数字漂白旁路风格模拟。","Digital bleach-bypass-style simulation.","低饱和加强明暗，保持阴影细节","Restrained saturation and defined contrast with readable shadows"],
 ["reala","REALA ACE","Fujifilm REALA ACE","平衡色彩的数字模拟。","Digital simulation with balanced color reproduction.","保持材料色，暗部柔和","Preserve surface colors with soft shadows"],
 ["pro-neg-std","PRO Neg. Std","Fujifilm PRO Neg. Std","偏柔和的数字负片取向。","Soft digital negative-inspired look.","克制反差与中性材料色","Restrained contrast and neutral material colors"],
 ["acros","ACROS 黑白","Fujifilm ACROS","黑白数字胶片模拟。","Black-and-white digital film simulation.","细腻黑白纹理和可读暗部","Fine monochrome texture and legible shadows"],
 ["sepia","Sepia 棕褐","Fujifilm Sepia","暖棕单色数字预设。","Warm-brown monochromatic digital preset.","轻棕褐色调，并保留明暗层次","A subtle sepia cast with defined tonal separation"]
],"fuji","base");
const optical=entries("imaging","optical-filter",[
 ["pro-mist-1-8","Black Pro-Mist 1/8","Black Pro-Mist 1/8","弱扩散光学滤镜。","Low-strength optical diffusion filter.","极轻微高光柔化，保留边缘","Very gentle highlight glow with sharp building edges"],
 ["pro-mist-1-4","Black Pro-Mist 1/4","Black Pro-Mist 1/4","扩散效果高于 1/8，受光源和镜头影响。","More visible diffusion than 1/8; appearance depends on optics and light.","克制高光扩散，保留肌理","Restrained highlight diffusion with preserved surface texture"],
 ["glimmerglass","Glimmerglass","Glimmerglass","对高光和细节产生轻柔扩散。","Diffusion moderates highlights and fine detail.","轻柔亮部过渡","Gently diffused highlights"],
 ["black-dfx","Black Diffusion/FX","Black Diffusion/FX","柔化细细纹理的光学扩散系列。","Optical diffusion family that tempers fine detail.","轻柔微反差并保留轮廓","Soften microcontrast while preserving edges"],
 ["pearlescent","Pearlescent","Pearlescent","扩散与亮部发光效果。","Diffusion with a highlight glow.","限制辉光在既有亮部","Limit glow to existing highlights"],
 ["ultra-contrast","Ultra Contrast","Ultra Contrast","可通过环境光改变阴影反差。","An optical contrast filter that can lift shadows with ambient light.","轻抬暗部而不洗灰","Open shadows without washing out the image"]
],"tiffen","filter");
const moreOptical=entries("imaging","optical-filter",[
 ["hollywood-black-magic","Hollywood Black Magic","Hollywood Black Magic","用于细节柔化和控制亮部。","Diffusion for fine detail and highlight treatment.","轻柔亮部与可读构件边缘","Soft highlights and readable edges"],
 ["black-frost","Black Frost","Black Frost","用于柔化高光及反差。","Diffusion moderates highlights and contrast.","限制亮部扩散","Keep highlight diffusion controlled"]
],"schneider","filter");
const technicalOptical=entries("imaging","optical-filter",[
 ["cpl","CPL 圆偏振","CPL circular polarizer","可调角度减少部分非金属反射，效果依观察方向而变。","Rotation can reduce some nonmetallic reflections depending on viewing angle.","温和控制玻璃或水面眩光，保留必要反射","Moderate glare on glass or water while retaining needed reflections"],
 ["nd","ND 中灰","ND neutral density","减弱进入相机的光，便于延长曝光或开大光圈。","Reduces incident light so a longer exposure or wider aperture is possible.","仅在要求长曝光时表现运动模糊","Show motion blur only when a longer-exposure look is requested"],
 ["gnd","GND 渐变中灰","GND graduated neutral density","在画面一端减光，以平衡亮天空。","Darkens one portion of the frame to balance a bright sky.","平衡天空与建筑亮度","Balance sky and building luminance"],
 ["uv-clear","UV / Clear","UV / Clear","透明保护或 UV 过滤，通常无独立风格要求。","Protection or UV filtration generally has no intended aesthetic.","保持自然清晰与色彩","Maintain natural clarity and colors"]
],"filter","filter");
const streak=entries("imaging","optical-filter",[
 ["streak","Streak 条纹光","Streak filter","对已存在的小而亮的光源产生条纹。","Produces streaks from existing small bright sources.","仅按要求限制既有高光的条纹","Restrict streaks to existing highlights when explicitly requested"]
],"schneider","filter",false);
const grades:Row[]=[
 ["temperature","色温","Color temperature","色温偏移改变综合色倾向。","A grading temperature bias changes the overall color balance.","保持中性色材质可辨","Retain recognizable neutral materials"],
 ["saturation","饱和度","Saturation","调节色彩强度。","Controls color intensity.","让颜色服务材料区分","Use color intensity to separate materials"],
 ["contrast","对比度","Contrast","改变明暗区间的相对分离。","Adjusts separation between tonal ranges.","保持明暗分离，避免剪切","Separate tones without clipping"],
 ["rolloff","高光过渡","Highlight roll-off","高光曲线影响接近白点时的层次。","The upper tone curve shapes the transition to white.","高光柔和收敛","Use a gentle transition into highlights"],
 ["shadow-detail","阴影层次","Shadow detail","阴影曲线影响暗部细节。","The lower tone curve controls dark detail.","保持暗部肌理","Keep dark surface detail visible"],
 ["warm-cool","冷暖关系","Warm-cool separation","阴影与亮部可分别平衡。","Shadows and highlights can be balanced separately.","保留轻微冷暖区分","Retain a subtle warm-cool separation"],
 ["monochrome","灰阶黑白","Monochrome","以亮度关系组织画面。","Organizes the frame through luminance rather than hue.","用灰阶分离不同材料","Separate materials through grayscale"],
 ["grain","胶片颗粒","Grain","数字颗粒可模拟随机影像纹理。","Digital grain approximates stochastic image texture.","轻微颗粒，保留材料细节","Use subtle grain without masking material detail"],
 ["halation","晕染","Halation","模拟亮高光周围的局部光晕。","Approximates local halos around strong highlights.","只在真实亮部轻微晕染","Keep any halation subtle and confined to bright areas"],
 ["diffusion","光线扩散","Digital diffusion","软件柔化可模拟部分光学扩散观感。","Software softening approximates some optical diffusion characteristics.","局限高光柔化，不模糊结构","Diffuse highlights while retaining structural edges"],
 ["vignette","自然暗角","Natural vignette","控制画面周边亮度。","Adjusts peripheral brightness.","克制周边减光","Keep peripheral falloff subtle"],
 ["grading","色彩分级","Color grading","分区域或明度进行颜色调整。","Adjusts color by region or tonal range.","保持同种材料颜色连贯","Preserve color continuity across equivalent surfaces"],
 ["bleach","漂白旁路观感","Bleach bypass look","数字近似常强调反差和去饱和。","The digital approximation usually emphasizes contrast and reduced saturation.","较低饱和并保护暗部细节","Lower saturation without crushing shadows"],
 ["teal-orange","青橙分级","Teal and orange","区分偏冷暗部与偏暖亮部。","Separates cooler shadows and warmer highlights.","以克制的冷暖色区分光区","Separate light zones with restrained cool and warm tones"],
 ["film-emulation","胶片观感近似","Film emulation","通过色彩曲线和纹理描述近似照片风格。","Approximates photographic character with tonal curves and texture.","柔和高光与细微颗粒","Gentle highlights and fine grain"],
 ["matte-look","哑光调色","Matte look","可通过抬升黑点形成低反差暗部。","Raised black levels can give shadows a softer contrast.","柔化暗部，保留边缘和层次","Soften blacks while retaining edge and tonal separation"]
];
const grading=entries("imaging","digital-grade",grades,"grade","grade",false).map(item=>({...item,
 affectedDimensions:item.id==="contrast"||["rolloff","shadow-detail","grain","halation","diffusion","vignette","matte-look"].includes(item.id)?["finish"]:["palette"]}));
const print=entries("imaging","print-emulation",[
 ["kodak-2383","Kodak 2383 印片观感","Kodak 2383 print emulation","2383 是电影正印材料，归入后期观感。","2383 is motion-picture print stock, used here as a post-production look.","以受控反差与高光过渡表达印片观感","Suggest print character through controlled contrast and highlight transition"]
],"print","grade");

export const architectureKnowledge=entries("architecture","visible-relationships",[
 ["spatial-layers","空间层次","Spatial layers","前中远景相互遮挡、比例和亮度差描述空间深度。","Occlusion, scale and value separation describe foreground, midground and distance.","保持入口、背景与前景尺度关系","Preserve legible relationships between foreground, entrance and background"],
 ["axial-order","轴线与对称","Axial order and symmetry","可用重复立面、视线或空间中轴表达秩序。","Repeated bays, lines of sight and axes express spatial order.","在既有相机允许的范围内强调重复节奏","Emphasize repetition within the locked view"],
 ["thirds-void","三分、留白与引导线","Thirds, negative space and leading lines","用明暗或空白组织视觉重心。","Organize emphasis through edges, values and open space.","保持建筑主体及必要留白","Preserve the primary building and meaningful negative space"],
 ["frame-within-frame","框景","Frame within a frame","门洞、廊柱或现有遮挡可以形成局部边界。","Existing openings or columns can frame portions of a scene.","用已有开口形成框景","Use existing openings as framing"],
 ["material-structure","材料与构造","Material and construction","材质观感和结构体系属于不同层级。","Surface appearance and structural assembly are different design layers.","保留构件分界与材料纹理","Preserve surface boundaries and material texture"],
 ["human-scale","人物尺度","Human scale","受控的人物尺度帮助阅读建筑空间。","Measured human scale makes spatial dimensions readable.","按任务需要使用少量尺度参照","Use sparing scale cues when called for"]
],undefined,undefined,false);
const cinemaKnowledge=entries("cinema","visual-language",cinematicStyles.map(style=>[
 style.id,style.title.zh,style.title.en,style.composition.zh,style.composition.en,style.traits.atmosphere.zh,style.traits.atmosphere.en
]),undefined,undefined,false);
export const professionalKnowledge=[...cinemaKnowledge,...lenses,...cameraTerms,...apertures,...capture,...still,...ilford,...simulation,
 ...optical,...moreOptical,...technicalOptical,...streak,...grading,...print,...architectureKnowledge];
