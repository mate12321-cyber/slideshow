#!/usr/bin/env python3
"""
photos/ 폴더의 이미지 파일을 스캔하여 photos/manifest.js를 자동으로 갱신합니다.
기존 MEMORIAL_CONFIG와 이미 작성해 둔 사진별 date/caption은 유지됩니다.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PHOTOS_DIR = ROOT / "photos"
MANIFEST_PATH = PHOTOS_DIR / "manifest.js"
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}

default_config = {
    "title": "故 고정하 님을 기억하며",
    "years": "1938 – 2026",
    "subtitle": "함께했던 따뜻한 기억을 영원히 간직하겠습니다",
    "intervalMs": 8000,
    "kenBurns": True,
}

existing_meta = {}
if MANIFEST_PATH.exists():
    text = MANIFEST_PATH.read_text(encoding="utf-8")
    cfg_match = re.search(r"window\.MEMORIAL_CONFIG\s*=\s*(\{.*?\});", text, re.S)
    if cfg_match:
        try:
            # Convert JS-style single quotes/trailing commas if simple JSON
            raw_cfg = cfg_match.group(1)
            default_config.update(json.loads(raw_cfg))
        except Exception:
            pass
    photos_match = re.search(r"window\.MEMORIAL_PHOTOS\s*=\s*(\[.*?\]);", text, re.S)
    if photos_match:
        try:
            for item in json.loads(photos_match.group(1)):
                if isinstance(item, dict) and "src" in item:
                    existing_meta[item["src"]] = {
                        "date": item.get("date", ""),
                        "location": item.get("location", ""),
                        "caption": item.get("caption", ""),
                    }
        except Exception:
            pass

files = sorted(
    p for p in PHOTOS_DIR.iterdir()
    if p.is_file() and p.suffix.lower() in IMAGE_EXTS
)

entries = []
for f in files:
    rel_src = f"photos/{f.name}"
    meta = existing_meta.get(rel_src, {})
    entries.append({
        "src": rel_src,
        "date": meta.get("date", ""),
        "location": meta.get("location", ""),
        "caption": meta.get("caption", ""),
    })

output = (
    "// GitHub Pages 및 로컬 실행용 추모 사진첩 설정 파일\n"
    f"window.MEMORIAL_CONFIG = {json.dumps(default_config, ensure_ascii=False, indent=2)};\n\n"
    f"window.MEMORIAL_PHOTOS = {json.dumps(entries, ensure_ascii=False, indent=2)};\n"
)

MANIFEST_PATH.write_text(output, encoding="utf-8")
print(f"Updated {MANIFEST_PATH} with {len(entries)} photo(s).")
