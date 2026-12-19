import type { PromptInput } from "@/types/workbench";
type Scene=PromptInput["scene"];
const cues:[Scene,RegExp][]=[
 ["diagram",/分析图|爆炸图|轴测分解|流线图|diagram|exploded axon/i],
 ["aerial",/鸟瞰|航拍|总平面|高位场地总览|aerial|bird.s.eye|site overview/i],
 ["interior",/室内|内景|中庭|门厅|大堂|客厅|卧室|interior|atrium|lobby|living room|bedroom/i],
 ["exterior",/室外|外部|外观|立面|exterior|facade|façade/i]
];
export function inferScene(brief:string,baseName="",fallback:Scene="exterior"):Scene {
  for(const text of [brief,baseName]){
    const matches=cues.filter(([,rule])=>rule.test(text));
    if(matches.length)return matches.length===1?matches[0][0]:fallback;
  }
  return fallback;
}