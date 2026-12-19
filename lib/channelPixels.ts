// Read exclusively from the decoded source. The display canvas may contain a selection overlay.
const tolerance = 12;
const rgbAt = (data: Uint8ClampedArray, p: number) => (data[p*4]<<16) | (data[p*4+1]<<8) | data[p*4+2];
export const isCloseColor = (a: number,b: number) => Math.max(Math.abs((a>>16)-(b>>16)), Math.abs(((a>>8)&255)-((b>>8)&255)), Math.abs((a&255)-(b&255)))<=tolerance;

export function sampleRegion(image: ImageData, x: number, y: number) {
  const {data,width,height}=image, index=y*width+x;
  if(data[index*4+3]<32) return;
  const clicked=rgbAt(data,index), votes=new Map<number,{count:number;index:number}>();
  for(let j=Math.max(0,y-2);j<=Math.min(height-1,y+2);j++) for(let i=Math.max(0,x-2);i<=Math.min(width-1,x+2);i++){
    const p=j*width+i;
    if(data[p*4+3]<32)continue;
    const rgb=rgbAt(data,p), v=votes.get(rgb);
    if(v) v.count++; else votes.set(rgb,{count:1,index:p});
  }
  const [dominant,vote]=[...votes].sort((a,b)=>b[1].count-a[1].count)[0];
  const edge=votes.get(clicked)!.count===1 && vote.count>=5;
  return {color:"#"+(edge?dominant:clicked).toString(16).padStart(6,"0"),index:edge?vote.index:index};
}

export function regionMask(image:ImageData,color:string,seed?:number) {
  const {width,height,data}=image, count=width*height, mask=new Uint8Array(count), target=parseInt(color.slice(1),16);
  const matches=(p:number)=>data[p*4+3]>=32 && isCloseColor(rgbAt(data,p),target);
  let first=-1;
  if(seed===undefined){
    for(let p=0;p<count;p++)if(matches(p)){mask[p]=1;if(first<0)first=p;}
  } else if(seed>=0 && seed<count && matches(seed)){
    const queue=new Int32Array(count);let head=0,tail=0;first=seed;
    function visit(p:number){if(!mask[p] && matches(p)){mask[p]=1;queue[tail++]=p;}}
    visit(seed);
    while(head<tail){
      const p=queue[head++];first=Math.min(first,p);
      if(p%width>0)visit(p-1);if(p%width<width-1)visit(p+1);
      if(p>=width)visit(p-width);if(p<count-width)visit(p+width);
    }
  }
  return {mask,first};
}

export function highlight(image:ImageData,mask:Uint8Array) {
  const {width,height}=image, result=new ImageData(new Uint8ClampedArray(image.data),width,height);
  for(let p=0;p<mask.length;p++){
    if(!mask[p])continue;
    const boundary=p<width || p>=mask.length-width || p%width===0 || p%width===width-1 || !mask[p-1] || !mask[p+1] || !mask[p-width] || !mask[p+width];
    for(let i=0;i<3;i++)result.data[p*4+i]=boundary?255:Math.round(result.data[p*4+i]*.64+255*.36);
  }
  return result;
}