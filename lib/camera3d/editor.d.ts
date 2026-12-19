import type { CameraView } from "@/types/camera";
import type { Locale } from "@/types/workbench";

export interface CameraEditor {
  snapshot(): CameraView;
  replace(view: CameraView): void;
  capture(): { view: CameraView; image: Promise<Blob> };
  dispose(): void;
}
export function mountCameraEditor(root: HTMLElement, view: CameraView, locale: Locale, onChange: (view: CameraView) => void): CameraEditor;