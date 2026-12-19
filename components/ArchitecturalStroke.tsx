"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import type { Locale } from "@/types/workbench";

const duration = 2300;
const sessionKey = "architectural-stroke-public-v25";
export const pavilionImage = "/demos/exterior.svg";
const groups=[{title:"体量轮廓",from:0,to:690,weight:1.5,paths:["M105 231 380 142 668 224 389 322Z","M105 231V421L389 508 668 414V224","M389 322V508"]},{title:"门窗与场地",from:610,to:1300,weight:1.1,paths:["M144 292 334 356V442L144 383Z","M428 336 625 272V369L428 434Z","M0 450 800 400"]}];
type StrokeProps = {
  ready: boolean;
  locale: Locale;
  target: RefObject<HTMLImageElement>;
};

export function ArchitecturalStroke({ ready, locale, target }: StrokeProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [destination, setDestination] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!ready) return;
    const image = target.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let pending = true;
    const skip = () => { pending = false; setDestination(null); };
    const onMotion = () => { if (motion.matches) skip(); };
    try {
      if (sessionStorage.getItem(sessionKey)) return;
    } catch { return; }

    // Wait for draft restoration and the actual destination image before showing a modal.
    // The microtask also lets React's development effect cleanup cancel the first pass.
    Promise.resolve().then(async () => {
      if (!pending) return;
      sessionStorage.setItem(sessionKey, "1");
      if (!image || motion.matches) return;
      await image.decode();
      if (pending && image.isConnected && image.getAttribute("src") === pavilionImage) {
        setDestination(image.getBoundingClientRect());
        stopWaiting();
      }
    }).catch(skip);

    const deadline = window.setTimeout(skip, 2500);
    function stopWaiting() {
      clearTimeout(deadline);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    }
    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("keydown", skip, { once: true });
    window.addEventListener("resize", skip);
    motion.addEventListener("change", onMotion);
    return () => {
      pending = false;
      stopWaiting();
      window.removeEventListener("resize", skip);
      motion.removeEventListener("change", onMotion);
    };
  }, [ready, target]);

  useEffect(() => {
    const node = dialog.current;
    if (!node || !destination) return;
    node.showModal();
    const finish = window.setTimeout(() => setDestination(null), duration);
    return () => { clearTimeout(finish); node.close(); };
  }, [destination]);

  if (!destination) return null;
  const bounds = {
    "--dock-left": `${destination.left}px`, "--dock-top": `${destination.top}px`,
    "--dock-width": `${destination.width}px`, "--dock-height": `${destination.height}px`
  } as CSSProperties;

  return <dialog className="stroke-layer" ref={dialog} aria-label="Architectural Stroke"
    onCancel={() => setDestination(null)} style={bounds}>
    <div className="stroke-paper" />
    <div className="stroke-frame">
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="800" height="600" fill="#f6f4ef" />
        {groups.map(group => {
          const interval = (group.to - group.from) / (group.paths.length + .4);
          return <g key={group.title} data-group={group.title} fill="none" stroke="#363a38"
            strokeWidth={group.weight} strokeLinejoin="round" strokeLinecap="round">
            {group.paths.map((path, i) => <path key={path} d={path} pathLength="1"
              strokeDasharray="1 1" strokeDashoffset="1" style={{
                animationDelay: `${group.from + i * interval}ms`,
                animationDuration: `${1.4 * interval}ms`
              }} />)}
          </g>;
        })}
        <image href={pavilionImage} width="800" height="600" />
      </svg>
    </div>
    <button type="button" className="stroke-skip" onClick={() => setDestination(null)}>
      {locale === "zh" ? "跳过" : "Skip"}
    </button>
  </dialog>;
}
