import { regionMask } from "@/lib/channelPixels";
export async function loadStudioImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function imageCanvas(image: HTMLImageElement, maxEdge: number) {
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  return canvas;
}

export async function prepareReference(url: string) {
  const image = await loadStudioImage(url);
  const canvas = imageCanvas(image, 1280);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function colorAt(data: Uint8ClampedArray, offset: number) {
  if (!data[offset + 3]) return "";
  return "#" + [data[offset], data[offset + 1], data[offset + 2]]
    .map(value => value.toString(16).padStart(2, "0")).join("");
}

export async function prepareMaterialRegion(originalUrl: string, channelUrl: string, color: string, seed?: number) {
  const [original, channel] = await Promise.all([loadStudioImage(originalUrl), loadStudioImage(channelUrl)]);
  if (Math.abs(original.width / original.height - channel.width / channel.height) > 0.025) {
    throw new Error("alignment");
  }
  const canvas = imageCanvas(original, 960);
  const { width, height } = canvas;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.imageSmoothingEnabled = false;
  const full=document.createElement("canvas");
  full.width=channel.naturalWidth;full.height=channel.naturalHeight;
  const source=full.getContext("2d")!;
  source.drawImage(channel,0,0);
  const {mask}=regionMask(source.getImageData(0,0,full.width,full.height),color,seed);
  const stencil=document.createElement("canvas");
  stencil.width=width;stencil.height=height;
  const stencilContext=stencil.getContext("2d")!;
  const stencilPixels=stencilContext.createImageData(width,height);
  let minX = width, minY = height, maxX = -1, maxY = -1;
  context.clearRect(0, 0, width, height);
  context.drawImage(original, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      const matches=mask[Math.min(full.height-1,Math.floor((y+.5)*full.height/height))*full.width+Math.min(full.width-1,Math.floor((x+.5)*full.width/width))];
      const shade=matches?255:0;
      stencilPixels.data[index]=stencilPixels.data[index+1]=stencilPixels.data[index+2]=shade;
      stencilPixels.data[index+3]=255;
      if (!matches) {
        pixels.data[index] = 245;
        pixels.data[index + 1] = 245;
        pixels.data[index + 2] = 245;
        pixels.data[index + 3] = 255;
        continue;
      }
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
  }
  if (maxX < minX) throw new Error("empty-region");
  context.putImageData(pixels, 0, 0);
  const crop = document.createElement("canvas");
  crop.width = maxX - minX + 1;
  crop.height = maxY - minY + 1;
  crop.getContext("2d")!.drawImage(canvas, minX, minY, crop.width, crop.height, 0, 0, crop.width, crop.height);
  stencilContext.putImageData(stencilPixels,0,0);
  const map=imageCanvas(channel,640);
  const mapContext=map.getContext("2d")!;
  mapContext.imageSmoothingEnabled=false;
  mapContext.drawImage(channel,0,0,map.width,map.height);
  return {mapImage:map.toDataURL("image/png"),image:crop.toDataURL("image/jpeg",0.9),channelImage:stencil.toDataURL("image/png")};
}
