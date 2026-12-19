import { publicEdition } from "@/lib/edition";
import type { CameraSettings } from "@/types/camera";
import type { CinematicSelection, ImagingSelection, Locale, PromptInput, PromptResult } from "@/types/workbench";
import type { ChannelImage, ReferenceImage, StudioImage } from "@/data/studioExamples";

export interface StudioDraft {
  brief: string;
  notes: string;
  sceneChoice?: "auto" | PromptInput["scene"];
  scene: PromptInput["scene"];
  original: StudioImage | null;
  references: ReferenceImage[];
  referenceId: string;
  channels: ChannelImage[];
  channelId: string;
  channelOpen: boolean;
  channelRegions: Record<string, string>;
  selections: Record<string, string[]>;
  inspiration: string[];
  camera?: CameraSettings;
  cameraReference?: Blob;
  reframeOriginal: boolean;
  cinematic?: CinematicSelection;
  imaging?: ImagingSelection;
  result: PromptResult | null;
  resultInspiration: string[];
  outputLanguage: Locale;
  edited: boolean;
}

const key = "current";
let connection: Promise<IDBDatabase> | undefined;

function openDraftStore() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(publicEdition ? "archviz-public-v25" : "archviz-studio", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("draft");
        request.result.createObjectStore("files");
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); connection = undefined; };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
    }).catch(error => { connection = undefined; throw error; });
  }
  return connection;
}

function assets(draft: StudioDraft) {
  return [...(draft.original ? [draft.original] : []), ...draft.references, ...draft.channels];
}

function withoutObjectUrl<T extends StudioImage>(image: T): T {
  if (!image.file) return image;
  return { ...image, url: "", file: undefined };
}

export async function saveStudioDraft(draft: StudioDraft) {
  const db = await openDraftStore();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(["draft", "files"], "readwrite");
    const drafts = transaction.objectStore("draft");
    const files = transaction.objectStore("files");
    const previous = drafts.get(key);
    previous.onsuccess = () => {
      const stored = previous.result as StudioDraft | undefined;
      const oldIds = new Set(stored ? assets(stored).filter(image => !image.url).map(image => image.id) : []);
      const next = assets(draft).filter(image => image.file);
      const activeIds = new Set(next.map(image => image.id));
      for (const asset of next) if (!oldIds.has(asset.id)) files.put(asset.file, asset.id);
      for (const id of oldIds) if (!activeIds.has(id)) files.delete(id);
      drafts.put({
        ...draft,
        original: draft.original && withoutObjectUrl(draft.original),
        references: draft.references.map(withoutObjectUrl),
        channels: draft.channels.map(withoutObjectUrl)
      }, key);
    };
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function loadStudioDraft() {
  const db = await openDraftStore();
  return new Promise<StudioDraft | undefined>((resolve, reject) => {
    const transaction = db.transaction(["draft", "files"], "readonly");
    const request = transaction.objectStore("draft").get(key);
    let stored: StudioDraft | undefined;
    request.onsuccess = () => {
      stored = request.result as StudioDraft | undefined;
      if (!stored) return;
      const files = transaction.objectStore("files");
      for (const asset of assets(stored)) {
        if (asset.url) continue;
        const blob = files.get(asset.id);
        blob.onsuccess = () => { if (blob.result instanceof Blob) asset.file = blob.result; };
      }
    };
    transaction.oncomplete = () => resolve(stored);
    transaction.onabort = () => reject(transaction.error);
    transaction.onerror = () => reject(transaction.error);
  });
}
