"use client";

import {Thumb} from "./VisualLibrary";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArchitecturalStroke, pavilionImage } from "@/components/ArchitecturalStroke";
import { StudioIcon } from "@/components/StudioIcon";
import Link from "next/link";
import dynamic from "next/dynamic";
import { publicEdition } from "@/lib/edition";
import { PublicGuide } from "@/components/PublicGuide";
import type { KnowledgeView } from "@/components/StudioKnowledge";
import { StudioChannels } from "@/components/StudioChannels";
import { ReferenceDirections } from "@/components/ReferenceDirections";
import { compileReference, purposesOf, referenceElements, referencePurposes } from "@/lib/referencePurpose";
import { contradictsBrief } from "@/lib/promptConflicts";
import { inferScene } from "@/lib/generationIntent";
import { StudioReferenceAnalysis } from "@/components/StudioReferenceAnalysis";
import { referenceSectionFor } from "@/data/referenceSections";
import { StudioCinema } from "@/components/StudioCinema";
import { cameraInstruction, hasViewDescription, validateCameraSettings } from "@/lib/camera";
import { cinematicTreatment, conflictingReferences, eligibleReferences } from "@/lib/cinematicTreatment";
import { resolveCinematicStyle } from "@/data/cinematicStyles";
import { imagingPresets } from "@/data/imagingPresets";
import type { CameraSettings } from "@/types/camera";
import { StudioInspiration } from "@/components/StudioInspiration";
import { exampleChannels, exampleOriginal, exampleReferences } from "@/data/studioExamples";
import type { ChannelImage, ReferenceImage, StudioImage } from "@/data/studioExamples";
import { resolveInspiration } from "@/data/inspiration";
import { loadStudioImage, prepareReference } from "@/lib/studioImages";
import { studioRequest } from "@/lib/studioRequest";
import { studioSettings } from "@/lib/studioSettingsRequest";
import type { StudioConnectionInfo } from "@/types/studioConnection";
import { loadStudioDraft, saveStudioDraft } from "@/lib/studioDraft";
import type { StudioDraft } from "@/lib/studioDraft";
import { buildLocalPrompt, sampleBrief, sceneLabels } from "@/lib/workbenchPrompt";
import type { CinematicSelection, ImagingSelection, Locale, PromptInput, PromptResult, ReferenceStatusMap, VisualElement } from "@/types/workbench";

const StudioCamera = dynamic(() => import("@/components/StudioCamera").then(module => module.StudioCamera), { ssr: false });
const StudioKnowledge = dynamic(() => import("@/components/StudioKnowledge").then(module => module.StudioKnowledge), { ssr: false });
const StudioConnection = dynamic(() => import("@/components/StudioConnection").then(module => module.StudioConnection), { ssr: false });

const imageTypes = "image/png,image/jpeg,image/webp";
const maxFileSize = 20 * 1024 * 1024;

