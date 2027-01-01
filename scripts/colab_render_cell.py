# %% [markdown]
# # Strange Gauge — Colab Render Cell
# Paste this entire cell into a Colab notebook with **T4 GPU** runtime.
# 
# **Setup:**
# 1. Runtime → Change runtime type → T4 GPU
# 2. Run this cell
# 3. Video appears at `/content/tehachapi-loop/tehachapi_test.mp4`

# %%
import os, subprocess, sys, shutil
from pathlib import Path

EPISODE = "tehachapi-loop"  # change for other episodes
USE_GPU = True  # False for CPU/SwiftShader
OUTPUT = "tehachapi_test.mp4"

def run(cmd, cwd=None):
    print(f"$ {cmd}")
    r = subprocess.run(cmd, shell=True, cwd=cwd, capture_output=True, text=True)
    if r.stdout: print(r.stdout)
    if r.stderr: print(r.stderr, file=sys.stderr)
    if r.returncode != 0:
        raise RuntimeError(f"Failed ({r.returncode}): {cmd}")
    return r

# %% [markdown]
# ## 1. Prepare episode directory
# (Replace with your own: git clone, upload, or Drive mount)

# %%
# Option A: Clone from GitHub (replace with your repo)
# !git clone https://github.com/YOUR_USER/shorts.git /content/shorts
# EPISODE_DIR = Path("/content/shorts/episodes") / EPISODE

# Option B: Already uploaded to /content/tehachapi-loop
EPISODE_DIR = Path(f"/content/{EPISODE}")
assert EPISODE_DIR.exists(), f"Episode not found at {EPISODE_DIR}"
os.chdir(EPISODE_DIR)

# %% [markdown]
# ## 2. Install system dependencies

# %%
run("apt-get update -qq")
run("apt-get install -y -qq xvfb ffmpeg "
    "libgbm-dev libasound2 libnss3 libxss1 "
    "libatk-bridge2.0-0 libgtk-3-0 libdrm2 libxkbcommon0 "
    "libxcomposite1 libxdamage1 libxfixes3 libxrandr2 "
    "libxshmfence1 libcups2 libpango-1.0-0 libcairo2 libatspi2.0-0")

# %% [markdown]
# ## 3. Install Node.js dependencies

# %%
run("npm ci")

# %% [markdown]
# ## 4. Install Playwright Chromium (headless-shell)

# %%
run("npx playwright install chromium")

# %% [markdown]
# ## 5. Configure GPU / SwiftShader
# Set USE_GPU = False at top to force CPU SwiftShader

# %%
has_gpu = bool(os.environ.get('NVIDIA_VISIBLE_DEVICES') or os.environ.get('CUDA_VISIBLE_DEVICES'))
use_gpu = USE_GPU and has_gpu
use_swiftshader = not use_gpu

print(f"GPU available: {has_gpu}")
print(f"Mode: {'GPU (T4)' if use_gpu else 'CPU (SwiftShader)'}")

env = os.environ.copy()
env['USE_SWIFTSHADER'] = 'true' if use_swiftshader else 'false'
if use_gpu:
    env['NVIDIA_VISIBLE_DEVICES'] = 'all'
    env['CUDA_VISIBLE_DEVICES'] = '0'

# %% [markdown]
# ## 6. Render with xvfb-run
# This wraps the Node render script with a virtual display.

# %%
xvfb_cmd = [
    'xvfb-run', '--auto-servernum',
    '--server-args', '-screen 0 1920x1080x24',
    'node', 'render_pw.js'
]

print("Starting render...")
r = subprocess.run(' '.join(xvfb_cmd), shell=True, env=env, capture_output=True, text=True)
print(r.stdout)
if r.stderr: print(r.stderr, file=sys.stderr)
if r.returncode != 0:
    print(f"❌ Render failed (exit {r.returncode})")
else:
    print("✅ Render complete")

# %% [markdown]
# ## 7. Verify output

# %%
output_path = EPISODE_DIR / "tehachapi_test.mp4"
if output_path.exists():
    size_mb = output_path.stat().st_size / (1024 * 1024)
    print(f"✅ Video ready: {output_path} ({size_mb:.1f} MB)")
    # Download to local machine
    from google.colab import files
    files.download(str(output_path))
else:
    print(f"❌ Output not found: {output_path}")
    # List frames for debugging
    frames = list((EPISODE_DIR / "frames").glob("*.png"))
    print(f"Frames captured: {len(frames)}")