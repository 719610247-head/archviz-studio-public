"use client";

import { imagingPresets } from "@/data/imagingPresets";
import { styleDimensionLabels } from "@/data/cinematicStyles";
import { imagingTreatment } from "@/lib/cinematicTreatment";
import type { ImagingSelection, Locale, PromptInput } from "@/types/workbench";

export interface StudioImagingProps {
  locale: Locale;
  input: Pick<PromptInput, "brief" | "notes" | "references" | "controls" | "camera">;
  value: ImagingSelection;
  onChange: (value: ImagingSelection) => void;
}

export function StudioImaging({ locale, input, value, onChange }: StudioImagingProps) {
  const zh = locale === "zh";
  const applied = imagingTreatment({ ...input, imaging: value });
  const groups = {
    base: zh ? "胶片与机型色彩" : "Film and camera color",
    filter: zh ? "光学滤镜" : "Optical filter"
  };

  return <div className="studio-imaging">
    <div>
      {(["base", "filter"] as const).map(group => <fieldset key={group} className="studio-imaging-group">
        <legend>{groups[group]}</legend>
        <div className="studio-imaging-options">
          <label className="studio-imaging-item studio-imaging-none">
            <input type="radio" name={"imaging-" + group} checked={!value[group]}
              onChange={() => onChange({ ...value, [group]: undefined })} />
            <span>{group === "base" ? (zh ? "不指定成像来源" : "No base look") : (zh ? "不加滤镜" : "No filter")}</span>
          </label>
          {imagingPresets.filter(preset => preset.group === group).map(preset => <label className="studio-imaging-item" key={preset.id}>
            <input type="radio" name={"imaging-" + group} checked={value[group] === preset.id}
              onChange={() => onChange({ ...value, [group]: preset.id })} />
            <span><strong>{preset.name}</strong><small>{preset.category[locale]}</small></span>
          </label>)}
        </div>
      </fieldset>)}
    </div>
    <section className="studio-film-details studio-imaging-details" aria-label={zh ? "成像预设效果" : "Selected imaging qualities"}>
      <h3>{zh ? "写入提示词的效果" : "Qualities added to the prompt"}</h3>
      <p className="studio-muted">{zh ? "每组选一项。预设用于描述成像效果，机位和焦距由专业镜头控制。"
        : "Choose one per group. These presets describe image character. Camera studio controls viewpoint and focal length."}</p>
      {applied.map(({ item, active, blocked }) => <article key={item.id} className="studio-imaging-effect">
        <div className="studio-row studio-wrap">
          <strong>{item.name}</strong>
          <a href={item.source} target="_blank" rel="noopener noreferrer">{zh ? "官方资料 ↗" : "Official source ↗"}</a>
        </div>
        <p>{item.description[locale]}</p>
        {active.map(({ key, instruction }) => <p className="studio-muted" key={key}>{instruction[locale]}</p>)}
        {blocked.length > 0 && <p className="studio-muted">{zh ? "优先保留已明确指定的 " : "Your explicit directions take priority for "}
          {blocked.map(key => styleDimensionLabels[key][locale]).join(zh ? "、" : ", ")}{zh ? "。" : "."}</p>}
      </article>)}
    </section>
  </div>;
}
