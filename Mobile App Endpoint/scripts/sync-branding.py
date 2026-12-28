#!/usr/bin/env python3
"""Fetch companyName & companyLogo from the live HR API (or local hr-database.json)
and update Android app_name + launcher icons before building the APK."""

import base64
import io
import json
import os
import urllib.request
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[2]
RES_DIR = ROOT / "Mobile App Endpoint" / "app" / "src" / "main" / "res"
STRINGS_XML = RES_DIR / "values" / "strings.xml"
LOCAL_DB = ROOT / "data" / "hr-database.json"
API_URL = os.environ.get(
    "HR_COMPANY_API_URL", "https://hr-manaments.vercel.app/api/mobile/company"
)


def load_company_branding():
    # 1. Try live deployed API first (reflects latest Admin Settings)
    try:
        req = urllib.request.Request(
            API_URL, headers={"User-Agent": "HR-APK-Builder/1.0"}
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            if data.get("ok") or data.get("companyName"):
                return {
                    "name": (data.get("companyName") or "").strip(),
                    "logo": data.get("companyLogo"),
                }
    except Exception as exc:
        print(f"Live API fetch skipped ({exc}); trying local hr-database.json")

    # 2. Fallback to repo data/hr-database.json
    if LOCAL_DB.exists():
        try:
            db = json.loads(LOCAL_DB.read_text(encoding="utf-8"))
            settings = db.get("settings") or {}
            return {
                "name": (settings.get("companyName") or "").strip(),
                "logo": settings.get("companyLogo"),
            }
        except Exception as exc:
            print(f"Local DB read skipped ({exc})")

    return {"name": "", "logo": None}


def update_app_name(company_name: str):
    if not company_name:
        print("No companyName found; keeping existing app_name.")
        return
    STRINGS_XML.parent.mkdir(parents=True, exist_ok=True)
    STRINGS_XML.write_text(
        f'<resources>\n    <string name="app_name">{escape(company_name)}</string>\n</resources>\n',
        encoding="utf-8",
    )
    print(f"Updated app_name -> {company_name}")


def decode_logo_bytes(logo_value: str) -> bytes | None:
    if not logo_value or not isinstance(logo_value, str):
        return None
    val = logo_value.strip()
    if val.startswith("data:image/") and "," in val:
        _, b64_data = val.split(",", 1)
        return base64.b64decode(b64_data)
    if val.startswith("http://") or val.startswith("https://"):
        req = urllib.request.Request(
            val, headers={"User-Agent": "HR-APK-Builder/1.0"}
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            return resp.read()
    return None


def update_launcher_icons(logo_value: str | None):
    raw = decode_logo_bytes(logo_value or "")
    if not raw:
        print("No companyLogo found; keeping default launcher icon.")
        return

    from PIL import Image, ImageDraw

    src = Image.open(io.BytesIO(raw)).convert("RGBA")

    # 1. Adaptive icon foreground (432x432 with safe-zone padding)
    fg_xml = RES_DIR / "drawable" / "ic_launcher_foreground.xml"
    if fg_xml.exists():
        fg_xml.unlink()

    fg_dir = RES_DIR / "drawable-nodpi"
    fg_dir.mkdir(parents=True, exist_ok=True)
    fg_canvas = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
    inner = 264  # Safe zone inside 432dp adaptive icon
    resized_fg = src.copy()
    resized_fg.thumbnail((inner, inner), Image.Resampling.LANCZOS)
    ox = (432 - resized_fg.width) // 2
    oy = (432 - resized_fg.height) // 2
    fg_canvas.paste(resized_fg, (ox, oy), resized_fg)
    fg_canvas.save(fg_dir / "ic_launcher_foreground.png", "PNG")

    # 2. Legacy & round mipmap PNGs for all densities
    densities = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    for folder, size in densities.items():
        out_dir = RES_DIR / folder
        out_dir.mkdir(parents=True, exist_ok=True)

        # Square-padded launcher icon
        sq = Image.new("RGBA", (size, size), (255, 255, 255, 255))
        logo_sq = src.copy()
        logo_sq.thumbnail((size, size), Image.Resampling.LANCZOS)
        sq.paste(
            logo_sq,
            ((size - logo_sq.width) // 2, (size - logo_sq.height) // 2),
            logo_sq,
        )
        sq.save(out_dir / "ic_launcher.png", "PNG")

        # Circular-masked round icon
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
        rnd = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        rnd.paste(sq, (0, 0), mask)
        rnd.save(out_dir / "ic_launcher_round.png", "PNG")

    print("Updated adaptive & mipmap launcher icons from companyLogo.")


def main():
    branding = load_company_branding()
    update_app_name(branding.get("name", ""))
    update_launcher_icons(branding.get("logo"))


if __name__ == "__main__":
    main()
