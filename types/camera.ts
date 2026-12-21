export const frameRatios = { "3:2": 1.5, "16:9": 16 / 9, "4:3": 4 / 3, "1:1": 1 };

export const boxFaces = ["front", "back", "left", "right", "top", "bottom"] as const;
export type BoxFace = (typeof boxFaces)[number];

export type Vector3 = [number, number, number];
export interface CameraView {
  mode: "one" | "two" | "three" | "standard" | "iso" | "axon";
  az: number;
  pitch: number;
  roll: number;
  target: Vector3;
  pivot: Vector3;
  dist: number;
  focal: number;
  span: number;
  sx: number;
  sy: number;
  ratio: number;
  dims: Vector3;
}

export interface CameraShot {
  version: 2;
  view: CameraView;
  position: Vector3;
  horizontalFov: number;
  description: { zh: string; en: string };
}

export interface CameraSettings {
  shot?: CameraShot;
  expression?: {aperture?: number; depth?: "shallow"|"moderate"|"deep"; motion?: "freeze"|"blur"|"long"};
  face?: BoxFace;
  azimuth: number;
  height: number;
  pitch: number;
  distance: number;
  fov: number;
  fishFov?: number;
  orthoSpan?: number;
  frame: keyof typeof frameRatios;
  projection: "perspective" | "fisheye" | "orthographic";
  verticals: boolean;
}

export type CameraSuggestions = Partial<Omit<CameraSettings, "shot">>;
