"""
EncoVault Backend — main.py
============================
Entry point for the FastAPI application. Configures CORS, registers API
routers and exposes a metadata endpoint that lists every supported algorithm.

Design note: All heavy logic lives in services/ and algorithms/. The routes
here are thin orchestration layers so that the core logic remains testable
independently of the HTTP layer.
"""

import os
import subprocess
import tempfile
from pathlib import Path
from fastapi import HTTPException, UploadFile, Response, Query
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

# Import routers
from app.api.routes_encrypt import router as encrypt_router
from app.api.routes_compress import router as compress_router
from app.api.routes_process import router as process_router

# Import algorithm info helpers for the /api/algorithms metadata endpoint
from app.algorithms import caesar, aes, rsa_algo, rle, huffman, lzw

# ---------------------------------------------------------------------------
# App initialisation
# ---------------------------------------------------------------------------

app = FastAPI(
    title="EncoVault API",
    description="Educational API for exploring encryption and compression algorithms.",
    version="1.0.0",
)

# ---------------------------------------------------------------------------
# CORS is limited to the local app and common local development server ports.
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8000", "http://127.0.0.1:8000",
        "http://localhost:5500", "http://127.0.0.1:5500",
        "http://localhost:3000", "http://127.0.0.1:3000",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers — each router is mounted under /api so the frontend always targets
# /api/<resource>.
# ---------------------------------------------------------------------------

app.include_router(encrypt_router, prefix="/api")
app.include_router(compress_router, prefix="/api")
app.include_router(process_router, prefix="/api")


@app.post("/api/optimize/{kind}")
def optimize(kind: str, file: UploadFile, strength: int = Query(50, ge=1, le=100)):
    if kind not in ("pdf", "video"):
        raise HTTPException(400, "Choose PDF or video.")
    if not file.size or file.size > 250 * 1024 * 1024:
        raise HTTPException(413, "Choose a non-empty file up to 250 MB.")
    try:
        if kind == "pdf":
            import pymupdf
            with pymupdf.open(stream=file.file.read(), filetype="pdf") as doc:
                if doc.needs_pass or doc.get_sigflags() > 0:
                    raise HTTPException(400, "Choose an unsigned, unlocked PDF.")
                dpi = 240 - strength * 3 // 2
                doc.rewrite_images(dpi_threshold=dpi + 10, dpi_target=dpi,
                                   quality=95 - strength // 2)
                data = doc.tobytes(garbage=4, deflate=True, use_objstms=1)
                return Response(data, media_type="application/pdf")

        import imageio_ffmpeg
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "input"
            output = Path(folder) / "output.mp4"
            with source.open("wb") as dest:
                while chunk := file.file.read(1024 * 1024):
                    dest.write(chunk)
            height = 1080 if strength < 40 else 720 if strength < 75 else 480
            subprocess.run([
                imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-nostdin",
                "-protocol_whitelist", "file", "-format_whitelist", "mov,matroska,webm,avi",
                "-i", str(source), "-map", "0:V:0", "-map", "0:a:0?",
                "-vf", f"scale=-2:trunc(min(ih\\,{height})/2)*2",
                "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p",
                "-crf", str(19 + strength // 5), "-c:a", "aac", "-b:a", "96k",
                "-movflags", "+faststart", str(output)
            ], check=True, timeout=600, stderr=subprocess.PIPE)
            return Response(output.read_bytes(), media_type="video/mp4")
    except ImportError:
        raise HTTPException(503, "Install the media dependencies from backend/requirements.txt.")
    except subprocess.TimeoutExpired:
        raise HTTPException(408, "Video processing timed out. Try a shorter clip.")
    except (RuntimeError, ValueError, OSError, subprocess.CalledProcessError):
        raise HTTPException(400, "Cannot read this file. Check its format and try again.")


@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "EncoVault API running"}

# ---------------------------------------------------------------------------
# Algorithm metadata endpoint
# Returns rich information about every supported algorithm so the frontend
# can render informational cards without hard-coding the data.
# ---------------------------------------------------------------------------

@app.get("/api/algorithms")
def list_algorithms():
    """Return metadata for all supported encryption and compression algorithms."""
    return {
        "encryption": [
            caesar.get_info(),
            aes.get_info(),
            rsa_algo.get_info(),
        ],
        "compression": [
            rle.get_info(),
            huffman.get_info(),
            lzw.get_info(),
        ],
    }

# ---------------------------------------------------------------------------
# Mount Frontend as Static Files (Single-server convenience for 1-click run)
# ---------------------------------------------------------------------------
FRONTEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../frontend"))
if os.path.isdir(FRONTEND_DIR):
    @app.get("/", include_in_schema=False)
    def frontend_home():
        return FileResponse(os.path.join(FRONTEND_DIR, "home.html"))

    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
else:
    @app.get("/")
    def root():
        """Fallback health-check endpoint."""
        return {"message": "EncoVault API running"}
