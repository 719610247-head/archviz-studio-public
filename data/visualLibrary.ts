import manifest from "./visualManifest.json";
import {professionalKnowledge as knowledge} from "./professionalKnowledge";
import {cinematicStyles} from "./cinematicStyles";
import {angles} from "@/lib/visualCamera";

export const sceneNames:Record<string,string[]>={
 A:["公共建筑 · 日光 · 暖灰","Public gallery · daylight · warm gray"],
 B:["天窗展厅 · 侧光 · 石色","Gallery interior · side light · stone"],
 C:["玻璃幕墙 · 夜景 · 冷暖","Curtain wall · night · blue and amber"],
 D:["城市街道 · 漫射光 · 砖红","Urban street · diffuse light · brick"],
 E:["林间住宅 · 晨雾 · 灰绿","Forest home · mist · sage"],
 F:["社区街巷 · 日光 · 暖色","Local street · sunlight · warm"],
 G:["极简外墙 · 斜光 · 白色","Minimal facade · raking light · white"],
 H:["纪念建筑 · 漫射光 · 锈红","Monument · diffuse light · rust"],
 W:["白模 · 三维相机投影","Massing · 3D projection"]
};
export const families=[
 ["建筑纪实","Architecture","architecture-documentary editorial"],
 ["自然与人文","Life","naturalism social-realism everyday"],
 ["空间叙事","Space","spatial-narrative liminal monumental"],
 ["形式与秩序","Order","minimalism axial-formalism"],
 ["诗意与情绪","Mood","poetic-realism urban-nostalgia retro-film"],
 ["戏剧性光影","Contrast","noir chiaroscuro"],
 ["都市与科幻","Future","atmospheric-scifi urban-neon"]
];
const links:Record<string,string[]>={
 standard:["orthographic"],iso:["orthographic"],axon:["orthographic"],symmetry:["axial-order"],thirds:["thirds-void"],
 wide:["scale"],detail:["scale"],top:["aerial"],"scene-B":["frame-within-frame","spatial-layers"],
 "scene-D":["human-scale"],"scene-A":["material-structure"],"scene-C":["warm-cool"]
};
const url=(id:string)=>"/visual/"+id+".webp";
export const assets=Object.entries(manifest).map(([assetId,{scene,colors}])=>{
 const id=assetId.replace(/^match-/,"lens-");
 const item=knowledge.find(x=>x.id===id);
 const style=cinematicStyles.find(x=>x.id===id);
 const white=scene==="W", base=assetId.startsWith("scene-");
 const family=families.find(x=>x[2].split(" ").includes(id));
 const title=(angles as Record<string,string[]>)[id]??(base?sceneNames[scene]:item?[item.name.zh,item.name.en]:["ARRI ALEXA 35","ARRI ALEXA 35"]);
 const descriptionZh=item?.positivePrompt.zh??title[0],descriptionEn=item?.positivePrompt.en??title[1];
 const sourceUrl=white?url(assetId):url("scene-"+scene);
 const category=white?"camera":style?"cinema":base?"scene":item?.subcategory??"digital";
 return {assetId,parameterIds:links[id]??[id],category,thumbnail:"/visual/"+assetId+"-sm.webp",fullImage:url(assetId),
  sceneId:scene,colors,sourceUrl,creator:"ArchViz Studio",rightsStatus:"original-public-demo",visibility:"public",
  representationType:white?"projection":base?"ai":"digital-on-ai",verificationStatus:white?"geometry-tested":"pending",
  beforeImage:white||base?undefined:sourceUrl,afterImage:white||base?undefined:url(assetId),
  descriptionZh,descriptionEn,altZh:title[0]+" · "+sceneNames[scene][0],altEn:title[1]+" · "+sceneNames[scene][1],
  title,item,family,style,tags:[category,assetId,id,...title,...sceneNames[scene],...family??[],...item?.aliases??[],...style?.terms??[],descriptionZh,descriptionEn].join(" ").toLowerCase()};
});
export type Visual=typeof assets[number];
export const visual=(id?:string)=>assets.find(x=>x.assetId===id)??assets.find(x=>x.parameterIds.includes(id??""));
export const matches=(a:Visual,q:string)=>q.toLowerCase().trim().split(/[\s,，]+/).every(t=>a.tags.includes(t));

