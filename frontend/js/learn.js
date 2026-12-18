// Each leaf has a short explanation, an example and optional links to live tools.
const topics = {
  "Data security": {
    "Security goals": [
      ["Confidentiality", "Confidentiality means keeping information private. Only people with permission should be able to read it, even if somebody else gets a copy.", "A hospital sends a blood test report through a patient portal. You sign in to see your results, and another patient cannot open them.", "vault"],
      ["Integrity", "Integrity means information stays accurate and changes only when it should. A check can warn you if someone edits a file or a transfer damages it.", "A university signs a digital marksheet. If someone changes a grade, the signature check fails when an employer verifies it.", "vault"],
      ["Availability", "Availability means people can reach a service or file when they need it. Backups and spare systems help keep it working during failures.", "A shop keeps a backup internet connection. If the main line fails, the cashier can still accept card payments."],
      ["Authentication", "Authentication checks that someone is who they claim to be. A password, a physical key or a fingerprint can help prove identity.", "An ATM checks your bank card and PIN before it lets you withdraw cash."]
    ]
  },
  "Encryption": {
    "Classical ciphers": [
      ["Caesar cipher", "Each letter moves the same number of places through the alphabet. After Z the count starts again at A. Moving backwards by the same amount restores the text.", "A treasure hunt clue says FDW. Moving each letter back three places gives CAT, so the next clue is near the cat statue. This rule is easy to guess.", "", "caesar"],
      ["Vigenère cipher", "A repeating keyword changes how far each letter moves. With A meaning zero and B meaning one, the key AB alternates between no shift and a shift of one.", "In a classroom puzzle, a student writes BOOK as BPOL. The partner repeats AB and reverses the moves."]
    ],
    "Symmetric encryption · one shared key": [
      ["DES", "The Data Encryption Standard is an older way to lock information with a shared key. Its 56-bit key is too short to protect sensitive data today.", "An office finds old backups marked DES. The team restores them on a trusted system and makes new encrypted backups using AES.", "legacy"],
      ["AES", "The Advanced Encryption Standard uses the same secret key to lock and unlock data. It works on 16 bytes at a time and mixes them through several rounds.", "A laptop encrypts its drive with AES. If the laptop is stolen while powered off, removing the drive alone does not reveal the documents.", "vault", "aes"],
      ["AES-128", "This version of AES uses a key with 128 bits. A bit is a 0 or a 1. AES-128 mixes each 16-byte group through ten rounds.", "A phone and a Wi-Fi router using WPA2 with AES-CCMP can use a 128-bit key to protect the data travelling between them.", "", "aes"],
      ["AES-192", "This version uses a 192-bit key and twelve rounds. The key is longer than in AES-128, but each group of data is still 16 bytes.", "A records team receives a backup marked AES-192. Its recovery software must support that key length to open the backup."],
      ["AES-256", "This version uses a 256-bit key and fourteen rounds. The number describes the key length, not the size of a file it can protect.", "An accountant locks a backup of tax records with AES-256. The backup may contain thousands of files, all protected by a key of the same length.", "vault"]
    ],
    "Asymmetric encryption · two keys": [
      ["RSA", "RSA uses a pair of linked keys. A public key can protect a short secret that only the matching private key can recover. A shared secret can then protect a large file.", "A supplier sends a contract through an encrypted email system. The system protects the contract with a temporary key and uses the recipient’s public RSA key to protect that key."]
    ],
    "Ways to use a block cipher": [
      ["ECB", "Electronic Codebook mode locks each group of data separately. Equal groups give equal results under the same key, which can reveal patterns.", "In a classroom demonstration, a picture with large areas of one colour still shows a faint outline after ECB encryption. This is why ECB is unsuitable for private images.", "legacy"],
      ["CBC", "Cipher Block Chaining links each group to the encrypted group before it. A fresh starting value changes the first group. A separate check is needed to detect edits.", "An older backup app saves the same form twice. The encrypted copies look different because each save starts with a fresh random value."],
      ["GCM", "Galois/Counter Mode encrypts data and makes a short check value called a tag. The receiver checks this seal before trusting the data.", "During an online payment, a secure connection using AES-GCM rejects a changed message instead of passing altered details to the bank.", "vault", "aes"]
    ]
  },
  "Hashing and passwords": {
    "Digital fingerprints": [
      ["MD5", "MD5 makes a short digital fingerprint of a file. Different files can have the same MD5 value, so it is unsafe as proof that a file is genuine.", "An old download page lists only an MD5 value. For a software update, look for a verified publisher signature before installing it.", "legacy"],
      ["SHA-256", "SHA-256 turns any amount of data into a fingerprint 256 bits long. Even a small change usually produces a very different result. A fingerprint cannot be used to read the original file.", "A student downloads a large operating system image. They compare its SHA-256 value with the one on the publisher’s trusted website before installing it.", "vault"]
    ],
    "Protecting a password": [
      ["Salt", "A salt is a fresh random value mixed with a password before a calculation. It can be stored openly and helps keep equal passwords from producing equal results.", "Two students choose the same password for a campus portal. Their accounts still have different stored password checks because each received a different salt.", "vault"],
      ["PBKDF2", "PBKDF2 turns a password and a salt into a key. It repeats a calculation many times, which makes each password guess take more work.", "A password manager uses PBKDF2 when you open your vault. A brief wait during sign-in also makes repeated guesses more expensive.", "vault"],
      ["HMAC", "A hash-based message authentication code is a short check made with a shared secret. It helps the receiver check who could have sent a message and whether it changed. It does not hide the words.", "A payment provider sends an online shop a payment confirmation. The shop verifies its HMAC before marking the order as paid."]
    ]
  },
  "Data compression": {
    "Lossless · restore every byte": [
      ["RLE", "Run-length encoding records a value and how often it appears in a row. It works well for long runs. Adding a count to every single value can make the result larger.", "A parking sensor reports empty for 60 minutes. A log can store “empty × 60” in place of 60 identical readings when the interval is fixed.", "", "rle"],
      ["Huffman coding", "Huffman coding gives frequent symbols short codes and rarer ones longer codes. The reader uses the same code list to turn the bits back into symbols.", "A weather station sends mostly “sunny” readings. Giving sunny a one-bit code and longer codes to rain and snow can reduce the daily message size.", "compress", "huffman"],
      ["LZW", "LZW builds a numbered list of patterns as it reads data. When a pattern appears again, the encoder can send its number. The decoder builds the same list.", "A GIF of a waving flag contains many repeated colour sequences. LZW can replace those sequences with shorter numbers."],
      ["LZ77", "LZ77 looks for a matching piece of data that appeared recently. A short instruction tells the reader how far to look back and how much to copy.", "An attendance sheet repeats the same department name on many rows. A compressor can point back to the earlier name each time.", "compress"],
      ["DEFLATE", "DEFLATE combines pattern matching with short codes for common values. It can also store data directly when compression would add too much overhead.", "A teacher puts similar worksheets into a ZIP. DEFLATE can shrink repeated text inside each worksheet while keeping every answer intact.", "compress"]
    ],
    "Lossy · trade detail for size": [
      ["Image compression", "Lossy image compression saves space by keeping less detail. Stronger settings can make edges or textures look blurry, especially when you zoom in.", "A travel blogger reduces a photo for a mobile page. The page loads faster, but they keep the original for a large print.", "compress"],
      ["Audio compression", "Lossy audio compression reduces the data needed for sound. It can leave out quiet details that people are less likely to hear beside louder sounds.", "A podcast app offers a data-saving download. Voices remain clear, but soft background music may sound less detailed."],
      ["Video compression", "A video is a sequence of pictures called frames. A video encoder can reuse parts of earlier frames and record changes instead of saving every picture in full.", "In a recorded lecture, the teacher moves while most of the whiteboard stays still. Reusing the board image can save space.", "compress"]
    ]
  },
  "File formats and codecs": {
    "Images and documents": [
      ["JPEG", "JPEG is a common format for photographs. It usually saves space by dropping fine detail. Repeated editing and saving can reduce quality further.", "A photographer sends small JPEG previews to a client and keeps the original photos for editing.", "compress"],
      ["PNG", "PNG stores an image without losing pixel detail. It can also keep parts of the picture transparent, which is useful for logos and icons.", "A designer places a transparent college logo over a coloured poster. The background shows through and the lettering stays sharp.", "compress"],
      ["WebP", "WebP is an image format that supports both exact copies and smaller copies with some loss of detail. The chosen settings determine the trade-off.", "An online store uses small WebP product photos so a whole page of shoes loads faster on mobile data.", "compress"],
      ["PDF", "A PDF keeps the layout of a document together with its text and images. Scanned pages often take more space than typed text because each page is a picture.", "A student scans a signed form for an application. Reducing the scan quality a little can bring the PDF below the upload limit while keeping the signature readable.", "compress"]
    ],
    "Audio and video": [
      ["MP3", "MP3 makes sound files smaller by leaving out some audio detail. Smaller files use less storage, but very low quality can make music sound rough.", "A commuter downloads a week of podcasts as MP3 files to listen without a mobile connection."],
      ["AAC", "Advanced Audio Coding is a way to compress sound. It can carry speech or music using fewer bits than an uncompressed recording.", "A recorded video lesson has an AAC audio track. The teacher’s voice can travel with the video without taking as much space as the original microphone recording.", "compress"],
      ["MP4", "MP4 is a container that holds different tracks together. The video, sound and subtitles inside may each use a different format.", "A phone saves a clip as an MP4 file containing H.264 video and AAC sound. A player needs to understand both tracks to play it properly.", "compress"],
      ["H.264", "H.264 is a codec, a method for storing and reading video. It reduces repeated information within and between pictures.", "A security camera records an empty corridor for hours. H.264 can reuse the still background and spend more data on people walking past.", "compress"]
    ],
    "Archives": [
      ["ZIP", "ZIP puts files and folders into one package. It can compress each file separately and restore its exact contents later. A regular ZIP does not automatically protect files with a password.", "A student sends a website folder as one ZIP. After extraction, the images and pages are still in their original folders.", "compress"],
      ["GZIP", "Gzip compresses one stream of data without losing any bytes. A browser can unpack that stream automatically as it receives a web page.", "A news server sends a compressed article over a slow connection. The browser unpacks the text before showing it to the reader.", "vault"]
    ]
  },
  "Measuring compression": {
    "Size and speed": [
      ["Original size", "This is how much space the input takes before any changes. It is the starting point for measuring what you saved.", "A camera photo is 10 MB before you prepare it for a college portal. That 10 MB is the original size.", "compress"],
      ["Compressed size", "This is the size of the new copy after processing. It includes the information needed to read the file again.", "The portal accepts files up to 5 MB. Your 10 MB photo now takes 4 MB, so the new copy fits.", "compress"],
      ["Compression ratio", "Divide the original size by the new size using the same units. A larger ratio means the file became smaller relative to its starting size.", "A 10 MB photo becomes 4 MB. Dividing 10 by 4 gives a ratio of 2.5 to 1."],
      ["Space saved", "Subtract the new size from the original to find the space saved. Divide the saving by the original size and multiply by 100 to get a percentage.", "Reducing a photo from 10 MB to 4 MB saves 6 MB. That frees 60% of the original space.", "compress"],
      ["Processing time", "This measures how long the device spends doing the work. File size, settings and device speed can all change the result.", "A laptop takes 30 seconds to shrink a video while a phone takes a minute for the same clip. Both can still produce the same file size.", "compress"],
      ["Bitrate", "Bitrate tells you how many bits of sound or video are used per second. For the same duration, a lower average bitrate usually gives a smaller file.", "A one-minute voice recording at 64 kilobits per second uses about 480 kilobytes before file overhead. Doubling the bitrate roughly doubles that size."]
    ],
    "Why results differ": [
      ["Redundancy", "Redundancy means information repeats or can be predicted from what came before. A compressor can describe the pattern once and reuse it.", "A shop prints the same address on every receipt in a daily report. A text compressor can reuse the repeated address."],
      ["Entropy", "Entropy measures how uncertain a symbol is on average. If one result happens almost every time, it takes less information to describe than equally likely results.", "A sensor that almost always reads zero is easier to predict than a fair coin toss. Its readings can often be stored with fewer bits."]
    ]
  },
  "Cyber attacks": {
    "Understanding risk": [
      ["Threat", "A threat is something that could cause harm. It may come from a person, a mistake or an event such as a power failure.", "A lost phone could expose private photos if a stranger picks it up. The possibility of someone reading them is a threat."],
      ["Vulnerability", "A vulnerability is a weakness in a system or process. It makes it easier for a threat to cause damage.", "A shared library computer leaves the last visitor signed in. The next visitor could see their account. Automatic sign-out reduces this risk."],
      ["Attack", "An attack is a deliberate attempt to read, change or disrupt something without permission. An attempt can be an attack even if it fails.", "A stranger tries to take over a student’s email. The sign-in is blocked and the student receives an alert."]
    ],
    "Passive attacks · watching": [
      ["Eavesdropping", "A passive attack observes information without changing it. Eavesdropping means listening to a private exchange without permission.", "Someone overhears a caller reading a banking code aloud in a crowded train. Keeping codes private protects the account."],
      ["Traffic analysis", "Even when a message is encrypted, the timing and amount of data may reveal patterns. Studying those patterns is called traffic analysis.", "A network operator sees a large flow of data every night at midnight. It could be a backup, but the pattern alone cannot reveal the files."]
    ],
    "Active attacks · changing or disrupting": [
      ["DoS", "Denial of service makes a system too busy or otherwise unable to serve real users. It affects availability even if no private data is stolen.", "A ticket site stops responding during a deliberate flood of requests. A normal rush of fans can look similar, so staff check the cause before calling it an attack."],
      ["DDoS", "Distributed denial of service is a disruption caused by traffic from many devices at once. Blocking one source may do very little.", "An online class platform receives unwanted traffic from many networks. Its hosting provider filters the flood so students can rejoin."],
      ["IP spoofing", "An IP address works like a network return address. Spoofing means putting a false source address on a packet, so the listed sender may be misleading.", "A campus network receives messages that claim to come from a local printer but arrive from outside. The router can reject that mismatch."],
      ["Replay attack", "A replay attack sends a previously valid message again to repeat an action. A system can reject messages it has already accepted.", "A payment service receives the same signed transfer request twice. It recognises the transaction number and charges the customer only once."],
      ["Man-in-the-middle attack", "A person or system secretly sits between two parties and tries to read or change their messages. You may also hear this called a MITM attack.", "A browser warns that it cannot verify a banking site’s certificate. The warning might have several causes. The customer stops before entering any details."]
    ],
    "Common online scams and malware": [
      ["Phishing", "Phishing uses a convincing message to trick someone into sharing information or taking an unsafe action. The message may copy the name and look of a familiar organisation.", "An email says your scholarship will expire unless you sign in immediately. Open the college portal yourself and check the notice there."],
      ["Malware", "Malware is software designed to harm a device, steal information or take control without permission. It may pretend to be a useful app.", "An unofficial notes app asks to read every text message. The student declines the permission and checks for an official alternative."],
      ["Ransomware", "Ransomware is malware that blocks access to files or systems and demands payment. Some incidents also involve stolen data.", "An office can no longer open its invoices and sees a ransom demand. Staff isolate affected devices, contact IT and restore verified backups."]
    ]
  },
  "Cryptanalysis": {
    "Reading patterns": [
      ["Cryptanalysis", "Cryptanalysis studies what can be learned about a hidden message without being given the secret key. It helps researchers understand the limits of encryption methods.", "A teacher gives the class a coded postcard. Students compare the patterns in the puzzle and discuss why a simple letter swap gives little privacy."],
      ["Brute force", "Brute force means considering possible answers until one fits. The number of possible answers makes a big difference to how much effort this takes.", "A toy lock with one decimal wheel has only ten positions. A lock with four such wheels has 10,000 possible settings. This is why the size of the choice matters."],
      ["Frequency analysis", "Frequency analysis looks at how often symbols appear. In a simple letter substitution, repeated letters can leave clues about the language. A short message may be misleading.", "In a newspaper puzzle, one symbol appears far more often than the others. It might stand for a common letter such as E, but the count alone cannot prove that."]
    ],
    "What information is available?": [
      ["Ciphertext-only", "Ciphertext is the unreadable result of encryption. In a ciphertext-only study, the person analysing a message has only the encrypted material.", "A museum has a coded diary with no translation. The curator can see repeated marks but does not know what any sentence originally said."],
      ["Known plaintext", "Plaintext means the original readable message. In this setting, a researcher already has some matching original and encrypted text.", "An archive contains a coded telegram and its original greeting. A historian knows that one pair, but the rest of the telegram remains unknown."],
      ["Chosen plaintext", "This is a way of describing a security test. The tester can choose a message and see its encrypted form, while the secret key stays hidden.", "A classroom cipher box lets students submit their own words and returns coded cards. The class discusses how this differs from receiving a single mystery card."],
      ["Chosen ciphertext", "This describes a test where a researcher can ask for selected coded messages to be decoded, with restrictions on the challenge message. It helps explain why systems should reject invalid messages carefully.", "In a classroom game, a referee reads selected coded cards aloud but keeps the challenge card sealed. The class compares what is known in each version of the game."]
    ]
  },
  "Network security": {
    "Connections and websites": [
      ["Network security", "Network security protects connected devices and the information they exchange. It controls access, keeps private messages confidential and helps services stay available.", "A college gives visitors a separate Wi-Fi network. Guests can browse the web without reaching the staff records system."],
      ["TLS", "Transport Layer Security protects information while it travels between two systems. It checks the identity of the server and helps detect changes during the trip.", "A student uploads an assignment. TLS protects the document as it crosses the campus network on its way to the portal."],
      ["HTTPS", "HTTPS is the protected form of web communication. It uses TLS to secure the connection to the domain in your address bar. A secure connection alone cannot prove a shop is honest.", "Before paying fees, check that the address belongs to your college and uses HTTPS. A lookalike domain can have HTTPS too."],
      ["Digital certificate", "A certificate links a website name to a public key. Your browser checks the name, the dates and whether it trusts the organisation that issued the certificate.", "A school forgets to renew its certificate. Visitors see a warning even though the site looks familiar. They wait for the school to correct it before signing in."],
      ["SSH", "Secure Shell creates an encrypted connection for managing another computer. It lets an authorised person work remotely without sending commands as readable text across the network.", "A lab administrator uses SSH to check a university server from another building. They verify the server’s identity before signing in."]
    ],
    "Protecting accounts and messages": [
      ["Multi-factor authentication (MFA)", "MFA asks for more than one kind of proof. A password is something you know. A security key is something you have. Two passwords alone are still one kind of proof.", "A staff member signs in with a password and a physical security key. A person who knows only the password cannot finish that sign-in."],
      ["End-to-end encryption", "The sender’s device locks the message and the intended recipient’s device opens it. The service carrying the message normally cannot read its contents.", "Two friends send a private message through an end-to-end encrypted chat. Someone who can open either unlocked phone may still read the conversation."]
    ]
  },
  "Firewalls, VPNs and monitoring": {
    "Controlling access": [
      ["Firewall", "A firewall checks network traffic against rules and decides what can pass. It can protect one computer or a whole network. Allowed traffic can still contain unsafe content.", "A café lets customers browse the internet through guest Wi-Fi. Its firewall blocks guest devices from connecting to the cash register."],
      ["Packet filtering", "A packet is a small piece of network data. A packet filter checks basic labels such as the sender, destination and type of connection against a rule.", "A school network allows visitors to reach its public website while blocking connections to internal administrative services."],
      ["Stateful firewall", "A stateful firewall remembers active connections. It can recognise replies to a request made from inside the network and treat unexpected incoming traffic differently.", "You open a weather site from home. The firewall allows the forecast to come back because your device started that conversation."]
    ],
    "Private connections": [
      ["VPN", "A virtual private network creates an encrypted connection from your device to a VPN server. It can protect traffic on the way to that server. It does not make every website safe or make you anonymous.", "A researcher working from a hotel uses the university VPN to reach a private library catalogue. They still need to sign in to the library."],
      ["Remote access VPN", "A remote access VPN connects one authorised device to a private network from another location. The organisation decides which services the user can reach.", "An employee working from home connects to the office VPN and opens a shared project folder that is unavailable on the public internet."],
      ["Site-to-site VPN", "A site-to-site VPN connects two private networks through an encrypted link. Network equipment handles the connection for the people at both locations.", "Two branches of a clinic share an appointment system. Their network gateways protect the traffic between the buildings."]
    ],
    "Detection and prevention": [
      ["IDS", "An intrusion detection system watches for suspicious activity and sends an alert. A person or another tool decides what to do next. An alert can also be a false alarm.", "A hospital IDS notices an unusual surge of connections from a workstation. IT staff check whether it is a scheduled update or a real incident."],
      ["IPS", "An intrusion prevention system checks traffic as it passes and can block activity that breaks a security rule. It can react quickly, but a poor rule can interrupt legitimate work.", "A company IPS blocks traffic matching a known harmful pattern. Staff review the alert and check that ordinary customer requests still work."],
      ["IDS vs IPS", "An IDS mainly reports what it sees. An IPS can also stop traffic. Both need well-chosen rules and regular review.", "Think of a museum alarm and an automatic barrier. The alarm calls a guard, while the barrier can stop entry before the guard arrives."]
    ]
  }
};

