import "./globals.css";
import "./studio.css";
import "./studio-tokens.css";
import "./studio-home.css";
import "./studio-glass.css";
import "./studio-stroke.css";
import "./studio-camera.css";
import "./visual.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ArchViz Studio",
  description: "建筑可视化提示词工作台 · Architectural visualization prompt studio"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
