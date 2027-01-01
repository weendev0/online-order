"""Draws the app icons. Run: python3 tools/make-icons.py (needs Pillow)."""
from PIL import Image, ImageDraw

CREAM, RED, GOLD, INK = "#fff3d6", "#b3161f", "#f2b632", "#2d1210"
SIZE = 1024


def draw_icon(background: str, lid: str) -> Image.Image:
    image = Image.new("RGB", (SIZE, SIZE), background)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((292, 340, 732, 820), 90, fill="#ffffff", outline=INK, width=22)
    for row, y in enumerate((700, 570, 440)):
        for x in (400, 512, 624) if row % 2 == 0 else (456, 568):
            draw.ellipse((x - 54, y - 48, x + 54, y + 60), fill=GOLD, outline=INK, width=12)
    draw.rounded_rectangle((262, 222, 762, 358), 46, fill=lid, outline=INK, width=22)
    return image


for app, icon in {"customer": draw_icon(RED, GOLD), "seller": draw_icon(CREAM, RED)}.items():
    folder = f"projects/{app}/public"
    for size in (180, 192, 512):
        icon.resize((size, size), Image.LANCZOS).save(f"{folder}/icon-{size}.png")
    icon.resize((64, 64), Image.LANCZOS).save(f"{folder}/favicon.ico")
