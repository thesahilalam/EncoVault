// Each frame stores a snapshot, so Back never reruns encryption.
function tiles(values, start = -1, end = start + 1) {
  return '<div class="tiles">' + values.map((value, i) =>
    `<span class="${i >= start && i < end ? "lit" : ""}">${escapeHTML(value === " " ? "␣" : value)}</span>`
  ).join("") + "</div>";
}

function shiftFrames(chars, shift) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let result = "";
  return chars.map((char, i) => {
    const index = /^[a-z]$/i.test(char) ? alphabet.indexOf(char.toUpperCase()) : -1;
    const next = (index + shift + 26) % 26;
    const letter = index < 0 ? char : char === char.toLowerCase() ? alphabet[next].toLowerCase() : alphabet[next];
    result += letter;
    const path = Array.from({length: Math.abs(shift) + 1}, (_, n) =>
      alphabet[(index + Math.sign(shift) * n + 26) % 26]);
    return {
      title: index < 0 ? "Keep this symbol" : char + " → " + letter,
      note: index < 0 ? "Only English letters shift. Spaces and other symbols stay the same." :
        `Move ${Math.abs(shift)} places ${shift > 0 ? "forward" : "backward"}. ${shift > 0 ? "A follows Z" : "Z comes before A"}.`,
      visual: tiles(chars, i) + (index < 0 ? "" : tiles(path, path.length - 1)),
      result
    };
  });
}

function runFrames(chars) {
  const frames = [], runs = [];
  for (let first = 0; first < chars.length;) {
    let end = first + 1;
    while (chars[end] === chars[first]) end++;
    const symbol = chars[first] === " " ? "␣" : chars[first];
    runs.push(symbol + " × " + (end - first));
    frames.push({
      title: runs.at(-1),
      note: "Count identical symbols in a row. A different symbol starts a new group.",
      visual: tiles(chars, first, end) + tiles(runs, runs.length - 1),
      result: runs.join("  |  ")
    });
    first = end;
  }
  frames.push({title:"Decode the runs", note:"Repeat each symbol as many times as its count. For short groups, storing counts can increase the file size.",
    visual:tiles(runs) + tiles(chars), result:chars.join("")});
  return frames;
}

function huffmanFrames(chars) {
  const counts = new Map();
  for (const char of chars) counts.set(char, (counts.get(char) || 0) + 1);
  if (counts.size > 8) throw new Error("Use up to eight different symbols so the tree stays easy to read.");
  const queue = [...counts].map(([label, weight]) => ({label, weight}));
  const describe = node => node.label.replaceAll(" ", "␣") + " · " + node.weight;
  const frames = [{title:"Count each symbol", note:"Count how often each symbol appears. This count is its weight.",
    visual:tiles(chars) + tiles(queue.map(describe)), result:counts.size + " distinct symbols"}];
  const codes = new Map();
  function tree(node, prefix = "") {
    if (!node.left) codes.set(node.label, prefix || "0");
    const children = node.left ? [node.left, node.right].map((child, bit) =>
      `<li><b>${bit}</b>${tree(child, prefix + bit)}</li>`).join("") : "";
    return `<span>${node.left ? node.weight : escapeHTML(describe(node))}</span>${children ? "<ul>" + children + "</ul>" : ""}`;
  }
  while (queue.length > 1) {
    queue.sort((a,b) => a.weight - b.weight);
    const visual = tiles(queue.map(describe), 0, 2);
    const left = queue.shift(), right = queue.shift();
    const parent = {left, right, label:left.label + right.label, weight:left.weight + right.weight};
    queue.push(parent);
    frames.push({title:`${left.weight} + ${right.weight} = ${parent.weight}`,
      note:"Join the two groups with the lowest weights. Put their combined weight back in the list.",
      visual:visual + '<div class="code-tree">' + tree(parent) + '</div>', result:queue.map(describe).join("  |  ")});
  }
  const diagram = '<div class="code-tree">' + tree(queue[0]) + '</div>';
  const table = [...codes].map(([c,code]) => (c === " " ? "␣" : c) + " → " + code);
  frames.push({title:"Read the tree", note:counts.size === 1 ? "There is only one symbol, so we use 0 as its code." :
    "Start at the top. Write 0 for each left branch and 1 for each right branch. The path gives the symbol’s code.",
    visual:diagram + tiles(table), result:table.join("  |  ")});
  let bits = "";
  chars.forEach((char,i) => {
    bits += codes.get(char);
    frames.push({title:"Encode symbol " + (i + 1), note:"Add the highlighted symbol’s code to the end of the output.",
      visual:tiles(chars,i) + tiles(table,[...codes.keys()].indexOf(char)), result:bits});
  });
  frames.push({title:"Compare the sizes", note:"This counts only the encoded message. A saved file also needs a code table and may need extra bits to fill the last byte.",
    visual:tiles(table), result:new TextEncoder().encode(chars.join("")).length * 8 + " UTF-8 bits → " + bits.length + " encoded bits"});
  return frames;
}

