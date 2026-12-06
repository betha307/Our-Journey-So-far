#!/usr/bin/env python3
"""Generate a print-ready QR code for the final hosted archive URL."""
from __future__ import annotations
import argparse
from pathlib import Path
import sys


def main() -> int:
    parser = argparse.ArgumentParser(description="Create qr-code.png for gift-card.html")
    parser.add_argument("url", help="Final HTTPS URL of the published memory archive")
    args = parser.parse_args()
    if not args.url.startswith("https://"):
        parser.error("Please provide the final HTTPS website URL, not a placeholder.")
    try:
        import qrcode
        from qrcode.constants import ERROR_CORRECT_H
    except ImportError:
        print('Missing dependency. Install it with: python -m pip install "qrcode[pil]"', file=sys.stderr)
        return 1
    qr = qrcode.QRCode(version=None, error_correction=ERROR_CORRECT_H, box_size=12, border=4)
    qr.add_data(args.url)
    qr.make(fit=True)
    image = qr.make_image(fill_color="#101c2a", back_color="#f3eee4").convert("RGB")
    target = Path(__file__).with_name("qr-code.png")
    image.save(target)
    print(f"QR code saved to: {target}")
    print("Print gift-card.html and scan-test the QR with a second phone before gifting.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
