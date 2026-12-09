"""Download the open-source model weights once (~13 GB) into the Hugging Face cache."""
from huggingface_hub import snapshot_download
for repo, pats in [
    ("stabilityai/stable-diffusion-xl-base-1.0", ["*.json", "*.txt", "text_encoder/*fp16.safetensors", "text_encoder_2/*fp16.safetensors", "unet/*fp16.safetensors", "tokenizer*/*"]),
    ("diffusers/controlnet-canny-sdxl-1.0-small", ["*.json", "diffusion_pytorch_model.safetensors"]),
    ("madebyollin/sdxl-vae-fp16-fix", ["*.json", "diffusion_pytorch_model.safetensors"]),
    ("h94/IP-Adapter", ["models/image_encoder/*", "sdxl_models/ip-adapter-plus_sdxl_vit-h.safetensors"]),
]:
    print("downloading", repo, flush=True)
    snapshot_download(repo, allow_patterns=pats)
print("done", flush=True)
