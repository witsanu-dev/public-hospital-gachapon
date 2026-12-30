"""
New Year Lucky Gachapon — Standalone Public Demo Server
-------------------------------------------------------
Lightweight FastAPI server for the free open-source Gachapon Lucky Draw.
- Zero external database required (JSON persistence)
- Public Mode enabled by default (no password/PIN lock)
- Supports Fullscreen TV Stage Mode & Dual-Screen Sync (?stage=1)

Run with: python server.py
Access at: http://localhost:8000
"""

import os
from fastapi import FastAPI, Request, Response
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from gachapon_service import router as gachapon_router

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")

app = FastAPI(title="New Year Lucky Gachapon — Public Demo Edition")


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://unpkg.com https://cdn.jsdelivr.net; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com data:; "
        "img-src 'self' data: blob:; "
        "connect-src 'self' https://unpkg.com https://cdn.jsdelivr.net;"
    )
    if "server" in response.headers:
        del response.headers["server"]
    return response


# Open CORS for easy local development, LAN presentation & community customization
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

if os.path.exists(STATIC_DIR):
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
    app.mount("/gachapon/static", StaticFiles(directory=STATIC_DIR), name="gachapon_static")

app.include_router(gachapon_router)


@app.api_route("/favicon.ico", methods=["GET", "HEAD"], include_in_schema=False)
def favicon():
    ico_path = os.path.join(STATIC_DIR, "favicon.ico")
    if os.path.exists(ico_path):
        return FileResponse(ico_path, media_type="image/x-icon")
    return Response(status_code=204)


@app.api_route("/", methods=["GET", "HEAD"])
@app.api_route("/gachapon", methods=["GET", "HEAD"])
@app.api_route("/gachapon/", methods=["GET", "HEAD"])
def serve_gachapon():
    gacha_file = os.path.join(STATIC_DIR, "gachapon.html")
    if os.path.exists(gacha_file):
        return FileResponse(gacha_file)
    return JSONResponse({"status": "error", "message": "static/gachapon.html not found"}, status_code=404)


if __name__ == "__main__":
    host = os.environ.get("GACHAPON_HOST", "0.0.0.0")
    port = int(os.environ.get("GACHAPON_PORT", "8000"))
    print(f"Starting New Year Lucky Gachapon (Public Demo) at http://localhost:{port}")
    print(f"Dual-Screen TV Stage Mode available at http://localhost:{port}/?stage=1")
    uvicorn.run("server:app", host=host, port=port, reload=False)

