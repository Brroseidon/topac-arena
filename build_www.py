#!/usr/bin/env python3
"""
Pure Python stdlib bundler that builds the clean runtime web directory (`www/`)
for Capacitor Android packaging and static hosting.
"""

from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parent
OUT_DIR = ROOT / "www"

REQUIRED_FILES = [
    "index.html",
    "manifest.json",
    "sw.js",
    "privacy.html",
]

RUNTIME_DIRS = [
    "css",
    "js",
    "assets",
]

AUDIO_DIR = ROOT / "core_games" / "Audio"

EXCLUDED_SUFFIXES = {".py", ".pyc", ".bat", ".md"}
EXCLUDED_NAMES = {"__pycache__"}


def should_skip(path: Path) -> bool:
    if any(part in EXCLUDED_NAMES for part in path.parts):
        return True
    name = path.name.lower()
    if name.startswith("data_") and name.endswith(".json"):
        return True
    if path.suffix.lower() in EXCLUDED_SUFFIXES:
        return True
    return False


def copy_file(src: Path, dst: Path):
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)


def build_www() -> int:
    # Verify required root files exist before cleaning output
    missing = [rel for rel in REQUIRED_FILES if not (ROOT / rel).is_file()]
    if missing:
        print(f"[build_www] HATA: Eksik zorunlu dosyalar: {', '.join(missing)}", file=sys.stderr)
        return 1

    for d in RUNTIME_DIRS:
        if not (ROOT / d).is_dir():
            print(f"[build_www] HATA: Eksik zorunlu klasör: {d}/", file=sys.stderr)
            return 1

    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    file_count = 0
    total_bytes = 0

    def add(src: Path, rel: Path):
        nonlocal file_count, total_bytes
        dst = OUT_DIR / rel
        copy_file(src, dst)
        file_count += 1
        total_bytes += src.stat().st_size

    # 1. Required root runtime files
    for rel_str in REQUIRED_FILES:
        p = ROOT / rel_str
        add(p, Path(rel_str))

    # 2. Runtime asset/code directories
    for dir_name in RUNTIME_DIRS:
        base = ROOT / dir_name
        for src in sorted(base.rglob("*")):
            if not src.is_file():
                continue
            rel = src.relative_to(ROOT)
            if should_skip(rel):
                continue
            add(src, rel)

    # 3. Audio tracks (only *.wav)
    if AUDIO_DIR.is_dir():
        wavs = sorted(AUDIO_DIR.glob("*.wav"))
        for src in wavs:
            if src.is_file():
                add(src, src.relative_to(ROOT))
        if not wavs:
            print("[build_www] UYARI: core_games/Audio/ içinde .wav dosyası bulunamadı.")

    # 4. Digital Asset Links (.well-known/assetlinks.json)
    assetlinks = ROOT / ".well-known" / "assetlinks.json"
    if assetlinks.is_file():
        add(assetlinks, Path(".well-known") / "assetlinks.json")

    # 4b. Cloudflare Static Assets custom headers (_headers)
    cf_headers = ROOT / "_headers"
    if cf_headers.is_file():
        add(cf_headers, Path("_headers"))

    # 5. PWA manifest screenshots
    shots_dir = ROOT / "google_play" / "screenshots"
    if shots_dir.is_dir():
        for src in sorted(shots_dir.glob("*.png")):
            if src.is_file():
                add(src, src.relative_to(ROOT))

    # 6. Ensure GitHub Pages serves .well-known/ dotfiles
    nojekyll = OUT_DIR / ".nojekyll"
    nojekyll.write_text("", encoding="utf-8")
    file_count += 1

    total_mb = total_bytes / (1024 * 1024)
    print(f"[build_www] Tamamlandı: {file_count} dosya, {total_mb:.2f} MB -> {OUT_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(build_www())
