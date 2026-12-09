"""Atelier local render server: floor plan + moodboard → interior image.

Free, open-source models only, running on this machine's GPU:
  - Stable Diffusion XL base 1.0 (CreativeML Open RAIL++-M)
  - ControlNet canny SDXL (diffusers): keeps the walls, openings and furniture layout of the plan
  - IP-Adapter Plus SDXL ViT-H (h94, Apache-2.0): carries the look of the moodboard (materials, colours, mood)
  - SDXL VAE fp16 fix (madebyollin)

Two modes:
  topdown: a photoreal 3D floor-plan render that follows the plan's lines (ControlNet on the plan).
  room:    an eye-level photo of one room in the moodboard's style. The plan only informs the prompt
           (room type, proportions); a 2D plan does not fix an eye-level camera, so this mode is "inspired by".

Run:  tools/render-server/start.bat   (or: python server.py)   → http://127.0.0.1:7861
"""
import base64, io, os, threading, time
import numpy as np
from PIL import Image, ImageOps, ImageFilter
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response
import uvicorn

PORT = int(os.environ.get("ATELIER_PORT", 7861))
ALLOWED = {"https://dayeonoh626-cyber.github.io", "null", "http://localhost:8000", "http://127.0.0.1:8000"}
app = FastAPI(title="Atelier render server")
PIPE = {"t2i": None, "cn": None, "status": "idle", "err": None}
LOCK = threading.Lock()


@app.middleware("http")
async def cors(request: Request, call_next):
    """CORS + Private Network Access, so the https site may call this localhost server."""
    origin = request.headers.get("origin", "")
    ok = origin in ALLOWED or origin.startswith("file://")
    if request.method == "OPTIONS":
        res = Response(status_code=204)
    else:
        res = await call_next(request)
    if ok:
        res.headers["Access-Control-Allow-Origin"] = origin or "*"
        res.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        res.headers["Access-Control-Allow-Headers"] = "Content-Type"
        res.headers["Access-Control-Allow-Private-Network"] = "true"
        res.headers["Vary"] = "Origin"
    return res


def load():
    """Load models once (first call downloads ~13 GB into the Hugging Face cache)."""
    if PIPE["cn"] is not None:
        return
    import torch
    from diffusers import (AutoencoderKL, ControlNetModel, StableDiffusionXLControlNetPipeline,
                           StableDiffusionXLPipeline, DPMSolverMultistepScheduler)
    from transformers import CLIPVisionModelWithProjection
    PIPE["status"] = "loading"
    dt = torch.float16
    vae = AutoencoderKL.from_pretrained("madebyollin/sdxl-vae-fp16-fix", torch_dtype=dt)
    enc = CLIPVisionModelWithProjection.from_pretrained("h94/IP-Adapter", subfolder="models/image_encoder", torch_dtype=dt)
    cn = ControlNetModel.from_pretrained("diffusers/controlnet-canny-sdxl-1.0", torch_dtype=dt, variant="fp16")
    base = "stabilityai/stable-diffusion-xl-base-1.0"
    p_cn = StableDiffusionXLControlNetPipeline.from_pretrained(base, controlnet=cn, vae=vae, image_encoder=enc,
                                                                torch_dtype=dt, variant="fp16", use_safetensors=True)
    p_cn.scheduler = DPMSolverMultistepScheduler.from_config(p_cn.scheduler.config, use_karras_sigmas=True)
    p_cn.load_ip_adapter("h94/IP-Adapter", subfolder="sdxl_models", weight_name="ip-adapter-plus_sdxl_vit-h.safetensors")
    p_cn.enable_model_cpu_offload()  # fits 8 GB VRAM
    # the plain text-to-image pipeline shares every module (no extra memory)
    p_t2i = StableDiffusionXLPipeline(**{k: v for k, v in p_cn.components.items() if k != "controlnet"})
    p_t2i.enable_model_cpu_offload()
    PIPE.update(cn=p_cn, t2i=p_t2i, status="ready")


def b64img(s):
    if not s:
        return None
    raw = base64.b64decode(s.split(",", 1)[-1])
    return Image.open(io.BytesIO(raw)).convert("RGB")


