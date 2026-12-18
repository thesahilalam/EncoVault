// Each frame stores a snapshot, so Back never reruns encryption.
function tiles(values, start = -1, end = start + 1) {
  return '<div class="tiles">' + values.map((value, i) =>
    `<span class="${i >= start && i < end ? "lit" : ""}">${escapeHTML(value === " " ? "␣" : value)}</span>`
  ).join("") + "</div>";
}

function shiftFrames(chars, shift) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let result = "";
  const frames = chars.map((char, i) => {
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
  frames.push({
    title: shift > 0 ? "Encryption complete" : "Decryption complete",
    note: "To reverse the shift, move each letter the same distance in the opposite direction.",
    visual: tiles(chars) + tiles([...result]),
    result: "Original: " + chars.join("") + "\nShift: " + Math.abs(shift) +
      (shift > 0 ? " forward\nEncrypted: " : " backward\nDecrypted: ") + result
  });
  return frames;
}

function runFrames(chars) {
  const frames = [], runs = [];
  let encoded = "";
  for (let first = 0; first < chars.length;) {
    let end = first + 1;
    while (chars[end] === chars[first]) end++;
    const symbol = chars[first] === " " ? "␣" : chars[first];
    runs.push(symbol + " × " + (end - first));
    // Escape literal digits and backslashes so counts can have multiple digits.
    if (/[0-9\\]/.test(chars[first])) encoded += "\\";
    encoded += chars[first] + (end - first);
    frames.push({
      title: runs.at(-1),
      note: "Count identical symbols in a row. A different symbol starts a new group.",
      visual: tiles(chars, first, end) + tiles(runs, runs.length - 1),
      result: "Encoded so far: " + encoded
    });
    first = end;
  }
  const original = chars.join("");
  const decoded = encoded.replace(/\\?([\s\S])([0-9]+)/gu,
    (_, symbol, count) => symbol.repeat(Number(count)));
  const encoder = new TextEncoder();
  const before = encoder.encode(original).length;
  const after = encoder.encode(encoded).length;
  const difference = Math.abs(before - after);
  const size = n => n + (n === 1 ? " byte" : " bytes");
  const change = (after > before ? "Extra space used: " : "Space saved: ") +
    size(difference) + " (" + (100 * difference / before).toFixed(2) + "%)";
  frames.push({
    title: "Encoding and decoding results",
    note: "Read each symbol and repeat it by its count. Sizes use UTF-8 bytes. " +
      (after > before ? "Short runs can take more space because each count adds a digit. " : "") +
      (/[0-9\\]/.test(original) ? "A backslash marks a literal digit or backslash." : ""),
    visual: tiles(runs),
    result: ["Original: " + original, "Encoded: " + encoded, "Decoded: " + decoded,
      "Original size: " + size(before), "Encoded size: " + size(after), change].join("\n")
  });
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
  const lookup = new Map([...codes].map(([symbol, code]) => [code, symbol]));
  let decoded = "", prefix = "";
  for (const bit of bits) {
    prefix += bit;
    if (lookup.has(prefix)) {
      decoded += lookup.get(prefix);
      prefix = "";
    }
  }
  const inputBits = new TextEncoder().encode(chars.join("")).length * 8;
  frames.push({title:"Compare the sizes", note:"Read bits until a code matches, then start the next symbol. The savings below exclude the code table and padding.",
    visual:tiles(table), result:["Original: " + chars.join(""), "Encoded: " + bits,
      "Decoded: " + decoded, inputBits + " UTF-8 bits → " + bits.length + " encoded bits",
      "Message bits saved: " + (100 * (1 - bits.length / inputBits)).toFixed(2) + "%"].join("\n")});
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
      if (round === 10) result += "\nOriginal: " + value + "\nInput block: " + AES.hex(block) +
        "\nCiphertext: " + AES.hex(after) + "\n10 rounds · 16 bytes in → 16 bytes out";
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

const lessonTheory = {
  "Caesar Cipher": {
    type: "Substitution cipher",
    origin: "Julius Caesar used it in the first century BCE. The historian Suetonius described a shift of three letters in Caesar’s private letters.",
    purpose: "Hide a written message from readers who do not know the shift.",
    insight: "The key is a number. A shift of 26 brings every English letter back to its starting point.",
    source: "https://lexundria.com/suet_jul/56.6/r",
    reference: "Suetonius, Life of Julius Caesar, section 56",
    idea: "A Caesar cipher replaces each letter with another letter a fixed distance away. The shift is the key.",
    example: "Number the letters from A = 0 to Z = 25. With a shift of 3, Z becomes 25 + 3 = 28. Subtract 26 to wrap around to 2, which is C. To decrypt, move back by 3.",
    use: "This is useful for puzzles and learning substitution. There are only 25 nonzero shifts in English, so someone can try every key quickly.",
    tryIt: "Encrypt MEET with a shift of 3. Why do both E’s turn into H?",
    answer: "The same shift applies to every letter. Repeated letters keep their pattern, which gives clues about the original text."
  },
  "AES · Rounds & GCM": {
    type: "Symmetric block cipher",
    origin: "Joan Daemen and Vincent Rijmen designed Rijndael. NIST selected it in 2000 and published the Advanced Encryption Standard (AES) in 2001.",
    purpose: "Protect private data such as files and messages using a shared secret key.",
    insight: "AES-128, AES-192 and AES-256 use 10, 12 and 14 rounds respectively. The number in the name is the key size in bits. The block size stays at 128 bits.",
    source: "https://www.nist.gov/news-events/news/2001/12/commerce-secretary-announces-new-standard-global-information-security",
    reference: "NIST, announcement of the AES standard",
    idea: "AES uses the same secret key to encrypt and decrypt. It works on 16 bytes at a time. The key length determines how many rounds it runs.",
    example: "The grid starts with a key step. SubBytes replaces each byte, ShiftRows moves bytes across columns, and MixColumns combines bytes within a column. AddRoundKey then mixes in a key derived for that round. The last round skips MixColumns.",
    use: "The rounds demo uses AES-128 and a public example key. EncoVault uses AES-256 with GCM. GCM encrypts a series of counter values and combines the results with the message. It also creates a tag to detect changes. Each encryption with the same key needs a unique nonce.",
    tryIt: "Switch to the GCM tamper test. Why does changing just one bit stop the message from opening?",
    answer: "The receiver checks the tag against the data it received. The changed data fails that check, so the browser withholds the message."
  },
  "Run-length encoding": {
    type: "Lossless compression by repetition",
    origin: "RLE has no widely credited single inventor. A 1966 patent application already described it as an existing technique for computer and fax signals.",
    purpose: "Save space when the same value appears many times in a row.",
    insight: "A run ends as soon as the symbol changes. Sorting the input could create longer runs, but the decoder would lose the original order.",
    source: "https://patents.google.com/patent/US3484750A/en",
    reference: "Statistical Encoding, filed in 1966, background section",
    idea: "Run-length encoding (RLE) stores a group of identical symbols in a row as one symbol and a count. It is lossless, so decoding restores the exact input.",
    example: "AAAABBCCA becomes A × 4, B × 2, C × 2, A × 1. The last A starts a new run because two C’s separate it from the first group.",
    use: "RLE works well for simple images with large areas of one colour. A detailed photo changes colour often, so storing a count for every short run can make it larger.",
    tryIt: "Compare AAAABBBB with ABABABAB. Both have four A’s and four B’s. Which one needs fewer runs?",
    answer: "AAAABBBB needs two runs. ABABABAB needs eight. If each symbol and each count takes one byte, the outputs take 4 and 16 bytes respectively."
  },
  "Huffman coding": {
    type: "Lossless compression by frequency",
    origin: "David A. Huffman published his method in 1952 in a paper called A Method for the Construction of Minimum-Redundancy Codes.",
    purpose: "Reduce the average number of bits needed to represent each symbol.",
    insight: "When two symbols have the same count, either can go on the left. Two correct trees can produce different codes with the same total bit count.",
    source: "https://doi.org/10.1109/JRPROC.1952.273898",
    reference: "David A. Huffman, original paper (1952)",
    idea: "Huffman coding gives shorter bit patterns to frequent symbols. It counts symbols across the whole message, even when they appear far apart.",
    example: "In BANANA, A appears 3 times, N twice and B once. Join B and N to make a group of 3, then join it with A. One valid code is A = 0, B = 10, N = 11. This uses 3 × 1 + 1 × 2 + 2 × 2 = 9 bits.",
    use: "ZIP uses Huffman coding as part of DEFLATE. A decoder needs the codes too, so storing a code table can outweigh the savings on short messages.",
    tryIt: "How can a decoder read 100110110 without spaces between codes?",
    answer: "No complete code starts another code. Follow the tree until you reach a symbol, then return to the top. With the example codes, 10 · 0 · 11 · 0 · 11 · 0 spells BANANA."
  }
};

function theoryPanel(name) {
  const theory = lessonTheory[name];
  return `<aside class="lesson-theory">
    <p>${theory.idea}</p>
    <details>
      <summary>History, purpose and examples</summary>
      <dl class="lesson-facts">
        <div><dt>Type</dt><dd>${theory.type}</dd></div>
        <div><dt>Purpose</dt><dd>${theory.purpose}</dd></div>
        <div><dt>Origins and dates</dt><dd>${theory.origin} <a href="${theory.source}" target="_blank" rel="noopener noreferrer">${theory.reference} ↗</a></dd></div>
        <div><dt>Key idea</dt><dd>${theory.insight}</dd></div>
      </dl>
      <h3>How it works</h3>
      <p>${theory.example}</p>
      <h3>Uses and limits</h3>
      <p>${theory.use}</p>
      <details>
        <summary>${theory.tryIt}</summary>
        <p>${theory.answer}</p>
      </details>
    </details>
  </aside>`;
}

function startLesson(root, name) {
  const aes = name.startsWith("AES");
  const caesar = name.startsWith("Caesar");
  const sample = {"Caesar Cipher":"ZAP","AES · Rounds & GCM":"HELLO","Run-length encoding":"aaabbcc","Huffman coding":"BANANA"}[name];
  root.innerHTML = `<section class="work-card lesson"><h2>${aes ? "Inside AES" : escapeHTML(name)}</h2>
    ${theoryPanel(name)}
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
