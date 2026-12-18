"""Original, code-drawn portfolio preview. No product screenshot is implied."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
font = root / "app/static/fonts/SpaceGrotesk.ttf"
image = Image.new("RGB", (1200, 630), "#F7F9FF")
draw = ImageDraw.Draw(image)
for x in range(0, 1201, 52):
    draw.line((x, 0, x, 630), fill="#E1E7FF")
for y in range(0, 631, 52):
    draw.line((0, y, 1200, y), fill="#E1E7FF")
draw.rounded_rectangle((56, 50, 1144, 580), radius=24, fill="#F7F9FF", outline="#DCE3F7", width=2)
draw.rounded_rectangle((92, 88, 164, 160), radius=16, fill="#2448E8")
draw.text((108, 102), "RT", font=ImageFont.truetype(str(font), 32), fill="#FFFFFF")
draw.text((190, 108), "RAVI.EXE", font=ImageFont.truetype(str(font), 28), fill="#525D78")
draw.text((92, 215), "Ravi Kumar Tiwari", font=ImageFont.truetype(str(font), 66), fill="#161D39")
draw.text((96, 310), "Software Developer", font=ImageFont.truetype(str(font), 36), fill="#2448E8")
draw.text((96, 395), "Full-stack engineering / Backend APIs", font=ImageFont.truetype(str(font), 27), fill="#525D78")
draw.text((96, 437), "Cloud deployment", font=ImageFont.truetype(str(font), 27), fill="#525D78")
draw.text((96, 518), "I build websites. Not headaches.", font=ImageFont.truetype(str(font), 23), fill="#525D78")
target = root / "app/static/images/ravi-exe-preview.png"
image.save(target, optimize=True)
print(f"Created {target.name}, {target.stat().st_size} bytes")