def to_b64(im):
    buf = io.BytesIO(); im.save(buf, "PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def fit(im, long=1024):
    """Resize to SDXL-friendly dims (multiples of 64, ~1 MP)."""
    w, h = im.size; s = long / max(w, h)
    return im.resize((max(512, round(w * s / 64) * 64), max(512, round(h * s / 64) * 64)), Image.LANCZOS)


def plan_edges(plan):
    """Plan recognition: keep walls/openings/furniture outlines, drop thin text, hatching and dimension lines."""
    import cv2
    g = np.array(ImageOps.grayscale(plan))
    g = cv2.GaussianBlur(g, (3, 3), 0)
    bw = cv2.adaptiveThreshold(g, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 25, 10)
    # remove small connected blobs (letters, numbers, dots)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(bw, 8)
    keep = np.zeros_like(bw)
    min_area = max(40, bw.size // 20000)
    for i in range(1, n):
        x, y, w, h, a = stats[i]
        if a >= min_area and max(w, h) >= 18:
            keep[lab == i] = 255
    walls = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    edges = cv2.Canny(walls, 50, 150)
    return Image.fromarray(np.stack([edges] * 3, -1))


def hexname(h):
    h = h.lstrip("#"); r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    l = (max(r, g, b) + min(r, g, b)) / 510
    tone = "white" if l > .9 else "off-white" if l > .8 else "light" if l > .62 else "mid" if l > .38 else "dark" if l > .15 else "black"
    if max(r, g, b) - min(r, g, b) < 18:
        return f"{tone} grey" if tone not in ("white", "off-white", "black") else tone
    hue = "red" if r >= g and r >= b and g < r * .75 else "warm beige" if r >= g >= b else "sage green" if g >= r and g >= b and b < g * .95 else "slate blue" if b >= r and b >= g else "earthy brown"
    return f"{tone} {hue}"


@app.get("/health")
def health():
    import torch
    return {"ok": True, "status": PIPE["status"], "err": PIPE["err"], "gpu": torch.cuda.get_device_name(0) if torch.cuda.is_available() else None}


@app.post("/load")
def warm():
    threading.Thread(target=lambda: _safe(load), daemon=True).start()
    return {"status": PIPE["status"]}


def _safe(f):
    try:
        f()
    except Exception as e:  # surfaced by /health
        PIPE.update(status="error", err=repr(e))


@app.post("/render")
async def render(req: Request):
    d = await req.json()
    mode = d.get("mode", "topdown")
    room = d.get("room") or "living room"
    items = d.get("items") or []
    pal = d.get("palette") or []
    board, plan = b64img(d.get("moodboard")), b64img(d.get("plan"))
    steps = int(d.get("steps", 28)); seed = int(d.get("seed", int(time.time()) % 100000))
    style = d.get("style", "").strip()
    furn = ", ".join(f"{i.get('n')} by {i.get('b')}" for i in items[:8] if i.get("n"))
    colours = ", ".join(dict.fromkeys(hexname(c) for c in pal[:6]))
    if mode == "topdown":
        head = "photorealistic 3D floor plan render, top-down view, cutaway walls, furnished apartment"
    else:
        head = f"photorealistic interior photograph of a {room}, eye level, wide angle, architectural digest"
    prompt = ", ".join(x for x in [head, style, f"furniture: {furn}" if furn else "", f"colour palette: {colours}" if colours else "",
                                   "natural daylight, soft shadows, high detail, 8k"] if x)
    neg = "lowres, blurry, distorted perspective, text, watermark, people, cartoon, oversaturated, deformed furniture"
    with LOCK:
        if PIPE["cn"] is None:
            load()
        import torch
        g = torch.Generator("cpu").manual_seed(seed)
        ip = board or Image.new("RGB", (512, 512), "#F2F0EB")
        if mode == "topdown" and plan is not None:
            ctrl = plan_edges(fit(plan))
            pipe = PIPE["cn"]; pipe.set_ip_adapter_scale(.55 if board else 0.0)
            out = pipe(prompt, negative_prompt=neg, image=ctrl, ip_adapter_image=ip, controlnet_conditioning_scale=.75,
                       num_inference_steps=steps, guidance_scale=6.0, generator=g, width=ctrl.width, height=ctrl.height).images[0]
            extra = {"control": to_b64(ctrl)}
        else:
            pipe = PIPE["t2i"]; pipe.set_ip_adapter_scale(.6 if board else 0.0)
            out = pipe(prompt, negative_prompt=neg, ip_adapter_image=ip, num_inference_steps=steps, guidance_scale=6.0,
                       generator=g, width=1216, height=832).images[0]
            extra = {}
    return JSONResponse({"image": to_b64(out), "prompt": prompt, "seed": seed, **extra})


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=PORT)
