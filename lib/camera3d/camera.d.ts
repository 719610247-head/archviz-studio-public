import type { CameraView, Vector3 } from "@/types/camera";

export function initial(): CameraView;
export function basis(view: CameraView): { E: Vector3; F: Vector3; R: Vector3; U: Vector3 };
export function fov(focalLength: number): number;
export function ortho(view: CameraView): boolean;
export const modes: Record<CameraView["mode"], string>;
export function bounds(view: CameraView): { center: number[]; size: number };
