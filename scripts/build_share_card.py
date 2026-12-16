"""Original, code-drawn portfolio preview. No product screenshot is implied."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
font = root / "app/static/fonts/SpaceGrotesk.ttf"
image = Image.new("RGB", (1200, 630), "#F7F6EE")
draw = ImageDraw.Draw(image)
for x in range(0, 1201, 52):
    draw.line((x, 0, x, 630), fill="#E4E8DB")
for y in range(0, 631, 52):
    draw.line((0, y, 1200, y), fill="#E4E8DB")
draw.rounded_rectangle((56, 50, 1144, 580), radius=24, fill="#F7F6EE", outline="#DCE3D6", width=2)
draw.rounded_rectangle((92, 88, 164, 160), radius=16, fill="#C9F36B")
draw.text((108, 102), ">_", font=ImageFont.truetype(str(font), 32), fill="#183D2F")
draw.text((190, 108), "RAVI.EXE", font=ImageFont.truetype(str(font), 28), fill="#506158")
draw.text((92, 215), "Ravi Kumar Tiwari", font=ImageFont.truetype(str(font), 66), fill="#183D2F")
draw.text((96, 310), "Software Developer", font=ImageFont.truetype(str(font), 36), fill="#315C3B")
draw.text((96, 395), "Full-stack engineering / Backend APIs", font=ImageFont.truetype(str(font), 27), fill="#506158")
draw.text((96, 437), "Cloud deployment", font=ImageFont.truetype(str(font), 27), fill="#506158")
draw.text((96, 518), "Serious engineering. Questionable jokes.", font=ImageFont.truetype(str(font), 23), fill="#506158")
target = root / "app/static/images/ravi-exe-preview.png"
image.save(target, optimize=True)
print(f"Created {target.name}, {target.stat().st_size} bytes")
