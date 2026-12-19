import type { Bilingual } from "@/types/workbench";

export const styleDimensions = ["lighting", "palette", "atmosphere", "finish"] as const;
export type StyleDimension = (typeof styleDimensions)[number];

export interface CinematicStyle {
  id: string;
  title: Bilingual;
  reference: string;
  swatches: string[];
  terms: string[];
  traits: Record<StyleDimension, Bilingual>;
}

// Adapted from Cinematic Visual Director Agent's StyleProfile library.
// Camera, production design, structural materials, and motion are left out of still-image style traits.
export const cinematicStyles: CinematicStyle[] = [
  {
    id: "brutalist", title: { zh: "粗野主义 · 冬日硬光", en: "Monumental Concrete" }, reference: "The Brutalist",
    swatches: ["#252827","#596368","#a49c88","#d1cbbe"],
    terms: ["粗野主义","纪念性","冬日硬光","brutalist","monumental concrete","hard winter light"],
    traits: {
      lighting: { zh: "清冷直射日光与几何分明的阴影", en: "cold direct daylight and sharply defined architectural shadows" },
      palette: { zh: "冷灰与低饱和的氧化棕", en: "slate gray and muted oxidized brown" },
      atmosphere: { zh: "庄重克制的空间气氛", en: "a restrained, monumental atmosphere" },
      finish: { zh: "细微粗颗粒感，保留立面纹理", en: "subtle coarse grain that leaves facade detail legible" }
    }
  },
  {
    id: "neon-dystopia", title: { zh: "霓虹夜景 · 冷暖对比", en: "Neon Dystopian Minimalism" }, reference: "Blade Runner 2049",
    swatches: ["#202425","#427b83","#ba6d2a","#edb65c"],
    terms: ["霓虹","赛博朋克","银翼杀手","neon","cyberpunk","blade runner"],
    traits: {
      lighting: { zh: "有明确来源的局部背光，避免无源泛光", en: "motivated pools of backlight with visible sources" },
      palette: { zh: "青色阴影与琥珀色高光", en: "cyan shadows and restrained amber highlights" },
      atmosphere: { zh: "潮湿夜色中少量薄雾，建筑轮廓保持清晰", en: "a little haze in humid night air while keeping the volume legible" },
      finish: { zh: "控制高光溢出和反射强度", en: "controlled highlight bloom and restrained reflections" }
    }
  },
  {
    id: "slow-longing", title: { zh: "夜景 · 低调暖灯", en: "Saturated Intimate Longing" }, reference: "In the Mood for Love",
    swatches: ["#231d1a","#6f3336","#3e6556","#d6a766"],
    terms: ["花样年华","怀旧夜景","暖钨丝灯","in the mood for love","tungsten","nostalgic night"],
    traits: {
      lighting: { zh: "局部暖灯与柔和反射，保留暗部层次", en: "warm practical lamps and soft reflected light with readable shadows" },
      palette: { zh: "暗红、墨绿和钨丝灯暖琥珀色", en: "lacquer red, jade green and tungsten amber accents" },
      atmosphere: { zh: "安静而内敛的夜间气氛", en: "a quiet, restrained nocturnal atmosphere" },
      finish: { zh: "轻微胶片颗粒与柔和的高光过渡", en: "subtle film grain and soft highlight roll-off" }
    }
  },
  {
    id: "storybook-symmetry", title: { zh: "浅彩 · 舞台式柔光", en: "Pastel Storybook Precision" }, reference: "The Grand Budapest Hotel",
    swatches: ["#e5c1bf","#c6d4bf","#bd9d57","#72515e"],
    terms: ["布达佩斯大饭店","马卡龙色","粉彩","storybook","pastel","grand budapest"],
    traits: {
      lighting: { zh: "柔和主光和平衡的正面补光", en: "a soft theatrical key and balanced frontal fill" },
      palette: { zh: "粉白、淡薄荷色与少量芥末黄", en: "powder pink, pale mint and small mustard accents" },
      atmosphere: { zh: "轻巧有秩序的怀旧情绪", en: "a playful, orderly and nostalgic mood" },
      finish: { zh: "柔和均匀的色阶与清晰细节", en: "even tonal transitions and precise detail" }
    }
  },
  {
    id: "metaphysical-decay", title: { zh: "雨后 · 潮湿低饱和", en: "Metaphysical Decay" }, reference: "Stalker",
    swatches: ["#343632","#686e50","#966a4d","#bfb59a"],
    terms: ["潜行者","雨后遗迹","潮湿废墟","锈蚀","stalker","overcast ruins","wet ruins","weathered ruins"],
    traits: {
      lighting: { zh: "阴天散射光与暗处的轻微反光", en: "diffuse overcast light and subdued reflected daylight" },
      palette: { zh: "苔绿、湿土色与低饱和暖灰", en: "moss green, wet earth and desaturated warm gray" },
      atmosphere: { zh: "湿润空气与克制的静谧感", en: "humid air and an understated, contemplative mood" },
      finish: { zh: "低饱和细颗粒，保持材质边界清晰", en: "subtle desaturated grain without obscuring material boundaries" }
    }
  },
  {
    id: "desert-myth", title: { zh: "荒漠 · 高日照与尘雾", en: "Desert Mythic Scale" }, reference: "Dune: Part Two",
    swatches: ["#302a23","#865637","#bd946b","#e5d0af"],
    terms: ["沙丘","沙漠","荒漠","dune","desert","dust horizon"],
    traits: {
      lighting: { zh: "强烈高位日照与深阴影", en: "strong overhead sun and deep negative fill" },
      palette: { zh: "沙岩暖色、赭石色与炭黑", en: "sandstone tones, burnt umber and charcoal" },
      atmosphere: { zh: "远处微量尘雾，强化空间尺度", en: "distant dust haze that reinforces spatial scale" },
      finish: { zh: "克制高光与干净的中间调", en: "restrained highlights and clean midtones" }
    }
  },
  {
    id: "domestic-memory", title: { zh: "黑白 · 纪实散射光", en: "Monochrome Domestic Memory" }, reference: "Roma",
    swatches: ["#1e1f1f","#545858","#a1a4a4","#e1e0da"],
    terms: ["黑白纪实","黑白电影","罗马电影","monochrome","black and white","roma film"],
    traits: {
      lighting: { zh: "自然窗光、开敞阴影与柔和散射光", en: "natural window light, open shade and soft overcast illumination" },
      palette: { zh: "银灰、炭黑、柔白的黑白灰色阶", en: "a monochrome range of silver gray, charcoal and soft white" },
      atmosphere: { zh: "克制的日常观察感", en: "quiet documentary observation" },
      finish: { zh: "保留暗部微反光的细腻灰阶", en: "fine tonal detail and restrained shadow reflections" }
    }
  },
  {
    id: "warm-near-future", title: { zh: "暖调 · 近未来柔光", en: "Warm Near-Future Softness" }, reference: "Her",
    swatches: ["#a9574c","#d19181","#d8ae71","#ece0c9"],
    terms: ["近未来柔光","珊瑚红","低反差暖光","warm near-future","coral red","soft futuristic"],
    traits: {
      lighting: { zh: "大面积柔窗光与低反差环境光", en: "large soft window light and low-contrast ambient illumination" },
      palette: { zh: "暖奶油色、低饱和珊瑚红与淡玫瑰", en: "warm cream, muted coral red and pale rose" },
      atmosphere: { zh: "安静、温和的近未来气氛", en: "an understated, warm near-future atmosphere" },
      finish: { zh: "柔和高光和轻微数字颗粒", en: "soft highlight transitions and subtle digital grain" }
    }
  }
];

export const styleDimensionLabels: Record<StyleDimension, Bilingual> = {
  lighting: { zh: "灯光", en: "Lighting" }, palette: { zh: "色彩", en: "Color" },
  atmosphere: { zh: "氛围", en: "Atmosphere" }, finish: { zh: "成像质感", en: "Image finish" }
};
