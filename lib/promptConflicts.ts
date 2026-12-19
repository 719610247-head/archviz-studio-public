// Only flag explicit oppositions. Ambiguous descriptions stay editable.
const oppositions: [RegExp, RegExp][] = [
  [/不出现人物|不要人物|无人场景|no people|without people|unoccupied scene/i, /添加人物|加入行人|分散的人物|add people|add pedestrians|figures as scale references/i],
  [/保留(?:原有|原始|建筑)?体量|preserve (?:the )?(?:original )?massing/i, /改变体量|替换体量|新增楼层|replace the massing|add (?:another |two )?storeys?/i],
  [/无雨|禁止雨景|dry weather|no rain/i, /雨后环境|雨中场景|rain.washed scene|rainy scene/i],
  [/禁止人工光|仅自然光|仅用自然光|natural light only|no artificial light/i, /添加人工光|暖色人造光|add artificial light|warm artificial light/i]
];

export function contradictsBrief(brief:string, direction:string) {
  return oppositions.some(([requirement,opposite])=>requirement.test(brief) && opposite.test(direction));
}