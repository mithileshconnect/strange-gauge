#!/usr/bin/env python3
"""
Colab Setup & Render Script for Strange Gauge episodes.
Run this in a Colab cell to install dependencies and render an episode.

Usage in Colab:
  %cd /content
  !git clone https://github.com/YOUR_REPO/shorts.git  # or upload the episode folder
  %run scripts/colab_setup.py --episode tehachapi-loop --gpu
"""

import argparse
import os
import subprocess
import sys
import shutil
from pathlib import Path

def run(cmd, cwd=None, check=True):
    print(f"$ {cmd}")
    result = subprocess.run(cmd, shell=True, cwd=cwd, capture_output=True, text=True)
    if result.stdout:
        print(result.stdout)
    if result.stderr:
        print(result.stderr, file=sys.stderr)
    if check and result.returncode != 0:
        raise RuntimeError(f"Command failed ({result.returncode}): {cmd}")
    return result

def main():
    parser = argparse.ArgumentParser(description='Colab render setup for Strange Gauge')
    parser.add_argument('--episode', required=True, help='Episode slug (e.g., tehachapi-loop)')
    parser.add_argument('--gpu', action='store_true', help='Use GPU (T4) rendering')
    parser.add_argument('--swiftshader', action='store_true', help='Force CPU SwiftShader')
    parser.add_argument('--output', default='tehachapi_test.mp4', help='Output video filename')
    args = parser.parse_args()

    episode_dir = Path(f'/content/{args.episode}')
    if not episode_dir.exists():
        raise FileNotFoundError(f"Episode directory not found: {episode_dir}")

    os.chdir(episode_dir)

    # 1. Install system deps
    print("=== Installing system dependencies ===")
    run("apt-get update -qq")
    run("apt-get install -y -qq xvfb ffmpeg "
        "libgbm-dev libasound2 libnss3 libxss1 "
        "libatk-bridge2.0-0 libgtk-3-0 libdrm2 libxkbcommon0 "
        "libxcomposite1 libxdamage1 libxfixes3 libxrandr2 "
        "libxshmfence1 libcups2 libpango-1.0-0 libcairo2 libatspi2.0-0")

    # 2. Install Node deps
    print("=== Installing npm dependencies ===")
    run("npm ci")

    # 3. Install Playwright Chromium
    print("=== Installing Playwright Chromium ===")
    run("npx playwright install chromium")

    # 4. Determine render mode
    has_gpu = bool(os.environ.get('NVIDIA_VISIBLE_DEVICES') or os.environ.get('CUDA_VISIBLE_DEVICES'))
    use_gpu = args.gpu and has_gpu
    use_swiftshader = args.swiftshader or not use_gpu

    print(f"=== Render mode: {'GPU (T4)' if use_gpu else 'CPU (SwiftShader)'} ===")

    env = os.environ.copy()
    env['USE_SWIFTSHADER'] = 'true' if use_swiftshader else 'false'
    if use_gpu:
        env['NVIDIA_VISIBLE_DEVICES'] = 'all'
        env['CUDA_VISIBLE_DEVICES'] = '0'

    # 5. Run render with xvfb-run
    print("=== Starting render ===")
    xvfb_cmd = [
        'xvfb-run', '--auto-servernum',
        '--server-args', '-screen 0 1920x1080x24',
        'node', 'render_pw.js'
    ]
    run(' '.join(xvfb_cmd), env=env, check=False)

    # 6. Check output
    output_path = episode_dir / args.output
    if output_path.exists():
        size_mb = output_path.stat().st_size / (1024 * 1024)
        print(f"✅ Render complete: {output_path} ({size_mb:.1f} MB)")
    else:
        print(f"❌ Render failed: {output_path} not found")
        sys.exit(1)

if __name__ == '__main__':
    main()