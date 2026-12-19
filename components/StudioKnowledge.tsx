"use client";

import { useEffect, useRef, useState } from "react";
import { knowledgeEntries, verificationLabels } from "@/data/studioKnowledge";
import { sectionTitles } from "@/lib/workbenchStructure";
import type { Bilingual, Locale, PromptResult } from "@/types/workbench";
import type { KnowledgeEntry, KnowledgeKind, PromptOrigin } from "@/types/knowledge";

export type KnowledgeView = "catalog" | "trace";

interface Props {
  locale: Locale;
  initial: KnowledgeView;
  result: PromptResult | null;
  edited: boolean;
  onClose: () => void;
}

const categories: Record<KnowledgeKind, Bilingual> = {
  case: { zh: "案例", en: "Cases" }, studio: { zh: "事务所预设", en: "Studio presets" },
  camera: { zh: "镜头", en: "Camera" }, film: { zh: "影视风格", en: "Film styles" }, imaging: { zh: "胶片与滤镜", en: "Imaging" }
};
const originLabels: Record<PromptOrigin, Bilingual> = {
  user: { zh: "用户输入或选择", en: "User input or selection" },
  reference: { zh: "已选参考图要素", en: "Selected reference detail" },
  preset: { zh: "已选预设", en: "Selected preset" },
  case: { zh: "本地案例规则", en: "Local case rule" },
  model: { zh: "模型整理或补充", en: "Model-authored or elaborated" },
  rule: { zh: "工作台规则", en: "Workspace rule" }
};
const entriesById = new Map(knowledgeEntries.map(entry => [entry.id, entry]));

function EntryDetails({ item, locale }: { item: KnowledgeEntry; locale: Locale }) {
  const zh = locale === "zh";
  const join = (values: Bilingual[]) => values.map(item => item[locale]).join(zh ? "、" : ", ");
  return <article className="studio-knowledge-detail" aria-label={item.title[locale]}>
    <div className="studio-row studio-wrap">
      <h3>{item.title[locale]}</h3>
      <span className="studio-knowledge-badge">{verificationLabels[item.verification.status][locale]}</span>
    </div>
    <dl>
      <dt>{zh ? "来源" : "Source"}</dt>
      <dd>{item.source.url ? <a href={item.source.url} target="_blank" rel="noopener noreferrer">{item.source.label[locale]} ↗</a>
        : item.source.label[locale]}{item.source.record && <span className="studio-muted"> · {item.source.record}</span>}</dd>
      <dt>{zh ? "适用任务" : "Applicable tasks"}</dt><dd>{join(item.tasks)}</dd>
      <dt>{zh ? "可改维度" : "Editable dimensions"}</dt><dd>{join(item.dimensions)}</dd>
      <dt>{zh ? "冲突规则" : "Conflict rule"}</dt><dd>{item.conflicts[locale]}</dd>
      <dt>{zh ? "验证状态" : "Verification"}</dt><dd>{item.verification.note[locale]}</dd>
    </dl>
    <section className="studio-knowledge-example" aria-label={zh ? "对照样例" : "Comparison example"}>
      <h4>{zh ? "对照样例" : "Comparison example"}</h4>
      <div>
        <p><strong>{zh ? "原始需求" : "Before"}</strong>{item.example.before[locale]}</p>
        <p><strong>{zh ? "应用后的提示词片段" : "After applying"}</strong>{item.example.after[locale]}</p>
      </div>
    </section>
  </article>;
}

