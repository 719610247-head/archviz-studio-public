import type { Bilingual, ReferenceSection } from "@/types/workbench";

export type KnowledgeKind = "case" | "studio" | "camera" | "film" | "imaging";
export type Verification = "documented" | "curated" | "interaction-tested" | "render-verified";

export interface KnowledgeEntry {
  id: string;
  kind: KnowledgeKind;
  title: Bilingual;
  source: { label: Bilingual; url?: string; record?: string };
  tasks: Bilingual[];
  dimensions: Bilingual[];
  conflicts: Bilingual;
  verification: { status: Verification; note: Bilingual };
  example: { before: Bilingual; after: Bilingual };
}

export type PromptOrigin = "case" | "user" | "reference" | "preset" | "model" | "rule";

export interface PromptContribution {
  section: ReferenceSection | "edits";
  origin: PromptOrigin;
  text: Bilingual;
  entryId?: string;
  label?: Bilingual;
}

export interface PromptTrace {
  version: 1;
  entries: PromptContribution[];
  contextCaseIds: string[];
  exclusions?: { label: Bilingual; reason: Bilingual; entryId?: string }[];
}