const branches = document.querySelector("#branches");
const article = document.querySelector("#topic");
const search = document.querySelector("#topic-search");
const leaves = [];

function selectTopic(entry) {
  const {button, path, data} = entry;
  const [name, meaning, example, tool, lesson] = data;
  for (const item of leaves) item.button.setAttribute("aria-pressed",String(item===entry));
  const vault = tool==="vault";
  const used = vault || tool==="compress";
  const badge = used ? "Used in EncoVault" : tool==="legacy" ? "Legacy" : !lesson ? "Reference only" : "";
  article.innerHTML = `
    <p class="learn-path">${path.join(" › ")}</p>
    <h2>${name}</h2>
    <div class="learn-badges">${badge ? `<span class="${used?"used":tool||""}">${badge}</span>` : ""}
      ${lesson ? "<span>Simulation available</span>" : ""}</div>
    <p>${meaning}</p>
    <div class="learn-example"><strong>Real-life example</strong><p>${example}</p></div>
    <div class="learn-links">
      ${lesson ? `<a class="browse-button" href="simulation.html#${lesson}">Open simulation →</a>` : ""}
      ${used ? `<a href="${vault?"encryption-decryption":"compression"}.html">${vault?"Open file vault":"Open compression"} →</a>` : ""}
    </div>`;
  if (mobile.matches) {
    button.after(article);
  }
}