export function StudioKnowledge({ locale, initial, result, edited, onClose }: Props) {
  const zh = locale === "zh";
  const dialog = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<KnowledgeView>(initial);
  const [category, setCategory] = useState<KnowledgeKind | "all">("all");
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState("");
  const trace = result?.trace;
  const relevantEntries = knowledgeEntries.filter(entry => {
    const text = [entry.id, entry.title.zh, entry.title.en, entry.source.label.zh, entry.source.label.en,
      ...entry.tasks.map(task => task[locale])].join(" ").toLowerCase();
    return (category === "all" || entry.kind === category) && text.includes(query.trim().toLowerCase());
  });
  const item = relevantEntries.find(entry => entry.id === chosen) ?? relevantEntries[0];

  useEffect(() => { dialog.current?.showModal(); }, []);

  function openEntry(id: string) {
    setCategory(entriesById.get(id)?.kind ?? "all");
    setQuery("");
    setChosen(id);
    setView("catalog");
  }

  return <dialog ref={dialog} onClose={onClose} className="studio-dialog studio-knowledge-dialog" aria-labelledby="studio-knowledge-title">
    <header className="studio-row studio-tool-head">
      <div><h2 id="studio-knowledge-title">{zh ? "知识库与生成依据" : "Knowledge and prompt sources"}</h2>
        <p className="studio-muted">{zh
          ? "查看筛选后的规则，或核对成稿中的文字来自哪里。"
          : "Review curated rules or trace where each part of the generated prompt came from."}</p></div>
      <button className="studio-button" onClick={onClose}>{zh ? "关闭" : "Close"}</button>
    </header>
    <div className="studio-inline studio-knowledge-tabs" aria-label={zh ? "知识库视图" : "Knowledge views"}>
      <button className="studio-button" aria-pressed={view === "catalog"} onClick={() => setView("catalog")}>
        {zh ? "知识库条目" : "Knowledge entries"}</button>
      <button className="studio-button" aria-pressed={view === "trace"} onClick={() => setView("trace")}>
        {zh ? "本次成稿" : "Generated prompt"}</button>
    </div>
    {view === "catalog" ? <>
      <div className="studio-row studio-library-filters">
        <label className="studio-inline">{zh ? "类别" : "Category"}<select value={category}
          onChange={event => setCategory(event.target.value as KnowledgeKind | "all")}>
          <option value="all">{zh ? "全部" : "All"}</option>
          {Object.entries(categories).map(([key, name]) => <option key={key} value={key}>{name[locale]}</option>)}
        </select></label>
        <input type="search" value={query} aria-label={zh ? "搜索知识库" : "Search knowledge entries"}
          placeholder={zh ? "搜索名称、任务或编号" : "Search name, task, or ID"} onChange={event => setQuery(event.target.value)} />
      </div>
      <div className="studio-knowledge-grid">
        <nav className="studio-knowledge-list" aria-label={zh ? "知识库条目列表" : "Knowledge entry list"}>
          {relevantEntries.map(entry => <button key={entry.id} aria-pressed={entry.id === item?.id}
            onClick={() => setChosen(entry.id)}><span>{entry.title[locale]}</span><small>{categories[entry.kind][locale]}</small></button>)}
          {!relevantEntries.length && <p className="studio-muted">{zh ? "没有匹配的条目。" : "No entries match."}</p>}
        </nav>
        {item && <EntryDetails item={item} locale={locale} />}
      </div>
    </> : <section className="studio-knowledge-trace" aria-label={zh ? "成稿分段追溯" : "Prompt section trace"}>
      {!trace?.entries.length ? <p className="studio-muted">{zh
        ? "请生成或更新一次提示词，以记录来源。旧稿没有逐段的历史来源。"
        : "Generate or update the prompt to capture sources. Earlier drafts do not have a per-section trace."}</p> : <>
        <p className="studio-muted">{edited ? (zh ? "以下依据对应上一次成稿。当前输入已变化。" : "This trace belongs to the last generated prompt. The inputs have changed.")
          : (zh ? "以下为当前成稿的实际片段与来源。" : "The excerpts below come from the current generated prompt.")}</p>
        {trace.contextCaseIds.length > 0 && <div className="studio-knowledge-context">
          <h4>{zh ? "模型参考的案例组织规则" : "Case structure provided to the model"}</h4>
          <div className="studio-inline studio-wrap">{trace.contextCaseIds.map(id => <button key={id} className="studio-button"
            onClick={() => openEntry(id)}>{entriesById.get(id)?.title[locale] ?? id} ↗</button>)}</div>
          <p className="studio-muted">{zh ? "这些条目用于提供组织规则。实际写入的案例规则在下方逐段标注。"
            : "These entries supply organizing guidance. Case rules actually included in the prompt are marked below."}</p>
        </div>}
        {!!trace.exclusions?.length && <details className="studio-knowledge-section">
          <summary>{zh ? "因冲突未采用" : "Omitted because of conflicts"} <small>{trace.exclusions.length}</small></summary>
          {trace.exclusions.map((item, index) => <article key={index}>
            <strong>{item.label[locale]}</strong>
            <p>{item.reason[locale]}</p>
            {item.entryId && <button className="studio-link" onClick={() => openEntry(item.entryId!)}>
              {zh ? "查看条目 ↗" : "View entry ↗"}</button>}
          </article>)}
        </details>}
        {(Object.keys(sectionTitles) as (keyof typeof sectionTitles)[]).map(section => {
          const lines = trace.entries.filter(line => line.section === section);
          if (!lines.length) return null;
          return <details key={section} className="studio-knowledge-section">
            <summary>{sectionTitles[section][locale]} <small>{lines.length}</small></summary>
            {lines.map((line, index) => {
              const linked = line.entryId && entriesById.get(line.entryId);
              return <article key={index}>
                <div className="studio-row studio-wrap">
                  <span className="studio-knowledge-badge">{originLabels[line.origin][locale]}</span>
                  {linked ? <button className="studio-link" onClick={() => openEntry(linked.id)}>
                    {linked.title[locale]} ↗</button>
                    : line.label && <span className="studio-muted">{line.label[locale]}</span>}
                </div>
                <p>{line.text[locale]}</p>
              </article>;
            })}
          </details>;
        })}
      </>}
    </section>}
  </dialog>;
}
