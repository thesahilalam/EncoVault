function showMessage(message,error=false){
  const target=document.getElementById("operation-message");
  if(!target)return;
  // Keep format-specific errors and size limits from the file tools.
  const friendly = String(message || "An unexpected error occurred.");
  target.innerHTML=`<div class="${error?"inline-error":"security-note"}" role="${error?"alert":"status"}">${escapeHTML(friendly)}</div>`;
}

function showProgress(label,current,total){
  const target=document.getElementById("operation-message");
  if(!target)return;
  const percent=total?Math.min(100,Math.round(current/total*100)):0;
  target.innerHTML=`<div class="operation-progress" role="status" aria-live="polite"><div><span>${escapeHTML(String(label))}</span><strong>${percent}%</strong></div><div class="progress-track"><i style="width:${percent}%"></i></div><small>${current} of ${total} file${total===1?"":"s"}</small></div>`;
}

function clearMessage(){
  const target=document.getElementById("operation-message");
  if(target)target.innerHTML="";
  const results=document.getElementById("results");
  if(results)results.innerHTML="";
}

function showResults(title,items,verb){
  const target=document.getElementById("results");
  if(!target)return;
  target.innerHTML=`<div class="result-card"><h3>${escapeHTML(String(title))}</h3>${items.map(item=>`<div class="result-entry"><span>${escapeHTML(String(item.source||""))}${item.name?` → ${escapeHTML(String(item.name))}`:""}</span><span>${escapeHTML(String(item.detail||verb||""))}</span></div>`).join("")}</div>`;
  document.getElementById("operation-message")?.replaceChildren();
  items.forEach(item => {
    if (!item.blob) return;
    const button = document.createElement("button");
    button.className = "browse-button";
    button.textContent = "Download " + item.name;
    button.onclick = () => downloadBlob(item.blob, item.name);
    target.querySelector(".result-card").append(button);
  });
}

function downloadBlob(blob,name){
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");
  link.href=url;
  link.download=name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function sleep(ms){
  return new Promise(resolve=>setTimeout(resolve,ms));
}

function escapeHTML(value){
  return String(value ?? "").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

function formatSize(bytes){
  if(bytes<1024)return `${bytes} B`;
  if(bytes<1024*1024)return `${(bytes/1024).toFixed(1)} KB`;
  return `${(bytes/1024/1024).toFixed(1)} MB`;
}

function sizeChange(original,compressed){
  if(original===compressed)return "same size";
  if(!original)return "empty file";
  const percent=Math.abs((1-compressed/original)*100).toFixed(1);
  return compressed<=original?`${percent}% smaller`:`${percent}% larger`;
}