function branch(parent, title) {
  const node = document.createElement("details");
  node.innerHTML = `<summary>${title}</summary><div class="tree-line"></div>`;
  parent.append(node);
  return node;
}

for (const [category, groups] of Object.entries(topics)) {
  const main = branch(branches,category);
  for (const [group, items] of Object.entries(groups)) {
    const sub = branch(main.lastElementChild, group);
    for (const data of items) {
      const button = document.createElement("button");
      button.textContent = data[0];
      const entry = {button, data, path:[category,group], main, sub};
      button.onclick = () => {
        selectTopic(entry);
        if (mobile.matches) button.scrollIntoView({block:"start"});
      };
      sub.lastElementChild.append(button);
      leaves.push(entry);
    }
  }
}

const mobile = matchMedia("(max-width: 760px)");
function placeArticle() {
  const active = leaves.find(item=>item.button.getAttribute("aria-pressed")==="true");
  if (mobile.matches && active) active.button.after(article);
  else document.querySelector("#tree").append(article);
}
mobile.addEventListener("change",placeArticle);

function filterTopics() {
  const query = search.value.trim().toLowerCase();
  const matches = leaves.filter(item=>{
    const found = [...item.path,...item.data.slice(0,3)].join(" ").toLowerCase().includes(query);
    item.button.hidden = !found;
    return found;
  });
  for (const node of branches.querySelectorAll("details")) {
    node.hidden = !node.querySelector("button:not([hidden])");
    node.open = Boolean(query) && !node.hidden;
  }
  document.querySelector("#no-match").hidden = Boolean(matches.length);
  article.hidden = !matches.length;
  if (matches.length) {
    const selected = matches.find(item=>item.data[0].toLowerCase()===query)
      || matches.find(item=>item.data[0].toLowerCase().includes(query)) || matches[0];
    if (!query) selected.main.open = selected.sub.open = true;
    selectTopic(selected);
  }
}
search.oninput=filterTopics;
for (const id of ["expand","collapse"]) {
  document.getElementById(id).onclick=()=>{
    for (const node of branches.querySelectorAll("details:not([hidden])")) node.open=id==="expand";
  };
}
filterTopics();

