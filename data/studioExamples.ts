import type { Bilingual, ReferenceStatusMap, VisualElement } from "@/types/workbench";

export interface StudioImage {
  observations?: VisualElement[];
  id: string;
  name: string;
  url: string;
  file?: Blob;
  width?: number;
  height?: number;
}

export interface ReferenceImage extends StudioImage {
  included?: boolean;
  purposes?: import("@/lib/referencePurpose").Purpose[];
  manual?: VisualElement[];
  edits?: Record<string, Bilingual>;
  elements?: VisualElement[];
  groupStatus?: ReferenceStatusMap;
  sample?: boolean;
}

export interface ChannelRegion {
  id: string;
  color: string;
  name: string;
  instruction: string;
  seed?: number;
  confirmed?: boolean;
  action?: "modify" | "preserve";
  sampleSuggestion?: { evidence: Bilingual; instruction: Bilingual };
}

export const channelTypes = {
  material: { zh: "材质分区图", en: "Material ID" },
  mask: { zh: "遮罩图", en: "Mask" },
  depth: { zh: "深度图", en: "Depth" },
  line: { zh: "线稿", en: "Linework" }
};

export interface ChannelImage extends StudioImage {
  type: keyof typeof channelTypes;
  regions: ChannelRegion[];
  baseId?: string;
  sample?: boolean;
}

// Original diagram illustrations created for this edition.
export const exampleOriginal:StudioImage={id:"public-exterior",name:"Courtyard pavilion (illustration)",url:"/demos/exterior.svg"};
export const exampleReferences:ReferenceImage[]=[{id:"public-interior",name:"Gallery light study (illustration)",url:"/demos/interior.svg",purposes:["lighting","materials"]}];
export function exampleChannels(_locale:string):ChannelImage[]{
  return [{id:"public-material",baseId:exampleOriginal.id,name:"Pavilion ID map",type:"material",
    url:"/demos/material.png",regions:[]}];
}
