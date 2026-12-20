"use client";

import { compileReference } from "@/lib/referencePurpose";
import { referenceSectionFor, referenceSectionLabels, referenceSections } from "@/data/referenceSections";
import type { Locale, ReferenceStatusMap, VisualElement } from "@/types/workbench";

interface Props {
  locale: Locale;
  elements: VisualElement[];
  statuses?: ReferenceStatusMap;
  selected: string[];
  onEdit: (id:string,text:string)=>void;
  onToggle: (id: string) => void;
}

export function StudioReferenceAnalysis({ locale, elements, statuses, selected, onEdit, onToggle }: Props) {
  const zh = locale === "zh";
  const confidence = {
    observed: zh ? "可见" : "Visible",
    inferred: zh ? "推断" : "Inferred",
    uncertain: zh ? "待核实" : "Uncertain"
  };

  const featured = ["view", "materials", "lighting"] as const;
  const sections = [...featured, ...referenceSections.filter(section => !featured.some(value => value === section))];
  const selectedIds = new Set(selected);
  const selectedCount = elements.filter(item => selectedIds.has(item.id)).length;
  return <div className="studio-reference-analysis">
    <div className="studio-row studio-reference-nav">
      <p className="studio-muted">{zh
        ? `${elements.length} 个要素 · 已选 ${selectedCount} 项`
        : `${elements.length} details · ${selectedCount} selected`}</p>
      <span className="studio-muted">{zh ? "点击展开 · 上下滚动" : "Click to expand · Scroll vertically"}</span>
    </div>
    <div className="studio-reference-track" role="region" tabIndex={0}
      aria-label={zh ? "上下滚动查看分析卡片" : "Scroll through analysis cards"}>
      {sections.map(section => {
        const items = elements.filter(item => (item.section ?? referenceSectionFor(item.category)) === section);
        const adopted = items.filter(item => selectedIds.has(item.id)).length;
        if(!items.length && !statuses?.[section])return null;
        return <details key={section} className="studio-reference-group" data-selected={adopted > 0}>
          <summary className="studio-reference-card-title">
            <span>{referenceSectionLabels[section][locale]}</span>
            <span className="studio-reference-card-count">{adopted
              ? (zh ? `已选 ${adopted}` : `${adopted} selected`)
              : items.length
                ? (zh ? `${items.length} 项` : `${items.length} items`)
                : (zh ? "—" : "—")}</span>
          </summary>
          <div className="studio-reference-card-body">
            {!items.length && <p className="studio-muted">{statuses?.[section] === "out-of-scope"
              ? (zh ? "不在本次指定的分析范围内。" : "Outside the requested scope.")
              : (zh ? "暂无可核实的画面线索。" : "No reliable visual evidence.")}</p>}
            {items.map(item => <div key={item.id}><label className="studio-reference-detail">
              <input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => onToggle(item.id)} />
              <span>
                <strong>{item.category[locale]}</strong><small>{item.id.startsWith("manual-")?(zh?"手动":"Manual"):confidence[item.certainty]}</small>
                <span>{item.description[locale]}</span>
                {item.evidence[locale] !== item.description[locale] && <span className="studio-muted">
                  {zh ? "依据 · " : "Evidence · "}{item.evidence[locale]}</span>}
                <span className="studio-reference-instruction">{zh ? "写入成稿 · " : "Compiled · "}{compileReference(item)?.instruction[locale] ?? (zh?"没有匹配的结构化属性":"No matching structured facts")}</span>
              </span>
            </label><details className="studio-detail-edit"><summary>{zh?"编辑指令":"Edit direction"}</summary>
              <textarea aria-label={zh?"参考要素指令":"Reference instruction"} value={item.instruction[locale]} maxLength={750} onChange={e=>onEdit(item.id,e.target.value)} />
            </details></div>)}
          </div>
        </details>;
      })}
    </div>
  </div>;
}
