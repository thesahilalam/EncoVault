# EncoVault

A browser-based website for protecting files, reducing file sizes and learning how encryption and compression work. Built as a seventh-semester **Data Encryption and Compression** project.

**[Open EncoVault](https://encovault.vercel.app/)** · [File vault](https://encovault.vercel.app/encryption-decryption.html) · [Compression](https://encovault.vercel.app/compression.html) · [Simulations](https://encovault.vercel.app/simulation.html)

![EncoVault home page with links to the file vault, compression and simulations](docs/home.png)

## Protect and restore files

1. Open **Encryption/Decryption → Lock files**. Select files or a folder.
2. Enter and confirm a password. Choose **Balanced** or **High protection**. Both use AES-256-GCM. They derive the key from your password using PBKDF2-SHA-256 with 600,000 or 900,000 iterations respectively.
3. Optionally enable **Compress before locking**. EncoVault uses lossless gzip only if it reduces the size.
4. Save the `.encovault` archive. To restore it, choose **Unlock files**, select the archive and enter the same password.

A single file downloads in its original format. Folders and multi-file vaults download as a ZIP with the original file paths. The result shows input size, output size, processing time and a repeat download button.

**Keep your password safe.** EncoVault cannot recover it. Use a long, unique passphrase and check that your archive opens before removing the originals.

## Compress files

Select one supported media file, adjust **Compression strength** and click **Preview compressed size**. The browser creates the output first, so you can compare its actual size with the original before downloading. A strength of 70 does not guarantee a 70% reduction.

| Input | Output | What changes |
| --- | --- | --- |
| JPG, PNG, WebP, BMP, AVIF | WebP | Keeps dimensions and adjusts image quality. Animation becomes a single frame. |
| PDF up to 110 MiB | PDF | Recompresses eligible embedded JPEG images. Text-only PDFs may barely shrink. Signed PDFs are rejected. |
| MP4, MOV, M4V, WebM, MKV, AVI up to 500 MiB | MP4 | Encodes H.264 video and the first audio track as AAC. Stronger settings may reduce resolution. Subtitles are omitted. |
| Files or folders | ZIP | Lossless storage with DEFLATE when useful. Choose **Decompress** to extract a ZIP. |

These limits apply to input files. Available memory, video duration and device speed affect what your browser can finish. If a preview is larger than the original, keep the original or try a stronger setting.

## Learn with four simulations

Each lesson includes history, a worked example, a practice question and step controls. Try these examples on the [simulation page](https://encovault.vercel.app/simulation.html).

| Lesson | Try it |
| --- | --- |
| Caesar cipher | Shift `ZAP` forward by 3 to get `CDS`. Reverse the shift to recover the input. |
| AES | Follow a 16-byte block through 10 AES-128 rounds. Switch to AES-GCM to see why changing one bit causes authentication to fail. |
| Run-length encoding | Encode `aaabbcc` as `a3b2c2`. This saves 1 of 7 UTF-8 bytes (14.29%) in the demo format. |
| Huffman coding | Build a tree for `BANANA`. The encoded message takes 9 bits, excluding the code table and padding. |

## Run locally

Use Node.js 22.12 or newer and npm. Run these commands from a terminal:

```sh
git clone https://github.com/thesahilalam/EncoVault.git
cd EncoVault
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The website runs without a Python server. Use `npm run build` to generate `dist/`. Vercel serves `frontend/` after the build copies the media libraries into place.

## How the website works

- [Page controller](frontend/app.js) connects the four HTML pages to classic JavaScript files and a shared [light theme](frontend/styles.css).
- [Vault code](frontend/js/archive.js) uses the browser’s Web Crypto API. [ZIP utilities](frontend/js/zip.js) package restored folders and check archive integrity.
- [Media worker](frontend/js/media-worker.js) loads pdf-lib or FFmpeg WebAssembly on demand. The website processes selected files on your device. The first video preview downloads the encoder.
- [Interactive lessons](frontend/js/lessons.js) use a separate [teaching implementation of AES](frontend/js/aes.js) to show intermediate round values.
- [Optional FastAPI backend](backend/app/main.py) provides additional learning endpoints for local experiments. To explore them, install `backend/requirements.txt` in a Python virtual environment and run `python -m uvicorn app.main:app --app-dir backend --port 8000` from the repository root. Open [API documentation](http://localhost:8000/docs). Data submitted through these endpoints goes to the local server.

## Learn

Open `learn.html` for the **Knowledge Tree** and **How EncoVault Works**. Search for a topic, expand a branch or follow a link to a simulation. The workflow view explains how the browser locks and restores files and how it chooses between media conversion and ZIP.
