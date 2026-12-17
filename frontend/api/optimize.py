import subprocess
import tempfile
from pathlib import Path
from fastapi import FastAPI, HTTPException, UploadFile, Response, Query

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

@app.post("/api/optimize")
def optimize(kind: str, file: UploadFile, strength: int = Query(50, ge=1, le=100)):
    if kind not in ("pdf", "video"):
        raise HTTPException(400, "Choose PDF or video.")
    if not file.size or file.size > 4 * 1024 * 1024:
        raise HTTPException(413, "Choose a non-empty file up to 4 MB.")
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
                if len(data) > 4 * 1024 * 1024:
                    raise HTTPException(413, "Output exceeds 4 MB. Try stronger compression.")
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
            ], check=True, timeout=50, stderr=subprocess.PIPE)
            if output.stat().st_size > 4 * 1024 * 1024:
                raise HTTPException(413, "Output exceeds 4 MB. Try a shorter clip.")
            return Response(output.read_bytes(), media_type="video/mp4")
    except ImportError:
        raise HTTPException(503, "Install the media dependencies from backend/requirements.txt.")
    except subprocess.TimeoutExpired:
        raise HTTPException(408, "Video processing timed out. Try a shorter clip.")
    except (RuntimeError, ValueError, OSError, subprocess.CalledProcessError):
        raise HTTPException(400, "Cannot read this file. Check its format and try again.")
