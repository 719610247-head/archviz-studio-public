import type { PromptTrace } from "@/types/knowledge";
import type { CameraSettings } from "@/types/camera";
import type { StyleDimension } from "@/data/cinematicStyles";

export type Locale = "zh" | "en";

export interface Bilingual {
  zh: string;
  en: string;
}

export type ReferenceSection = "view" | "subject" | "architecture" | "materials" | "lighting" | "entourage" | "style" | "negative";
export type ReferenceGroupStatus = "observed" | "unknown" | "out-of-scope";
export type ReferenceStatusMap = Partial<Record<ReferenceSection, ReferenceGroupStatus>>;

export interface VisualElement {
  facts?: import("@/lib/referenceFacts").ReferenceFact[];
  purpose?: import("@/lib/referencePurpose").Purpose;
  section?: ReferenceSection;
  id: string;
  category: Bilingual;
  description: Bilingual;
  instruction: Bilingual;
  evidence: Bilingual;
  certainty: "observed" | "inferred" | "uncertain";
}

export interface RegionalControl {
  source: string;
  region: string;
  color: string;
  kind?: "material" | "mask" | "depth" | "line";
  instruction: string;
}

export interface ReferenceControl {
  facts?: import("@/lib/referenceFacts").ReferenceFact[];
  purpose?: import("@/lib/referenceFacts").Purpose;
  sourceId?: string;
  section?: ReferenceSection;
  sourceName?: string;
  category: Bilingual;
  instruction: Bilingual;
}

export interface CinematicSelection {
  id: string;
  dimensions: StyleDimension[];
  intensity?: number;
}

export interface ImagingSelection {
  base?: string;
  filter?: string;
  grade?: string;
  polarizer?: string;
  exposure?: string;
}

export interface InspirationDirection extends Bilingual {
  presetId?: string;
}

export interface PromptInput {
  brief: string;
  scene: "exterior" | "interior" | "aerial" | "diagram";
  original: boolean;
  references: ReferenceControl[];
  controls: RegionalControl[];
  inspiration: InspirationDirection[];
  notes: string;
  camera?: CameraSettings;
  reframeOriginal?: boolean;
  cinematic?: CinematicSelection;
  imaging?: ImagingSelection;
}

export interface PromptResult extends Bilingual {
  source: "ai" | "local";
  translationPending: Locale[];
  trace?: PromptTrace;
}
