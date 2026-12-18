// Compression Tool: Compress and Decompress operations

function isImageFile(file){return file.type.startsWith("image/")||/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name);}
async function compressImage(file,quality,format){
  if(typeof createImageBitmap!=="function")throw new Error("This browser cannot recompress images locally.");
  const bitmap=await createImageBitmap(file);const canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;const context=canvas.getContext("2d");
  if(format==="image/jpeg"){context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);}
  context.drawImage(bitmap,0,0);bitmap.close();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,format,quality));if(!blob)throw new Error("This browser could not create the selected image format.");
  const extension=format==="image/jpeg"?"jpg":"webp";const outputName=file.name.replace(/\.[^/.]+$/i,"")+`.${extension}`;return {blob,name:outputName};
}

let cancelMediaPreview;
function configureCompression(button) {
  cancelMediaPreview?.();
  const card = button.closest(".work-card");
  card.querySelector(".media-settings")?.remove();
  const file = selectedFiles[0];
  const ext = file?.name.split(".").pop().toLowerCase();
  const kind = ["png", "jpg", "jpeg", "webp", "bmp", "avif"].includes(ext) ? "image"
    : ext === "pdf" ? "pdf"
    : ["mp4", "mov", "m4v", "webm", "mkv", "avi"].includes(ext) ? "video" : null;
  const media = kind && selectedFiles.length === 1 && !file.webkitRelativePath;
  card.querySelector(".security-note").hidden = Boolean(media);
  if (media) clearMessage();
  button.onclick = compressFiles;
  button.textContent = "Create ZIP archive";
  if (!media) return;

  const panel = document.createElement("div");
  button.disabled = false;
  panel.className = "media-settings";
  const format = {image: "WebP image", pdf: "Optimized PDF", video: "MP4 video"}[kind];
  panel.innerHTML = `
    <label class="field-label" for="media-format">OUTPUT</label>
    <select class="field" id="media-format"><option value="media">${format}</option>
      <option value="zip">ZIP · preserve original</option></select>
    <div id="media-options">
      <label class="field-label" for="strength">COMPRESSION STRENGTH · <output>50 / 100</output></label>
      <input type="range" min="1" max="100" value="50" id="strength" style="width:100%">
      <div style="display:flex;justify-content:space-between"><small>Higher quality</small><small>Smaller size</small></div>
      <p class="card-copy">${kind === "image" ? "WebP keeps dimensions. Animated images become a single frame." :
        kind === "pdf" ? "Optimizes embedded JPEG images. Other PDFs may shrink very little." :
        "H.264 with the first audio track. Stronger compression can reduce resolution. Subtitles are omitted."}</p>
      <p class="security-note" aria-live="polite"></p>
    </div>`;
  button.before(panel);
  const slider = panel.querySelector("input");
  const select = panel.querySelector("select");
  const status = panel.querySelector(".security-note");
  let result;
  function reset() {
    result = null;
    const zip = select.value === "zip";
    panel.querySelector("#media-options").hidden = zip;
    panel.querySelector("output").textContent = slider.value + " / 100";
    status.textContent = "Original " + formatSize(file.size) + " · Preview to calculate output size." +
      " Files stay on your device.";
    button.textContent = zip ? "Create ZIP archive" : "Preview compressed size";
    button.onclick = zip ? compressFiles : preview;
  }
  async function preview() {
    if (result) {
      downloadBlob(result.blob, result.name);
      return;
    }
    button.disabled = slider.disabled = select.disabled = true;
    status.textContent = "Preparing preview… Large files can take a few minutes.";
    const strength = Number(slider.value);
    const started = performance.now();
    try {
      let blob;
      if (kind === "image") {
        blob = (await compressImage(file, (98 - strength * 0.8) / 100, "image/webp")).blob;
        if (blob.type !== "image/webp") throw new Error("WebP encoding unavailable in this browser.");
      } else {
        const limit = kind === "video" ? 500 : 110;
        if (file.size > limit * 1024 * 1024) throw new Error("Choose a file under " + limit + " MiB.");
        const worker = new Worker("js/media-worker.js");
        button.disabled = false;
        button.textContent = "Cancel preview";
        try {
          blob = await new Promise((resolve,reject) => {
            cancelMediaPreview = () => reject(new Error("Preview cancelled."));
            button.onclick = cancelMediaPreview;
            worker.onerror = () => reject(new Error("Cannot load the browser encoder. Reload and try again."));
            worker.onmessage = ({data}) => {
              if (data.error) reject(new Error(data.error));
              else if (data.blob) resolve(data.blob);
              else status.textContent = "Processing on your device · " + data.progress + "%";
            };
            worker.postMessage({file,kind,strength});
          });
        } finally {
          worker.terminate();
          if (panel.isConnected) {
            cancelMediaPreview = null;
            button.onclick = preview;
            button.textContent = "Preview compressed size";
          }
        }
      }
      if (!panel.isConnected) return;
      const suffix = {image:"webp", pdf:"pdf", video:"mp4"}[kind];
      result = {blob, name:file.name.replace(/\.[^.]+$/, "") + "-optimized." + suffix};
      status.textContent = "Original " + formatSize(file.size) + " → Output " + formatSize(blob.size)
        + " · " + sizeChange(file.size, blob.size) + " · " + ((performance.now()-started)/1000).toFixed(2)
        + " s" + (blob.size >= file.size ? " · Keep the original or try stronger compression." : "");
      button.textContent = "Download " + suffix.toUpperCase();
    } catch (error) {
      status.textContent = error.message || "Preview failed. Try a different file.";
    } finally {
      if (panel.isConnected) button.disabled = slider.disabled = select.disabled = false;
    }
  }
  slider.oninput = select.onchange = reset;
  reset();
}

