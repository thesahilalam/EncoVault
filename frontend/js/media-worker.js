// One worker per preview. Terminating it releases the codec and its memory.
async function encodeVideo(file, strength) {
  importScripts("../media-libs/ffmpeg-core.js");
  const wasm = new URL("../media-libs/ffmpeg-core.wasm", self.location.href).href;
  const core = await createFFmpegCore({mainScriptUrlOrBlob: "#" + btoa(JSON.stringify({wasmURL:wasm}))});
  const fs = core.FS;
  fs.mkdir("/source");
  fs.mount(fs.filesystems.WORKERFS, {blobs:[{name:"video", data:file}]}, "/source");
  const height = strength < 40 ? 1080 : strength < 75 ? 720 : 480;
  core.setProgress(({progress}) => {
    if (progress > 0 && progress <= 1) postMessage({progress:Math.floor(progress * 100)});
  });
  const code = core.exec("-protocol_whitelist","file", "-i","/source/video",
    "-map","0:V:0", "-map","0:a:0?", "-vf","scale=-2:trunc(min(ih\\," + height + ")/2)*2",
    "-c:v","libx264", "-preset","veryfast", "-pix_fmt","yuv420p",
    "-crf",String(19 + Math.floor(strength / 5)), "-c:a","aac", "-b:a","96k", "output.mp4");
  if (code !== 0) throw new Error("Video encoding failed. Try a shorter clip or a different format.");
  return new Blob([fs.readFile("output.mp4")], {type:"video/mp4"});
}

async function optimizePDF(file, strength) {
  importScripts("../media-libs/pdf-lib.min.js");
  const {PDFDocument, PDFName, PDFRawStream} = PDFLib;
  const doc = await PDFDocument.load(await file.arrayBuffer(), {updateMetadata:false});
  const objects = doc.context.enumerateIndirectObjects();
  const images = [];
  for (const [,obj] of objects) {
    if (obj.get?.(PDFName.of("ByteRange"))) throw new Error("Signed PDFs cannot be optimized safely.");
    if (!(obj instanceof PDFRawStream)) continue;
    const get = key => obj.dict.lookup(PDFName.of(key))?.toString();
    if (get("Subtype") !== "/Image" || get("SMask") || get("Mask") || get("Decode")) continue;
    if (get("Filter") === "/DCTDecode" && /^\/(DeviceRGB|DeviceGray)$|^\[\s*\/ICCBased/.test(get("ColorSpace"))) images.push(obj);
  }
  for (const [index,image] of images.entries()) {
    postMessage({progress:Math.floor(index * 100 / images.length)});
    const bitmap = await createImageBitmap(new Blob([image.contents], {type:"image/jpeg"}), {imageOrientation:"none"});
    const scale = Math.min(1, (3000 - strength * 21) / Math.max(bitmap.width,bitmap.height));
    const canvas = new OffscreenCanvas(Math.max(1,Math.round(bitmap.width*scale)), Math.max(1,Math.round(bitmap.height*scale)));
    canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
    bitmap.close();
    const jpeg = await canvas.convertToBlob({type:"image/jpeg",quality:0.96-strength*0.006});
    if (jpeg.size >= image.contents.length) continue;
    image.contents = new Uint8Array(await jpeg.arrayBuffer());
    for (const [key,value] of Object.entries({Width:canvas.width,Height:canvas.height,ColorSpace:"DeviceRGB",BitsPerComponent:8})) {
      image.dict.set(PDFName.of(key),doc.context.obj(value));
    }
    image.dict.delete(PDFName.of("DecodeParms"));
  }
  return new Blob([await doc.save({useObjectStreams:true})], {type:"application/pdf"});
}

self.onmessage = async ({data:{kind,file,strength}}) => {
  try {
    const blob = await (kind === "pdf" ? optimizePDF : encodeVideo)(file,strength);
    postMessage({blob});
  } catch (error) {
    postMessage({error:error.message || "Compression failed. Try a smaller file."});
  }
};