export function StudioWorkbench() {
  const [locale, setLocale] = useState<Locale>("zh");
  const zh = locale === "zh";
  const [brief, setBrief] = useState("");
  const [sceneChoice, setSceneChoice] = useState<"auto"|PromptInput["scene"]>("auto");
  const [notes, setNotes] = useState("");
  const [original, setOriginal] = useState<StudioImage | null>(null);
  const [references, setReferences] = useState<ReferenceImage[]>([]);
  const [referenceId, setReferenceId] = useState("");
  const [channels, setChannels] = useState<ChannelImage[]>([]);
  const [channelId, setChannelId] = useState("");
  const [channelOpen, setChannelOpen] = useState(false);
  const [channelBodyMounted, setChannelBodyMounted] = useState(false);
  useEffect(() => {
    if (channelOpen) { setChannelBodyMounted(true); return; }
    const timeout = window.setTimeout(() => setChannelBodyMounted(false), 300);
    return () => window.clearTimeout(timeout);
  }, [channelOpen]);
  const [channelRegions, setChannelRegions] = useState<Record<string, string>>({});
  const [storageReady, setStorageReady] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saving" | "saved" | "unavailable">("saving");
  const initialSave = useRef(true);
  const resetCount = useRef(0);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [inspiration, setInspiration] = useState<string[]>([]);
  const [guideOpen,setGuideOpen]=useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [knowledgeView, setKnowledgeView] = useState<KnowledgeView | null>(null);
  const [connectionOpen, setConnectionOpen] = useState(false);
  const [connection, setConnection] = useState<StudioConnectionInfo | null>(null);
  const [cameraOpen, setCameraOpen] = useState<"normal" | "reframe" | null>(null);
  const [cinemaOpen, setCinemaOpen] = useState<"film" | "imaging" | null>(null);
  const [camera, setCamera] = useState<CameraSettings>();
  const [cameraReference, setCameraReference] = useState<Blob>();
  const [referenceUrl, setReferenceUrl] = useState("");
  useEffect(() => {
    if (!cameraReference) { setReferenceUrl(""); return; }
    const url = URL.createObjectURL(cameraReference);
    setReferenceUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [cameraReference]);
  const [reframeOriginal, setReframeOriginal] = useState(false);
  const [cinematic, setCinematic] = useState<CinematicSelection>();
  const [imaging, setImaging] = useState<ImagingSelection>();
  const [result, setResult] = useState<PromptResult | null>(null);
  const [resultInspiration, setResultInspiration] = useState<string[]>([]);
  const [outputLanguage, setOutputLanguage] = useState<Locale>("en");
  const [generation, setGeneration] = useState(false);
  const [edited, setEdited] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [analysisBusyId, setAnalysisBusyId] = useState("");
  const [analysisErrors, setAnalysisErrors] = useState<Record<string, string>>({});
  const [pendingImports, setPendingImports] = useState(0);
  const [importedCount, setImportedCount] = useState(0);
  const [fileFeedback, setFileFeedback] = useState(false);
  const previewImage = useRef<HTMLImageElement>(null);
  const originalFile = useRef<HTMLInputElement>(null);
  const referenceFiles = useRef<HTMLInputElement>(null);
  const output = useRef<HTMLTextAreaElement>(null);
  const objectUrls = useRef(new Set<string>());
  const promptRequest = useRef<AbortController | null>(null);
  const imageRequest = useRef<AbortController | null>(null);
  const revision = useRef(0);
  const scene=sceneChoice==="auto"?inferScene(brief,original?.name,resolveInspiration(inspiration).find(i=>i.scene)?.scene):sceneChoice;
  const activeReference = references.find(item => item.id === referenceId) ?? references[0];

  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      urls.forEach(url => URL.revokeObjectURL(url));
      promptRequest.current?.abort();
      imageRequest.current?.abort();
    };
  }, []);

  useEffect(() => {
    try {
      const last = localStorage.getItem(publicEdition ? "archviz-public-locale" : "archviz-studio-locale");
      if (last === "zh" || last === "en") setLocale(last);
    } catch { /* The language switch also works without local storage. */ }
  }, []);

  useEffect(() => {
    let active = true;
    loadStudioDraft().then(stored => {
      if (!active) return;
      if (stored) {
        function restore<T extends StudioImage>(image: T): T | null {
          if (image.url) return image;
          if (!image.file) return null;
          const url = URL.createObjectURL(image.file);
          objectUrls.current.add(url);
          return { ...image, url };
        }
        setBrief(stored.brief);
        setNotes(stored.notes);
        setSceneChoice(stored.sceneChoice ?? stored.scene ?? "auto");
        setOriginal(stored.original ? restore(stored.original) : null);
        setReferences(stored.references.flatMap(image => { const asset = restore(image); return asset ? [asset] : []; }));
        setReferenceId(stored.referenceId);
        setChannels(stored.channels.flatMap(image => { const asset = restore(image); return asset ? [asset] : []; }));
        setChannelId(stored.channelId);
        setChannelOpen(stored.channelOpen);
        setChannelRegions(stored.channelRegions ?? {});
        setSelections(stored.selections);
        setInspiration(stored.inspiration);
        setCamera(validateCameraSettings(stored.camera));
        setCameraReference(stored.cameraReference);
        setReframeOriginal(stored.reframeOriginal ?? false);
        setCinematic(stored.cinematic);
        setImaging(stored.imaging);
        setResult(stored.result);
        setResultInspiration(stored.resultInspiration ?? []);
        setOutputLanguage(stored.outputLanguage);
        setEdited(stored.edited);
      }
      setSaveStatus("saved");
    }).catch(() => {
      if (active) setSaveStatus("unavailable");
    }).finally(() => {
      if (active) setStorageReady(true);
    });
    return () => { active = false; };
  }, []);

  const draft = useMemo<StudioDraft>(() => ({
    brief, scene, sceneChoice, notes, original, references, referenceId, channels, channelId, channelOpen, channelRegions,
    selections, inspiration, camera, cameraReference, reframeOriginal, cinematic, imaging, result, resultInspiration, outputLanguage, edited
  }), [
    brief, scene, sceneChoice, notes, original, references, referenceId, channels, channelId, channelOpen, channelRegions,
    selections, inspiration, camera, cameraReference, reframeOriginal, cinematic, imaging, result, resultInspiration, outputLanguage, edited
  ]);

  useEffect(() => {
    if (!storageReady) return;
    if (initialSave.current) {
      initialSave.current = false;
      return;
    }
    let active = true;
    setSaveStatus("saving");
    saveStudioDraft(draft).then(() => {
      if (active) setSaveStatus("saved");
    })
      .catch(() => { if (active) setSaveStatus("unavailable"); });
    return () => { active = false; };
  }, [draft, storageReady]);

  useEffect(() => { document.documentElement.lang = zh ? "zh-CN" : "en"; }, [zh]);

  useEffect(() => {
    let mounted = true;
    studioSettings<StudioConnectionInfo>().then(value => {
      if (mounted) setConnection(current => current ?? value);
    }).catch(() => { /* The local composer remains available offline. */ });
    return () => { mounted = false; };
  }, []);

  function switchLocale(value: Locale) {
    setLocale(value);
    setFeedback("");
    try { localStorage.setItem(publicEdition ? "archviz-public-locale" : "archviz-studio-locale", value); } catch { /* Optional preference. */ }
  }

  function markEdited() {
    revision.current++;
    setEdited(true);
    setCopied(false);
    setFeedback("");
  }

  function release(image: StudioImage | null | undefined) {
    if (image && objectUrls.current.delete(image.url)) URL.revokeObjectURL(image.url);
  }

  async function importFiles(files: FileList | null, kind: "original" | "reference" | "channel", channelType: ChannelImage["type"] = "material") {
    const epoch = resetCount.current;
    const incoming = files ? Array.from(files) : [];
    if (!incoming.length) return;
    setPendingImports(count => count + 1);
    setImportedCount(0);
    setFileFeedback(false);
    const assets = (await Promise.all(incoming.map(async file => {
      if (!imageTypes.split(",").includes(file.type) || file.size > maxFileSize) return null;
      const url = URL.createObjectURL(file);
      try {
        const decoded=await loadStudioImage(url);
        objectUrls.current.add(url);
        return { id: crypto.randomUUID(), name: file.name, url, file, width:decoded.naturalWidth,height:decoded.naturalHeight } as StudioImage;
      } catch {
        URL.revokeObjectURL(url);
        return null;
      }
    }))).filter((item): item is StudioImage => item !== null);
    if (resetCount.current !== epoch) {
      assets.forEach(release);
      return;
    }
    setPendingImports(count => count - 1);
    setImportedCount(kind === "original" ? Math.min(1, assets.length) : assets.length);
    if (assets.length !== incoming.length) setFileFeedback(true);
    if (!assets.length) return;
    markEdited();
    if (kind === "original") {
      release(original);
      assets.slice(1).forEach(release);
      setOriginal(assets[0]);
    } else if (kind === "reference") {
      setReferences(items => [...items, ...assets.map(asset=>({...asset,purposes:[]}))]);
      setReferenceId(assets[0].id);
    } else {
      setChannels(items => [...items, ...assets.map(asset => ({
        ...asset, type: channelType, regions: []
      }))]);
      setChannelId(assets[0].id);
    }
  }

  const addStudy:import("./VisualLibrary").AddStudy=(asset,purpose)=>{
    const id=crypto.randomUUID();
    setReferences(items=>[...items,{id,name:asset.title[locale==="zh"?0:1]+" · "+asset.assetId,url:asset.fullImage,purposes:[purpose]}]);
    setReferenceId(id);
    setLibraryOpen(false);
    markEdited();
  };

  function loadExample(index=0) {
    if (!brief.trim()) setBrief(sampleBrief[locale]);
    if(publicEdition && index!==0){
      setBrief(index===1?(zh?"室内展厅，自然侧光与暖灰墙面。":"Interior gallery with soft side light and warm gray walls."):(zh?"等轴测白模，表现建筑体量和场地关系。":"Isometric massing diagram showing the building and site."));
      setSceneChoice(index===1?"interior":"diagram");
      setOriginal({...exampleOriginal,id:"public-demo-"+index,url:index===1?"/demos/interior.svg":"/demos/massing.svg"});
      setChannelId("");
      setCamera(undefined);
      if(index===2)setCameraOpen("normal");
      markEdited();return;
    }
    if (!original) setOriginal(exampleOriginal);
    setReferences(items => [...items, ...exampleReferences.filter(example => !items.some(item => item.id === example.id))]);
    setReferenceId(exampleReferences[0].id);
    if (!original || original.id === exampleOriginal.id) {
      const examples = exampleChannels(locale);
      setChannels(items => [...items, ...examples.filter(example => !items.some(item => item.id === example.id))]);
      setChannelId(examples[0].id);
    }
    markEdited();
  }

  function resetDraft() {
    const approved = window.confirm(zh
      ? "清空当前草稿、导入图片和提示词？"
      : "Clear the current draft, imported images, and prompt?");
    if (!approved) return;
    resetCount.current++;
    setPendingImports(0); setImportedCount(0);
    promptRequest.current?.abort();
    imageRequest.current?.abort();
    [original, ...references, ...channels].forEach(release);
    setBrief(""); setNotes(""); setSceneChoice("auto");
    setOriginal(null); setReferences([]); setReferenceId("");
    setChannels([]); setChannelId(""); setChannelOpen(false); setChannelRegions({});
    setSelections({}); setInspiration([]); setCamera(undefined); setCameraReference(undefined); setReframeOriginal(false);
    setCinematic(undefined); setImaging(undefined); setResult(null); setResultInspiration([]);
    setOutputLanguage("en"); setGeneration(false); setAnalysisBusyId(""); setAnalysisErrors({});
    setFileFeedback(false);
    markEdited();
    setEdited(false);
  }

  function removeReference(id: string) {
    if (analysisBusyId === id) {
      imageRequest.current?.abort();
      setAnalysisBusyId("");
    }
    release(references.find(item => item.id === id));
    setAnalysisErrors(current=>Object.fromEntries(Object.entries(current).filter(([k])=>k!==id)));
    setReferences(items => items.filter(item => item.id !== id));
    setSelections(current => Object.fromEntries(Object.entries(current).filter(([key]) => key !== id)));
    markEdited();
  }

  function toggleElement(imageId: string, elementId: string) {
    setSelections(current => {
      const ids = current[imageId] ?? [];
      return { ...current, [imageId]: ids.includes(elementId) ? ids.filter(id => id !== elementId) : [...ids, elementId] };
    });
    markEdited();
  }

  function toggleInspiration(id: string) {
    setInspiration(current => {
      const canonical = resolveInspiration(current).map(item => item.id);
      return canonical.includes(id) ? canonical.filter(value => value !== id) : [...canonical, id];
    });

    markEdited();
  }

  async function analyze(reference: ReferenceImage, refresh=false, isOriginal=false) {
    imageRequest.current?.abort();
    const controller = new AbortController();
    imageRequest.current = controller;
    setAnalysisBusyId(reference.id);
    setAnalysisErrors(current => ({ ...current, [reference.id]: "" }));
    try {
      const response = await studioRequest<{ elements: VisualElement[]; groupStatus: ReferenceStatusMap }>({
        action: "analyze", refresh, purposes:isOriginal ? undefined : purposesOf(reference), image: await prepareReference(reference.url), brief:isOriginal ? "观察原图中可见的建筑身份和需要保留的特征。"+brief : "仅分析这些用途："+purposesOf(reference).map(p=>referencePurposes[p].zh).join("、")+"。\n"+brief
      }, controller.signal);
      if (controller.signal.aborted) return;
      if(isOriginal){
        setOriginal(item=>item?.id===reference.id?{...item,observations:response.elements}:item);
        return;
      }
      if(JSON.stringify(response.elements)===JSON.stringify(reference.elements))return;
      setReferences(current => current.map(item => item.id === reference.id ? { ...item, sample:false, elements: response.elements, edits:Object.fromEntries(Object.entries(item.edits??{}).filter(([id])=>id.startsWith("manual-"))), groupStatus: response.groupStatus } : item));
      setSelections(current => ({ ...current, [reference.id]: (current[reference.id]??[]).filter(id=>id.startsWith("manual-")) }));
      markEdited();
    } catch (error) {
      if (!controller.signal.aborted) {
        setAnalysisErrors(current => ({
          ...current, [reference.id]: error instanceof Error ? error.message : "vision-failed"
        }));
      }
    } finally {
      if (!controller.signal.aborted) setAnalysisBusyId("");
    }
  }

  function updateReference(id:string,patch:Partial<ReferenceImage>){
    setReferences(items=>items.map(item=>item.id===id?{...item,...patch}:item));markEdited();
  }
  const adopted = references.filter(r=>r.included!==false).flatMap(reference => referenceElements(reference)
    .filter(element => selections[reference.id]?.includes(element.id))
    .map(element => ({ reference, element })));

  const adoptedInspiration = resolveInspiration(inspiration);
  const appliedDirections = adoptedInspiration.filter(item => !item.scene || item.scene === scene);
  const input: PromptInput = {
    brief, scene, notes, camera, cinematic, imaging, original: Boolean(original),
    reframeOriginal: Boolean(original && camera && reframeOriginal),
    references: adopted.flatMap(({ element, reference }) => {
      const compiled=compileReference(element);
      return compiled ? [{...compiled,sourceName:reference.name,sourceId:reference.id}] : [];
    }),
    inspiration: appliedDirections.map(item => ({ ...item.instruction, presetId: item.id })),
    controls: channels.filter(c=>!original || !c.baseId || c.baseId===original.id).flatMap(channel => channel.regions
      .filter(region => region.confirmed!==false && region.instruction.trim() && (!(channel.type === "depth" || channel.type === "line") || !region.color)).map(region => {
        const spatial=original && channel.baseId===original.id && !reframeOriginal;
        const patch=!reframeOriginal && region.seed!==undefined && channel.width ? " @ "+Math.round((region.seed%channel.width)*100/channel.width)+"% x "+Math.round(Math.floor(region.seed/channel.width)*100/(channel.height??1))+"%" : "";
        return {source:channel.name,region:(region.action==="preserve"?"保留 / Preserve · ":"")+region.name+patch,
          color:region.color,instruction:region.instruction,kind:spatial?channel.type:undefined};
      }))

  };
  const suppressedReferenceCount = input.references.length - eligibleReferences(input).length;
  const treatment = cinematicTreatment(input);
  const selectedStyle = resolveCinematicStyle(cinematic?.id);
  const imagingNames = imagingPresets.filter(item => item.id === imaging?.[item.group])
    .map(item => item.name);
  const explicitView = [brief, notes].filter(hasViewDescription).join("\n");
  const referenceView = input.references.filter(item =>
    /镜头|机位|视角|透视|构图|camera|lens|viewpoint|perspective|composition/i.test(item.category.zh + " " + item.category.en)
  ).map(item => item.instruction[locale]).join("\n");
  const cameraBrief = explicitView || referenceView || brief;

  const creativeText=brief+" "+notes;
  const preserveView=/(保留|保持|锁定|维持)[^。；.!?]{0,24}(原图视角|原有构图|人视构图|原始构图|像素位置|原图构图|原构图)|(?:preserve|keep|retain)[^.!?]{0,50}(?:original|eye-level) (?:composition|viewpoint)/i.test(creativeText);
  const statedFocal=creativeText.match(/(\d+(?:\.\d+)?)\s*mm\b/i);
  const lensConflict=!!(camera?.shot && camera.projection==="perspective" && statedFocal && Math.abs(Number(statedFocal[1])-camera.shot.view.focal)>1);
  const view=camera?.shot?.view;
  const angleConflict=view && (/鸟瞰|bird.s.eye/i.test(creativeText) && view.pitch> -20 || /仰视|仰拍|upward tilt|looking up/i.test(creativeText)&&view.pitch< -2);
  const disputed = [...eligibleReferences(input).map(r=>({name:r.sourceName, text:r.instruction.zh+" "+r.instruction.en})),
    ...input.controls.map(c=>({name:c.region,text:c.instruction}))].find(d=>contradictsBrief(creativeText,d.text));
  const refConflict=conflictingReferences(input);
  const conflict=!!refConflict || !!disputed || (input.reframeOriginal && preserveView) || lensConflict || angleConflict;
  async function generate() {
    if (!brief.trim() || generation || conflict) return;
    const snapshot = revision.current;
    const controller = new AbortController();
    promptRequest.current?.abort();
    promptRequest.current = controller;
    setGeneration(true);
    setCopied(false);
    setFeedback("");
    let response: PromptResult;
    try {
      response = await studioRequest<PromptResult>({ action: "generate", ...input }, controller.signal);
    } catch {
      response = buildLocalPrompt(input);
    }
    if (controller.signal.aborted) return;
    setResult(response);
    if (response.source === "local" && connection?.textModel) {
      setFeedback(zh ? "已用本地案例结构成稿。可在 AI 连接中检查模型。" : "Drafted from local case templates. Check the model in AI connection.");
    }
    setResultInspiration(appliedDirections.map(item => item.id));
    setGeneration(false);
    setEdited(snapshot !== revision.current);
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result[outputLanguage]);
      setCopied(true);
    } catch {
      output.current?.focus();
      output.current?.select();
      setFeedback(zh ? "已选中全文，可使用 Ctrl+C 或 ⌘C。" : "The prompt is selected. Press Ctrl+C or ⌘C to copy.");
    }
  }

  const analysisError = activeReference && analysisErrors[activeReference.id];
  const activeItems = activeReference && referenceElements(activeReference);
  const missingTranslations = result?.translationPending.includes(outputLanguage);

  const connectionLabel = !connection ? (zh ? "状态未知" : "Unknown")
    : connection.textModel ? (zh ? "已配置" : "Configured") : (zh ? "本地" : "Local");

  return <div className="studio studio-home v21">
    <ArchitecturalStroke ready={storageReady} target={previewImage} locale={locale} />
    <header className="studio-header">
      <div className="studio-frame studio-row studio-wrap">
        <Link href="/" className="studio-wordmark"><StudioIcon name="brand" /> ArchViz Studio</Link>
        <nav className="studio-inline studio-wrap studio-header-nav" aria-label={zh ? "工作台导航" : "Workspace navigation"}>
          <button className="studio-link" onClick={() => setLibraryOpen(true)}>{publicEdition ? (zh?"示例案例":"Demos") : (zh?"灵感素材库":"Inspiration library")}</button>
          <button className="studio-link" onClick={() => publicEdition ? setGuideOpen(true) : setKnowledgeView("catalog")}>{publicEdition ? (zh?"使用指南":"Guide") : (zh?"知识库":"Knowledge")}</button>
          <button className="studio-connection-button" onClick={() => setConnectionOpen(true)}
            aria-label={(zh ? "AI 连接 · " : "AI connection · ") + connectionLabel}>
            <StudioIcon name="connection" />
            {zh ? "AI 连接" : "AI connection"}<small>{connectionLabel}</small>
          </button>
          <div className="studio-switch" aria-label={zh ? "界面语言" : "Interface language"}>
            <button aria-pressed={zh} onClick={() => switchLocale("zh")}>中文</button>
            <button aria-pressed={!zh} onClick={() => switchLocale("en")}>EN</button>
          </div>
        </nav>
      </div>
    </header>
    <main className="studio-frame studio-main">
      <h1 className="studio-hidden">{zh ? "建筑可视化提示词工作台" : "Architectural visualization workspace"}</h1>
      {!storageReady ? <div className="studio-workspace studio-loading" role="status" aria-live="polite">
        <section className="studio-pane">
          <h2>{zh ? "画面需求" : "Project brief"}</h2>
          <div className="studio-skeleton studio-skeleton-brief" aria-hidden="true" />
          <p className="studio-muted">{zh ? "正在打开工作台…" : "Opening the workspace…"}</p>
        </section>
        <section className="studio-pane studio-output">
          <h2>{zh ? "提示词" : "Prompt"}</h2>
          <div className="studio-skeleton studio-skeleton-result" aria-hidden="true" />
        </section>
      </div> : <div className="studio-workspace studio-workspace-ready">
        <section className="studio-pane" aria-labelledby="studio-input">
          <div className="studio-row"><h2 id="studio-input">{zh ? "画面需求" : "Project brief"}</h2>
            <div className="studio-inline studio-wrap">
              {saveStatus === "unavailable" && <span className="studio-muted" role="status">{zh
                ? "草稿保存失败，请保留此标签页。"
                : "The draft could not be saved. Keep this tab open."}</span>}
              <button className="studio-link" onClick={resetDraft}>{zh ? "重置草稿" : "Reset draft"}</button>
              <button className="studio-button studio-example-button" onClick={()=>loadExample()}><StudioIcon name="load" />{zh ? "载入示例" : "Load example"}</button>
            </div></div>
          <label className="studio-hidden" htmlFor="studio-brief">{zh ? "需求描述" : "Describe your visualization"}</label>
          <textarea className="studio-brief" id="studio-brief" rows={3} maxLength={4000} value={brief} onChange={event => {
            setBrief(event.target.value); markEdited();
          }} placeholder={zh ? "例如，为海边的美术馆做一张雨后效果图。保留人视构图，入口透出暖光。" : "For example, show a waterfront museum after rain, with an eye-level view and warm entrance light."} />
          <div className="studio-inline studio-wrap studio-options">
            <details className="studio-task"><summary>{zh?"生成任务":"Image task"} · {sceneChoice==="auto"?(zh?"自动":"Auto"):null} {sceneLabels[scene][locale]}</summary>
              <label>{zh?"任务覆盖":"Task override"} <select value={sceneChoice} onChange={e=>{setSceneChoice(e.target.value as typeof sceneChoice);markEdited();}}>
                <option value="auto">{zh?"自动识别":"Detect automatically"}</option>
                {Object.entries(sceneLabels).map(([key,label])=><option key={key} value={key}>{label[locale]}</option>)}</select></label></details>
            <details><summary>{zh ? "附加约束" : "Additional constraints"}</summary>
              <textarea aria-label={zh ? "附加约束" : "Additional constraints"} value={notes} rows={2} maxLength={1600}
                onChange={event => { setNotes(event.target.value); markEdited(); }}
                placeholder={zh ? "可填写材质、镜头或需要严格保留的内容。" : "Add material, camera, or preservation constraints."} /></details>
          </div>

          <div className="studio-inline studio-wrap studio-art-tools">
            <strong>{zh ? "细化条件" : "Refinements"}</strong>
            <button className="studio-button" aria-pressed={!!camera} onClick={() => setCameraOpen("normal")}>{referenceUrl?<img className="vl-mini" src={referenceUrl} alt=""/>:view?<Thumb locale={locale} id={view.mode}/>:<StudioIcon name="lens" />}
              {zh ? (camera ? "专业镜头 · 已锁定" : "专业镜头") : (camera ? "Camera · locked" : "Camera studio")}
            </button>
            <button className="studio-button" aria-pressed={!!cinematic} onClick={() => setCinemaOpen("film")}>{selectedStyle?<Thumb locale={locale} id={selectedStyle.id}/>:<StudioIcon name="film" />}
              {zh ? "影视风格" : "Cinematic treatment"}{selectedStyle ? " · " + selectedStyle.title[locale] : ""}
            </button>
            <button className="studio-button" aria-pressed={!!imaging} onClick={() => setCinemaOpen("imaging")}>{imaging?<Thumb locale={locale} id={imagingPresets.find(x=>x.id===imaging[x.group])?.id}/>:<StudioIcon name="filter" />}
              {zh ? "胶片与滤镜" : "Film and filters"}{imagingNames.length ? " · " + imagingNames.length : ""}
            </button>
          </div>
          {imagingNames.length > 0 && <p className="studio-muted studio-direction-summary">{imagingNames.join(" + ")}</p>}
          {camera && <p className="studio-muted studio-direction-summary">
            {input.reframeOriginal && (zh ? "图生图换视角 · " : "Image-to-image reframe · ")}{cameraInstruction(camera)[locale]}</p>}
          {camera && referenceUrl && <details className="camera-reference">
            <summary>{zh ? "白模取景参考图" : "White-box framing reference"}</summary>
            <img src={referenceUrl} alt={zh ? "已应用镜头的最终画幅" : "Final crop of the applied camera"} />
            <a className="studio-link" download="ArchViz-framing.png" href={referenceUrl}>{zh ? "保存 PNG" : "Save PNG"}</a>
          </details>}
          {(suppressedReferenceCount > 0 || treatment.blocked.length > 0) && <p className="studio-muted studio-direction-summary" role="status">
            {suppressedReferenceCount > 0 && (zh ? "已确认或明确描述的镜头优先，参考图的视角要素暂不采用。" : "The explicit camera takes priority over reference viewpoints.")}
            {treatment.blocked.length > 0 && (zh ? "已明确规定的维度优先，影视风格只补充其余维度。" : "Cinematic treatment only fills qualities without explicit directions.")}
          </p>}

          <section className="studio-images" aria-label={zh ? "图像输入" : "Image inputs"}>
            <h3>{zh ? "图像输入" : "Image inputs"}</h3>
            <input ref={originalFile} className="studio-hidden" aria-label={zh ? "导入原图" : "Import original"} type="file"
              accept={imageTypes} onChange={event => { void importFiles(event.target.files, "original"); event.currentTarget.value = ""; }} />
            <input ref={referenceFiles} className="studio-hidden" aria-label={zh ? "导入参考图" : "Import references"} type="file" multiple
              accept={imageTypes} onChange={event => { void importFiles(event.target.files, "reference"); event.currentTarget.value = ""; }} />
            <div className="studio-image-grid">
              <div className="studio-original">
                <div className="studio-row"><h4>{zh ? "原图" : "Original"}</h4>
                  {original && <button className="studio-link" onClick={() => { release(original); setOriginal(null); markEdited(); }}>
                    {zh ? "移除" : "Remove"}</button>}</div>
                {original ? <button className="studio-thumb" onClick={() => originalFile.current?.click()}>
                  <img src={original.url} alt="" /><span title={original.name}>{zh ? "更换原图" : "Replace original"}</span>
                </button> : <button className="studio-add" onClick={() => originalFile.current?.click()}>＋ {zh ? "项目底图" : "Project image"}</button>}
                {original && <details><summary>{zh?"原图观察":"Original image details"}</summary>
                  <button className="studio-link" disabled={analysisBusyId===original.id} onClick={()=>void analyze(original,!!original.observations,true)}>{analysisBusyId===original.id?(zh?"分析中…":"Analyzing…"):original.observations?(zh?"重新分析原图":"Reanalyze original"):(zh?"分析原图":"Analyze original")}</button>
                  {analysisErrors[original.id] && <p role="status">{zh?"原图分析失败":"Original analysis failed"} · {analysisErrors[original.id]}</p>}
                  {original.observations?.map(item=><p key={item.id}>{item.category[locale]} · {item.evidence[locale]}</p>)}
                </details>}
                {original && <button className="studio-link studio-reframe" onClick={() => setCameraOpen("reframe")}>
                  {zh ? "更换原图视角 ↗" : "Reframe original ↗"}</button>}
              </div>
              <div className="studio-reference">
                <h4>{zh ? "参考图" : "References"} <span className="studio-muted">{references.length || ""}</span></h4>
                <div className="studio-strip">
                  {references.map(item => <div key={item.id} className="studio-ref-thumb">
                    <button className="studio-thumb" aria-pressed={activeReference?.id===item.id} onClick={()=>setReferenceId(item.id)}>
                      <img src={item.url} alt=""/><span title={item.name}>{item.name}</span>
                      <small>{activeReference?.id===item.id?(zh?"查看中 · ":"Viewing · "):""}{adopted.some(a=>a.reference.id===item.id)?(zh?"已采用":"Included"):(zh?"未采用":"Not included")}</small></button>
                    <button className="studio-remove-ref" aria-label={(zh?"移除参考图 ":"Remove reference ")+item.name} onClick={()=>removeReference(item.id)}>×</button></div>)}
                  <button className="studio-add" onClick={() => referenceFiles.current?.click()}>＋ {zh ? "添加图片" : "Add images"}</button>
                </div>
              </div>
            </div>
            <p className="studio-import-status studio-muted" role="status">{pendingImports
              ? (zh ? "正在读取图片…" : "Reading images…")
              : importedCount ? (zh ? `已导入 ${importedCount} 张图片。` : `Imported: ${importedCount}.`) : ""}</p>
            {fileFeedback && <p className="studio-muted" role="status">{zh
              ? "部分文件无法读取。请选择 20 MB 以内的 PNG、JPEG 或 WebP。"
              : "Some files could not be read. Use PNG, JPEG, or WebP files up to 20 MB."}</p>}
            <details className="studio-channel-fold" open={channelOpen}>
            <summary className="studio-channel-entry" aria-controls="studio-channel-details"
              onClick={event => { event.preventDefault(); setChannelOpen(open => !open); }}>
              <span><strong>{zh ? "通道图" : "Channel maps"}</strong>
                <small>{zh ? "专业 · 点选色块控制材质、光影与局部区域" : "Advanced · Pick color regions to direct materials and lighting"}</small></span>
              <span>{channels.length > 0 ? (zh ? `${channels.length} 张 · ` : `${channels.length} maps · `) : ""}{channelOpen
                ? (zh ? "收起" : "Collapse") : (zh ? "展开" : "Expand")}</span>
            </summary>
            <div id="studio-channel-details">
              {(channelOpen || channelBodyMounted) && <StudioChannels brief={brief} reframe={!!input.reframeOriginal} locale={locale} original={original} images={channels} activeId={channelId}
                activeRegions={channelRegions} onSelect={setChannelId}
                onSelectRegion={(imageId, regionId) => setChannelRegions(current => ({ ...current, [imageId]: regionId }))}
                onAdd={(files, type) => void importFiles(files, "channel", type)}
                onRemove={id => {
                  release(channels.find(image => image.id === id));
                  setChannels(items => items.filter(image => image.id !== id));
                  setChannelRegions(items=>Object.fromEntries(Object.entries(items).filter(([key])=>key!==id)));
                  markEdited();
                }}
                onChange={(id, update) => {
                  setChannels(items => items.map(image => image.id === id ? update(image) : image));
                  markEdited();
                }} />}
            </div>
            </details>
          </section>

          <details className="studio-analysis">
            <summary>{zh ? "参考图分析" : "Reference analysis"}</summary>
            {activeReference ? <>
              <ReferenceDirections key={"directions-"+activeReference.id} locale={locale} image={activeReference} update={patch=>updateReference(activeReference.id,patch)} adopt={id=>toggleElement(activeReference.id,id)} />
              {activeReference.sample && <small>{zh?"示例预置分析":"Pre-labeled example"}</small>}
            <div className="studio-row studio-wrap">

              <div className="studio-inline">
                {<button className="studio-button" disabled={analysisBusyId === activeReference.id || !purposesOf(activeReference).length}
                  onClick={() => void analyze(activeReference)}>
                  {analysisBusyId === activeReference.id ? (zh ? "分析中…" : "Analyzing…") : (zh ? "分析参考图" : "Analyze image")}
                </button>}
                {activeReference.elements && <button className="studio-link" disabled={!!analysisBusyId || !purposesOf(activeReference).length} onClick={()=>void analyze(activeReference,true)}>{zh?"重新分析":"Reanalyze"}</button>}
              </div>
            </div>
            {analysisError && <p className="studio-muted" role="status">{analysisError === "vision-unconfigured"
              ? (zh ? "服务器尚未配置视觉模型。可以在本图填写手动参考要求。" : "A vision model is not configured. You can add a manual direction for this image.")
              : (zh ? "分析失败，可重试或手动描述。" : "Analysis failed. Retry or describe the details manually.") + " · " + analysisError}</p>}
            {!activeItems?.length && !analysisError && <p className="studio-muted">{zh
              ? "点击分析后，可在这里选择要写进提示词的要素。图片仅在主动分析时发送给视觉服务。"
              : "Analyze the image to select elements for the prompt. Images are sent to the vision service only when you request analysis."}</p>}
              {!!activeItems?.length && <StudioReferenceAnalysis key={"analysis-"+activeReference.id} locale={locale} elements={activeItems}
                statuses={activeReference.groupStatus} selected={selections[activeReference.id] ?? []}
                onEdit={(id,text)=>updateReference(activeReference.id,{edits:{...activeReference.edits,[id]:{zh:text,en:text}}})}
                onToggle={id=>toggleElement(activeReference.id,id)} />}
          </> : <p className="studio-muted">{zh?"添加参考图或载入示例后可选择画面要素。":"Add references or load an example to choose visual details."}</p>}
          </details>
          {adopted.length > 0 && <div className="studio-inline studio-wrap studio-selected">
            <span className="studio-muted">{zh ? "已选参考图要素" : "Selected reference details"}</span>
            {adopted.map(({ reference, element }) => <button className="studio-tag" key={reference.id + element.id}
              onClick={() => toggleElement(reference.id, element.id)}>{reference.name} · {element.category[locale]} ×</button>)}
          </div>}
          {adoptedInspiration.length > 0 && <section className="studio-selected studio-inspiration-directions" aria-label={zh ? "已选表现建议" : "Selected visual directions"}>
            <h3>{zh ? "已选表现建议" : "Selected visual directions"}</h3>
            {adoptedInspiration.map(item => <article key={item.id}>
              <div className="studio-row studio-wrap">
                <strong>{item.studio.name} · {item.label[locale]}</strong>
                <button className="studio-link" aria-label={zh ? "移除 " + item.label.zh : "Remove " + item.label.en}
                  onClick={() => toggleInspiration(item.id)}>{zh ? "移除" : "Remove"}</button>
              </div>
              <p>{item.instruction[locale]}</p>
              <span className="studio-muted">{item.scene && item.scene !== scene
                ? (zh ? `仅用于${sceneLabels[item.scene].zh}` : `Only for ${sceneLabels[item.scene].en}`)
                : resultInspiration.includes(item.id) && !edited
                  ? (zh ? "已写入右侧提示词" : "Included in the prompt")
                  : (zh ? "生成或更新后写入右侧" : "Added when you generate or update the prompt")}</span>
            </article>)}
          </section>}
          {conflict && <p role="status" className="studio-conflict">{refConflict?(zh?"已采纳的参考属性互相冲突，请取消其中一项。":"Adopted reference qualities conflict. Deselect one.") : disputed?(zh?`“${disputed.name}”的已采纳要求与画面需求冲突。请调整该要素或需求。`:`An adopted direction from ${disputed.name} conflicts with the brief. Edit the direction or brief.`):lensConflict || angleConflict?(zh?"需求中的焦距或观察方向与已锁定镜头不同。请调整需求或重新应用镜头。":"The brief and locked lens specify different framing. Edit the brief or apply the intended lens."):(zh?"需求要求保留原构图，同时已选择换视角。请修改需求，或在专业镜头中取消换视角。":"The brief preserves the old composition while reframing is enabled. Edit the brief or turn off reframing.")}</p>}
          <div className="studio-row studio-generate">
            <span className="studio-muted" role="status">{result && !generation ? (edited ? (zh ? "输入已更新" : "Inputs updated") : (zh ? "提示词已生成" : "Prompt ready")) : ""}</span>
            <button className="studio-primary" aria-busy={generation} disabled={!brief.trim() || generation || conflict} onClick={() => void generate()}>
              <StudioIcon name="generate" />{generation ? (zh ? "生成中…" : "Generating…") : (zh ? (result ? "更新提示词" : "生成提示词") : (result ? "Update prompt" : "Generate prompt"))}
            </button>
          </div>
        </section>

        <section className="studio-pane studio-output" aria-labelledby="studio-result">
          <div className="studio-row studio-output-head studio-wrap">
            <h2 id="studio-result">{zh ? "提示词" : "Prompt"}</h2>
            <div className="studio-inline">
              <div className="studio-switch" aria-label={zh ? "提示词语言" : "Prompt language"}>
                <button aria-pressed={outputLanguage === "en"} onClick={() => { setOutputLanguage("en"); setCopied(false); }}>EN</button>
                <button aria-pressed={outputLanguage === "zh"} onClick={() => { setOutputLanguage("zh"); setCopied(false); }}>中文</button>
              </div>
              {result && <button className="studio-button studio-trace-button" onClick={() => setKnowledgeView("trace")}>
                {zh ? "生成依据" : "Sources"}</button>}
              {result && <button className="studio-button" onClick={() => void copy()}>
                {copied ? (zh ? "已复制" : "Copied") : (zh ? "复制提示词" : "Copy prompt")}
              </button>}
            </div>
          </div>
          {result ? <>
            <p className="studio-muted">{result.source==="ai"?(zh?"AI 辅助生成":"AI-assisted prompt"):(zh?"本地案例生成":"Local case-based prompt")}</p>
            <textarea ref={output} className="studio-prompt" lang={outputLanguage === "zh" ? "zh-CN" : "en"}
              aria-label={zh ? "可复制提示词" : "Copy-ready prompt"} readOnly value={result[outputLanguage]} />
            <p className="studio-muted" role="status">{feedback || (missingTranslations
              ? (zh ? "本地模式保留了部分原文。配置 AI 模型后可完整翻译。" : "Local mode keeps some original wording. A model is required for full translation.")
              : "")}</p>
          </> : <div className="studio-empty">
            <figure className="studio-demo">
              <img ref={previewImage} src={pavilionImage} alt={publicEdition ? (zh?"公开展亭示意图":"Public pavilion illustration") : zh ? "滨水公共建筑效果图参考" : "Waterfront pavilion atmosphere reference"}
                onError={event => {
                  const image = event.currentTarget;
                  if (image.getAttribute("src") === pavilionImage) image.src = exampleOriginal.url;
                }} />
              <figcaption>
                <span className="studio-preview-label">{publicEdition ? (zh?"原创示意":"Original illustration") : zh ? "效果图参考" : "Atmosphere reference"}</span>
                <strong>{publicEdition ? (zh?"庭院展亭":"Courtyard pavilion") : zh ? "滨水公共建筑" : "Waterfront architecture"}</strong>

              </figcaption>
            </figure>
            <p className="studio-muted">{brief.trim()
              ? (zh ? "确认画面需求与已选要素后，生成提示词。" : "Review your brief and selected details, then generate a prompt.")
              : (zh ? "填写画面需求，或载入示例后生成提示词。" : "Describe your project or load the example to generate a prompt.")}</p>
          </div>}
        </section>
      </div>}
    </main>
    {cameraOpen && <StudioCamera locale={locale} brief={cameraBrief} locked={camera}
      original={original} initialReframe={Boolean(original && (cameraOpen === "reframe" || reframeOriginal))}
      onClose={() => setCameraOpen(null)} onApply={(value, reframe, reference) => {
        setCamera(value); setCameraReference(reference); setReframeOriginal(Boolean(value && reframe)); setCameraOpen(null); markEdited();
      }} />}
    {cinemaOpen && <StudioCinema locale={locale} input={input} applied={cinematic} imaging={imaging}
      entry={cinemaOpen} onClose={() => setCinemaOpen(null)}
      onApply={value => { setCinematic(value); setCinemaOpen(null); markEdited(); }}
      onApplyImaging={value => { setImaging(value); setCinemaOpen(null); markEdited(); }} />}
    {connectionOpen && <StudioConnection locale={locale} initial={connection}
      onChange={setConnection} onClose={() => setConnectionOpen(false)} />}
    {knowledgeView && <StudioKnowledge locale={locale} initial={knowledgeView} result={result} edited={edited}
      onClose={() => setKnowledgeView(null)} />}
    {publicEdition && (guideOpen || libraryOpen) && <PublicGuide add={addStudy} locale={locale} demos={libraryOpen} close={()=>{setGuideOpen(false);setLibraryOpen(false)}} choose={i=>{setLibraryOpen(false);loadExample(i)}} />}
    {!publicEdition && <StudioInspiration add={addStudy} locale={locale} open={libraryOpen} applied={inspiration} onClose={() => setLibraryOpen(false)} onToggle={toggleInspiration}
      onUpload={() => { setLibraryOpen(false); referenceFiles.current?.click(); }} />}
  </div>;
}