const workflows = [
  ["Lock a file","encryption-decryption.html","Open file vault",[
    ["Choose files or a folder","For a folder, EncoVault keeps the file paths together so they can be restored later."],
    ["Create a key","Enter and confirm your password. The browser adds a fresh random salt and uses PBKDF2 with SHA-256 to make a key. Balanced runs 600,000 rounds. High protection runs 900,000."],
    ["Try compression if selected","The browser tries gzip before encryption. It keeps the compressed version only when it is smaller."],
    ["Lock and download","AES-256-GCM hides the contents and adds a seal to detect changes. Save the .encovault file and keep your password safe. EncoVault cannot recover it."]
  ]],
  ["Unlock a file","encryption-decryption.html#unlock","Open unlock tool",[
    ["Select the archive","Choose your .encovault file. The browser reads the settings stored with it."],
    ["Enter the same password","The browser uses the saved salt and settings to rebuild the key."],
    ["Check the seal","The browser checks the file as it unlocks it. A wrong password or damaged file stops the process."],
    ["Restore the original","The browser reverses any gzip compression. A single file downloads directly. A folder or group of files downloads as a ZIP with the original paths."]
  ]]
];
document.querySelector("#works").innerHTML = `
  <div class="learn-flows">${workflows.map(([title,url,action,steps])=>`
    <article class="work-card"><h2>${title}</h2><ol>${steps.map(([label,description])=>`
      <li><strong>${label}</strong><p>${description}</p></li>`).join("")}</ol>
      <a href="${url}">${action} →</a></article>`).join("")}</div>
  <article class="work-card media-flow"><h2>Compress a file</h2>
    <p>Choose a file. Your browser checks its type and shows the available options.</p>
    <div class="media-paths">
      <div><strong>Image → WebP</strong><p>Canvas turns the picture into a WebP copy. Higher compression can blur fine details.</p></div>
      <div><strong>PDF → PDF</strong><p>pdf-lib finds suitable JPEG images to shrink. Text-only files may barely change. Limit: 110 MiB.</p></div>
      <div><strong>Video → MP4</strong><p>FFmpeg runs in the browser. It creates H.264 video and keeps the first audio track as AAC. Limit: 500 MiB.</p></div>
      <div><strong>Any files → ZIP</strong><p>For folders or several files, the browser creates a ZIP. Choose ZIP for an exact copy of a single file too.</p></div>
    </div>
    <p><strong>Compare and save.</strong> For media, adjust the strength and preview the size before downloading. ZIP downloads directly. Keep the original if the new file is larger or the quality drops too much.</p>
    <a href="compression.html">Open compression →</a>
  </article>
  <p class="learn-privacy">Your files and passwords stay on your device during these steps.</p>`;

const tabs = [...document.querySelectorAll(".learn-tabs button")];
function showTab(selected) {
  for (const tab of tabs) {
    const active=tab===selected;
    tab.classList.toggle("active",active);
    tab.setAttribute("aria-selected",String(active));
    tab.tabIndex=active?0:-1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden=!active;
  }
}
for (const tab of tabs) {
  tab.onclick=()=>showTab(tab);
  tab.onkeydown=event=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
    event.preventDefault();
    const target=event.key==="Home"?tabs[0]:event.key==="End"?tabs[1]:tabs.find(item=>item!==tab);
    showTab(target);
    target.focus();
  };
}