async function aesFrames(message) {
  const bytes = new TextEncoder().encode(message);
  const key = await crypto.subtle.generateKey({name:"AES-GCM",length:256}, false, ["encrypt","decrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const params = {name:"AES-GCM",iv};
  const sealed = new Uint8Array(await crypto.subtle.encrypt(params,key,bytes));
  const restored = new Uint8Array(await crypto.subtle.decrypt(params,key,sealed));
  const hex = data => Array.from(data, n => n.toString(16).padStart(2,"0"));
  const binary = n => [...n.toString(2).padStart(8,"0")];
  const original = sealed[0];
  const frames = [
    {title:"Message → bytes",note:"The browser converts text to UTF-8. Each box shows one byte as two hexadecimal digits.",visual:tiles(hex(bytes)),result:bytes.length+" bytes"},
    {title:"Generate a key and nonce",note:"A secret key locks and unlocks the message. Each encryption needs a new value called a nonce. Only the nonce is shown below.",visual:tiles(hex(iv)),result:"256-bit key · 12-byte nonce"},
    {title:"Encrypt the message",note:"The first group shows the original bytes. The second shows the encrypted bytes, called ciphertext.",visual:tiles(hex(bytes))+tiles(hex(sealed.slice(0,-16)),0),result:bytes.length+" ciphertext bytes"},
    {title:"Attach an authentication tag",note:"GCM creates a 16-byte tag. The browser checks it when you unlock the message.",visual:tiles(hex(sealed.slice(-16)),0,16),result:"Ciphertext + tag = "+sealed.length+" bytes, excluding nonce"},
    {title:"Verify and unlock",note:"The tag is valid. The browser can now show the original message.",visual:tiles(["Ciphertext","→","Tag valid","→","Plaintext"],2),result:new TextDecoder().decode(restored)}
  ];
  sealed[0] ^= 1;
  frames.push({title:"Flip one bit",note:"The last bit of the first encrypted byte has changed. The tag is the same. Will the message still pass the check?",visual:tiles(binary(original),7)+tiles(binary(sealed[0]),7),result:"1 bit changed"});
  try {
    await crypto.subtle.decrypt(params,key,sealed);
    throw new Error("Unexpected verification result.");
  } catch (error) {
    if (error.name !== "OperationError") throw error;
    frames.push({title:"Modified message rejected",note:"The tag no longer matches. The browser blocks the changed message.",visual:tiles(["Modified data","→","Tag mismatch","→","Blocked"],4),result:"Authentication failed"});
  } finally {
    secureWipe(bytes);
    secureWipe(restored);
  }
  return frames;
}

function blockFrames(value) {
  const bytes = new TextEncoder().encode(value);
  if (bytes.length > 16) throw new Error("One AES block holds 16 UTF-8 bytes. Try shorter text. Some characters take several bytes.");
  const block = new Uint8Array(16);
  block.set(bytes);
  const key = Uint8Array.from({length:16}, (_, index) => index);
  const hex = n => n.toString(16).padStart(2, "0");
  function grid(label, data, active = []) {
    const cells = Array.from({length:16}, (_, i) => {
      const index = (i % 4) * 4 + Math.floor(i / 4);
      return `<span class="${active.includes(index) ? "focus-byte" : ""}">${hex(data[index])}</span>`;
    });
    return `<div><strong>${label}</strong><div class="byte-grid">${cells.join("")}</div></div>`;
  }
  const frames = [{
    title:"Build the 4 × 4 state", round:0,
    note:`Each box holds one byte. Hex digits run from 0 to 9, then a to f. Read each column from top to bottom. This demo fills the block with ${bytes.length} message bytes and ${16-bytes.length} zero bytes.`,
    visual:'<div class="matrices">' + grid("Input",block,[0,1,2,3]) + grid("Demo key",key) + '</div>',
    result:"AES-128 uses 10 rounds for one block. The file vault uses AES-256-GCM with 14 rounds."
  }];
  let before = [...block];
  AES.encryptBlock(key,block,new Uint8Array(16),0,(round,op,after,roundKey) => {
    let source = [0], destination = [0], note, result;
    if (op === "SubBytes") {
      note = "The S-box is a lookup table. The first hex digit selects a row and the second selects a column. Replace the byte with the value at that position.";
      const [row,col] = hex(before[0]);
      result = `S-box [row ${row}, column ${col}]  →  ${hex(after[0])}`;
    } else if (op === "ShiftRows") {
      source = [5]; destination = [1];
      note = "Shift the four rows left by 0, 1, 2 and 3 places. Bytes that leave the left edge return on the right.";
      result = `Row 2: ${[1,5,9,13].map(i=>hex(before[i])).join(" ")}  →  ${[1,5,9,13].map(i=>hex(after[i])).join(" ")}`;
      if (round === 10) note += " The final round skips MixColumns.";
    } else if (op === "MixColumns") {
      source = [0,1,2,3];
      note = "Mix the four bytes in each column to make four new bytes. The formula shows the first output byte. × uses AES field multiplication and ⊕ means XOR.";
      const [a,b,c,d] = before.map(hex);
      result = `(02 × ${a}) ⊕ (03 × ${b}) ⊕ ${c} ⊕ ${d} = ${hex(after[0])}`;
    } else {
      note = "Match each byte with the key byte in the same position. XOR gives 0 for matching bits and 1 for different bits. Round 0 uses the original key. Later rounds use keys derived from it.";
      const binary = n => n.toString(2).padStart(8,"0");
      result = `${binary(before[0])} ⊕ ${binary(roundKey[0])} = ${binary(after[0])}  (${hex(after[0])})`;
      if (round === 10) result += "\nCiphertext • " + AES.hex(after);
    }
    const visual = '<div class="matrices">' + grid("Before",before,source)
      + (roundKey ? grid("Round key",roundKey,[0]) : "") + grid("After",after,destination) + "</div>";
    frames.push({round,title:"Round " + round + " · " + op,note,visual,result});
    before = after;
  });
  secureWipe(bytes);
  secureWipe(block);
  return frames;
}

function startLesson(root, name) {
  const aes = name.startsWith("AES");
  const caesar = name.startsWith("Caesar");
  const sample = {"Caesar Cipher":"ZAP","AES · Rounds & GCM":"HELLO","Run-length encoding":"AAAABBCCA","Huffman coding":"BANANA"}[name];
  root.innerHTML = `<section class="work-card lesson"><h2>${aes ? "Inside AES" : escapeHTML(name)}</h2>
    ${aes ? '<label class="aes-view">Explore <select class="field" id="aes-view"><option value="rounds">AES-128 · Internal rounds</option><option value="gcm">AES-GCM · Tamper test</option></select></label>' : ""}
    <form><label>Sample text<input class="field" id="sim-input" maxlength="40" value="${sample}" required></label>
    ${caesar ? '<label>Shift<input class="field" id="sim-key" type="number" min="1" max="25" value="3" required></label><label>Action<select class="field" id="sim-mode"><option value="1">Encrypt</option><option value="-1">Decrypt</option></select></label>' : ""}
    <button class="browse-button" id="sim-run">Start with this text</button></form>
    <div class="round-strip" hidden></div>
    <div class="stage" aria-live="polite"></div>
    <div class="step-controls"><button class="lab-tab" data-reset>Reset</button><button class="lab-tab" data-back>← Back</button>
    <button class="browse-button" data-next>Next →</button><button class="lab-tab" data-last>Show result</button></div></section>`;
  const find = selector => root.querySelector(selector);
  const stage = find(".stage");
  let frames = [], index = 0, revision = 0;
  function draw(position) {
    index = position;
    const frame = frames[index];
    const strip = find(".round-strip");
    strip.hidden = frame.round === undefined;
    if (!strip.hidden) {
      strip.innerHTML = "Round " + Array.from({length:11}, (_, round) =>
        `<button aria-label="Round ${round}" aria-pressed="${round === frame.round}">${round}</button>`).join("");
      strip.querySelectorAll("button").forEach((button, round) => {
        button.onclick = () => draw(frames.findIndex(item => item.round === round));
      });
    }
    stage.innerHTML = `<small>Step ${index+1} of ${frames.length}</small>
      <progress value="${index+1}" max="${frames.length}"></progress>
      <h3>${escapeHTML(frame.title)}</h3><p>${escapeHTML(frame.note)}</p>
      ${frame.visual}<div class="lab-output" id="sim-output">${escapeHTML(frame.result)}</div>`;
    find("[data-back]").disabled = index === 0;
    find("[data-next]").disabled = find("[data-last]").disabled = index === frames.length - 1;
    find(".step-controls").hidden = false;
  }
  function invalidate() {
    revision++;
    find(".round-strip").hidden = true;
    find(".step-controls").hidden = true;
    stage.textContent = "Select “Start with this text” to see the steps.";
  }
  async function begin(event) {
    event?.preventDefault();
    invalidate();
    const current = revision;
    const value = find("#sim-input").value;
    const chars = [...value];
    try {
      if (caesar) frames = shiftFrames(chars, Number(find("#sim-key").value) * Number(find("#sim-mode").value));
      else if (name.startsWith("Run")) frames = runFrames(chars);
      else if (name.startsWith("Huffman")) frames = huffmanFrames(chars);
      else {
        const fresh = find("#aes-view").value === "rounds" ? blockFrames(value) : await aesFrames(value);
        if (current !== revision) return;
        frames = fresh;
      }
      draw(0);
    } catch (error) {
      if (current === revision) stage.textContent = error.message;
    }
  }
  find("form").oninput = invalidate;
  if (aes) find("#aes-view").onchange = () => find("form").requestSubmit();
  find("form").onsubmit = begin;
  find("[data-back]").onclick = () => draw(index - 1);
  find("[data-next]").onclick = () => draw(index + 1);
  find("[data-reset]").onclick = () => draw(0);
  find("[data-last]").onclick = () => draw(frames.length - 1);
  begin();
}