async function compressFiles(){
  const button=document.getElementById("run-file-action");button.disabled=true;clearMessage();
  try{
    const folderMode=selectedFiles.length>1 || selectedFiles[0].webkitRelativePath;
    const items=selectedFiles.map(file=>({path:(file.webkitRelativePath||file.name),file}));
    showProgress("Building ZIP archive", 0, selectedFiles.length);
    const archive=await createZipArchive(items,(current,total,file)=>showProgress(`Compressing ${file.name}`,current,total));
    const outputName=folderMode?"EncoVault-archive.zip":(selectedFiles.length===1?`${selectedFiles[0].name.replace(/\.[^/.]+$/,"")}.zip`:"EncoVault-archive.zip");
    const originalTotal=selectedFiles.reduce((s,f)=>s+f.size,0);
    downloadBlob(archive,outputName);
    showResults("Compression complete",[{name:outputName,blob:archive,source:`${selectedFiles.length} file${selectedFiles.length===1?"":"s"}`,detail:`${formatSize(originalTotal)} → ${formatSize(archive.size)} · ${sizeChange(originalTotal,archive.size)} · standard .zip`}],"created");
    resetFileTool();
  }catch(error){showMessage(error.message||"Could not compress the selected files.",true);}
  finally{button.disabled=selectedFiles.length===0;}
}

async function decompressFiles(){
  const button=document.getElementById("run-file-action");button.disabled=true;clearMessage();const results=[];
  try{
    for(let index=0;index<selectedFiles.length;index++){
      const file=selectedFiles[index];
      showProgress(`Extracting ${file.name}`,index,selectedFiles.length);
      const entries=await readZip(new Uint8Array(await file.arrayBuffer()));
      if(!entries.length)throw new Error("This .zip archive is empty.");
      const root=zipRootName(file.name);
      let handled=false;
      if(typeof window.showDirectoryPicker==="function"){
        try{
          const dirHandle=await window.showDirectoryPicker({mode:"readwrite"});
          const parent=await dirHandle.getDirectoryHandle(root,{create:true});
          await writeEntriesToFolder(parent,entries);
          handled=true;
          results.push({name:root+"/",source:file.name,detail:"saved into folder"});
        }catch(e){ if(e.name==="AbortError") { showMessage("Folder selection cancelled.",true); return; } }
      }
      if(!handled){
        for(const entry of entries){
          const safeName=entry.path.replaceAll("/", "__");
          downloadBlob(entry.blob,safeName);
          results.push({name:safeName,blob:entry.blob,source:file.name,detail:"extracted"});
        }
      }
    }
    showResults("Decompression complete",results,"restored");
    resetFileTool();
  }catch(error){showMessage(error.message||"Could not decompress this file. Check that it is a valid .zip file.",true);}
  finally{button.disabled=selectedFiles.length===0;}
}

window.compressFiles = compressFiles;
window.decompressFiles = decompressFiles;

