import type { CameraView, Vector3 } from "@/types/camera";

export function initial(): CameraView;
export function basis(view: CameraView): { E: Vector3; F: Vector3; R: Vector3; U: Vector3 };
export function fov(focalLength: number): number;
export function ortho(view: CameraView): boolean;
export const modes: Record<CameraView["mode"], string>;
export function bounds(view: CameraView): { center: number[]; size: number };

export function fit(s:CameraView):void;
export function direction(s:CameraView,mode:CameraView["mode"]):Pick<CameraView,"az"|"pitch"|"roll">;
export function frame(s:CameraView,goal:ReturnType<typeof bounds>):void;
