import type { StyleDimension } from "@/data/cinematicStyles";
import type { Bilingual } from "@/types/workbench";

interface ImagingPreset {
  id: string;
  group: "base" | "filter";
  name: string;
  category: Bilingual;
  description: Bilingual;
  traits: Partial<Record<StyleDimension, Bilingual>>;
  source: string;
}

const film = { zh: "电影胶片", en: "Motion-picture film" };
const digital = { zh: "机型色彩", en: "Camera color" };
const optical = { zh: "光学滤镜", en: "Optical filter" };

export const imagingPresets: ImagingPreset[] = [
  {
    id: "vision3-250d", group: "base", name: "Kodak VISION3 250D · 5207",
    category: film,
    description: { zh: "日光型彩色负片，细颗粒，适合建筑外景。", en: "Daylight-balanced color negative with fine grain for exterior studies." },
    traits: {
      palette: { zh: "参考日光型胶片的自然色彩，还原材料本色。", en: "Use a daylight film color response with natural material colors." },
      finish: { zh: "参考 250D 的细颗粒和柔和高光过渡。", en: "Render fine 250D-like grain and a gentle highlight roll-off." }
    },
    source: "https://www.kodak.com/content/pdfs/KODAK-VISION3-250D-5207-7207-brochure.pdf"
  },
  {
    id: "vision3-500t", group: "base", name: "Kodak VISION3 500T · 5219",
    category: film,
    description: { zh: "适合钨丝灯照明的夜景与室内，保留暗部细节。", en: "A tungsten-balanced film reference for night scenes and lit interiors, with readable shadow detail." },
    traits: {
      palette: { zh: "用钨丝灯场景下的胶片色彩响应，保留暖光与环境色的差别。", en: "Use a tungsten-film color response while preserving the separation of warm practical lighting and ambient color." },
      finish: { zh: "保持暗部细节、克制的阴影颗粒和顺滑的高光过渡。", en: "Keep shadow detail, restrained shadow grain, and a smooth highlight transition." }
    },
    source: "https://www.kodak.com/content/products-brochures/motion-picture/KODAK-VISION3-500T-5219-7219-brochure.pdf"
  },
  {
    id: "eterna", group: "base", name: "Fujifilm ETERNA",
    category: { zh: "机内胶片模拟", en: "In-camera film simulation" },
    description: { zh: "低饱和，亮部和暗部调子柔和。", en: "Muted color with soft highlight and shadow tones." },
    traits: {
      palette: { zh: "使用低饱和而自然的色彩，保留材料色差。", en: "Use muted, natural colors while preserving differences between materials." },
      finish: { zh: "采用柔和的高光与阴影曲线，保持立面细节。", en: "Use gentle highlight and shadow curves while keeping facade detail legible." }
    },
    source: "https://www.fujifilm-x.com/global/products/film-simulation/eterna/"
  },
  {
    id: "alexa-35", group: "base", name: "ARRI ALEXA 35 · REVEAL",
    category: digital,
    description: { zh: "参考 REVEAL 色彩还原和亮部层次。", en: "A REVEAL-inspired reference for color reproduction and highlight detail." },
    traits: {
      palette: { zh: "保留混合光下自然的色彩分离，并控制强饱和色。", en: "Preserve natural color separation under mixed light and retain detail in saturated colors." },
      finish: { zh: "保留明暗层次，让高光平顺收束。", en: "Retain tonal detail and let highlights roll off smoothly." }
    },
    source: "https://www.arri.com/resource/blob/283986/db9974a7d0efebee75cbd432bc27aa93/2022-07-alexa-35-how-to-grade-logc4-footage-data.pdf"
  },
  {
    id: "pro-mist-1-8", group: "filter", name: "Tiffen Black Pro-Mist · 1/8",
    category: optical,
    description: { zh: "轻微扩散高光并柔化整体反差，适合保留边线。", en: "A light diffusion reference that softens highlights and contrast while keeping edges readable." },
    traits: {
      finish: { zh: "在已有亮部周围加入轻微柔光，保留建筑边缘和暗部层次。", en: "Add subtle diffusion around existing highlights while retaining architectural edges and shadow depth." }
    },
    source: "https://tiffen.com/collections/shop-all/products/black-pro-mist-filter"
  },
  {
    id: "pro-mist-1-4", group: "filter", name: "Tiffen Black Pro-Mist · 1/4",
    category: optical,
    description: { zh: "比 1/8 更可见的亮部柔光，适合灯具与玻璃反射。", en: "More visible highlight diffusion than 1/8, useful around practical lights and glass reflections." },
    traits: {
      finish: { zh: "让已有灯光和反射高光产生可见但受控的柔光晕，保留立面清晰度。", en: "Give existing lights and reflected highlights a visible but controlled glow while preserving facade legibility." }
    },
    source: "https://tiffen.com/collections/shop-all/products/black-pro-mist-filter"
  }
];
