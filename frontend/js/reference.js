// Simulation navigation
function renderLab(category, index=0){
  const labConfig = {
    classical: {label: "Encryption simulations", crumb: "Encryption", summary: "Explore Caesar shifts and AES rounds and authentication.", tools: ["Caesar Cipher", "AES · Rounds & GCM"]},
    compression: {label: "Compression simulations", crumb: "Compression", summary: "Explore repeated runs and Huffman codes.", tools: ["Run-length encoding", "Huffman coding"]}
  };
  if(!labConfig[category]) category = "classical";
  mode="lab";activeLab=category;const crumbEl=document.getElementById("crumb");if(crumbEl)crumbEl.textContent=labConfig[category].crumb;content.className="content";setActiveNav();
  content.innerHTML=`<div class="page-head"><div class="page-head-text"><h1 class="page-title">${labConfig[category].label}</h1><p class="page-subtitle">${labConfig[category].summary}</p></div></div>
    <div class="lab-tabs">${Object.entries(labConfig).map(([key,c])=>`<button class="lab-tab ${key===category?"active":""}" data-category="${key}">${c.crumb}</button>`).join("")}</div>
    <section class="lab-workspace" id="lab-workspace"></section>`;
  content.querySelectorAll("[data-category]").forEach(b=>b.addEventListener("click",()=>renderLab(b.dataset.category)));
  renderLabTool(category, labConfig[category].tools[index]);
}

function renderLabTool(category, name){
  const tools = {
    classical: ["Caesar Cipher", "AES · Rounds & GCM"],
    compression: ["Run-length encoding", "Huffman coding"]
  };
  const options = tools[category] || tools.classical;
  if(!options.includes(name)) name = options[0];
  const panel=document.getElementById("lab-workspace");
  if(!panel) return;
  panel.innerHTML=`<div class="lab-tabs-sub">${options.map(o=>`<button class="lab-tab-sub ${o===name?"active":""}" data-tool="${escapeHTML(o)}">${escapeHTML(o)}</button>`).join("")}</div><div id="lab-tool-content"></div>`;
  panel.querySelectorAll("[data-tool]").forEach(b=>b.addEventListener("click",()=>renderLabTool(category, b.dataset.tool)));
  
  startLesson(document.getElementById("lab-tool-content"), name);
}

function addCopyButton(outputId) {
  const output = document.getElementById(outputId);
  if (!output) return;
  output.classList.add("has-text");
  const btn = document.createElement("button");
  btn.className = "copy-btn";
  btn.innerHTML = "📋 Copy";
  btn.style.cssText = "position:absolute;top:8px;right:8px;padding:4px 10px;font-size:12px;background:var(--surface);border:1px solid var(--line);border-radius:6px;cursor:pointer;opacity:0;transition:opacity 0.2s;box-shadow:var(--shadow-sm);";
  btn.onmouseenter = () => btn.style.opacity = "1";
  btn.onmouseleave = () => btn.style.opacity = "0.4";
  btn.onclick = async () => {
    const text = output.textContent.trim();
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
      else {
        const temporary = document.createElement("textarea");
        temporary.value = text;
        temporary.style.position = "fixed";
        temporary.style.opacity = "0";
        document.body.appendChild(temporary);
        temporary.select();
        const copied = document.execCommand("copy");
        temporary.remove();
        if (!copied) throw new Error("Clipboard unavailable");
      }
      btn.innerHTML = "✅ Copied!";
      setTimeout(() => btn.innerHTML = "📋 Copy", 1500);
    } catch (_) {
      btn.innerHTML = "Copy unavailable";
      setTimeout(() => btn.innerHTML = "📋 Copy", 1500);
    }
  };
  output.style.position = "relative";
  output.appendChild(btn);
}

window.renderLab = renderLab;
window.renderLabTool = renderLabTool;

