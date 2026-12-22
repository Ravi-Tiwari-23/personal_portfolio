"""Original, code-drawn portfolio preview. No product screenshot is implied."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
font = root / "app/static/fonts/SpaceGrotesk.ttf"
image = Image.new("RGB", (1200, 630), "#101019")
draw = ImageDraw.Draw(image)
for x in range(0, 1201, 52):
    draw.line((x, 0, x, 630), fill="#1f1b30")
for y in range(0, 631, 52):
    draw.line((0, y, 1200, y), fill="#1f1b30")
draw.rounded_rectangle((56, 50, 1144, 580), radius=24, fill="#101019", outline="#493958", width=2)
draw.rounded_rectangle((92, 88, 164, 160), radius=16, fill="#61436f")
draw.text((108, 102), "RT", font=ImageFont.truetype(str(font), 32), fill="#ffbd98")
draw.text((190, 108), "RAVI.EXE", font=ImageFont.truetype(str(font), 28), fill="#d4c6d9")
draw.text((92, 215), "Ravi Kumar Tiwari", font=ImageFont.truetype(str(font), 66), fill="#faf4f0")
draw.text((96, 310), "Software Developer", font=ImageFont.truetype(str(font), 36), fill="#d3bfff")
draw.text((96, 395), "Full-stack engineering / Backend APIs", font=ImageFont.truetype(str(font), 27), fill="#d4c6d9")
draw.text((96, 437), "Cloud deployment", font=ImageFont.truetype(str(font), 27), fill="#d4c6d9")
draw.text((96, 518), "I build websites. Not headaches.", font=ImageFont.truetype(str(font), 23), fill="#d4c6d9")
for offset, top, wall in ((0, "#33264e", "#211a35"), (20, "#655074", "#342643"), (42, "#c68b86", "#70496b")):
    cx, cy = 880, 366 - offset
    w, h = 170 - offset * 2, 72 - offset
    polygon = [(cx, cy - h), (cx + w, cy), (cx, cy + h), (cx - w, cy)]
    draw.polygon([polygon[3], polygon[2], (cx, cy + h + 19), (cx - w, cy + 19)], fill=wall)
    draw.polygon([polygon[1], polygon[2], (cx, cy + h + 19), (cx + w, cy + 19)], fill="#463256")
    draw.polygon(polygon, fill=top, outline="#fbaf91", width=2)
target = root / "app/static/images/ravi-exe-preview.png"
image.save(target, optimize=True)
print(f"Created {target.name}, {target.stat().st_size} bytes")
