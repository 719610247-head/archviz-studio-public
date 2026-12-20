import {ProfessionalKnowledge} from "./ProfessionalKnowledge";
import {useState} from "react";
import {angles,visualView} from "@/lib/visualCamera";
import {assets} from "@/data/visualLibrary";
import {Card,Detail} from "./VisualLibrary";
import type {CameraEditor} from "@/lib/camera3d/editor";
import type {Locale} from "@/types/workbench";
export function LensStudies({locale,editor,lensKey}:{locale:Locale;lensKey:string;editor:()=>CameraEditor|undefined}){
 const z=locale==="zh",[tab,setTab]=useState(0),[open,toggle]=useState(false),[id,show]=useState(""),[last,setLast]=useState("");
 const [mode,focal]=lensKey.split(":");
 const ids=tab<2?assets.filter(a=>a.assetId.startsWith(tab?"match-":"lens-")).map(a=>a.assetId):Object.keys(angles).slice(tab===2?0:6,tab===2?6:undefined);
 return <details className="vl-library" onToggle={e=>toggle(e.currentTarget.open)}>
 <summary>{z?"镜头知识与参考":"Lens studies"}</summary>
 {open&&<>
 <div className="studio-inline studio-wrap">{(z?["固定机位","等占幅 · 移动机位","投影","机位与构图","摄影知识"]:["Fixed position","Matched size","Projection","Composition","Photography guide"]).map((name,i)=><button key={name} className="studio-button" aria-pressed={tab===i} onClick={()=>setTab(i)}>{name}</button>)}</div>
 {tab===4?<ProfessionalKnowledge locale={locale} compact/>:<>
 <p>{z?"点击更新取景，应用镜头后保存。焦距卡使用透视投影，示意为标准 3:2 白模。":"Click to preview. Apply to save. Focal presets use perspective. Studies use 3:2."}</p>
 <div className="vl-grid">{ids.map(k=><Card key={k} locale={locale} id={k} selected={tab===2?mode===k:tab===3?last===k:!["iso","axon","standard"].includes(mode)&&k.endsWith("-"+focal)} inspect={()=>show(k)} choose={()=>{
 const active=editor();if(active){active.replace(visualView(k,active.snapshot()));setLast(k)}
 }}/>)}
 {tab===3&&<Card locale={locale} title={z?"框景 · 仅示意":"Frame within a frame · study"} id="scene-B" choose={()=>show("scene-B")}/>}</div>
 </>}
 {id&&<Detail id={id} locale={locale} close={()=>show("")}/>}
 </>}
 </details>
}
