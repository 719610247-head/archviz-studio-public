import type { Bilingual, PromptInput } from "@/types/workbench";
export interface Inspiration {id:string; instruction:Bilingual; scene?:PromptInput["scene"]; title:Bilingual;label:Bilingual;studio:{name:string}; description:Bilingual;}
export const inspirationLibrary: Inspiration[]=[];
export function resolveInspiration(_selection:string[]):Inspiration[]{return [];}
