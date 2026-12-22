"""Draw the RentCourt agent avatar (pixel art, 1024x1024 PNG).

Used as the Hedra avatar start frame — on-brand with the retro-pixel UI.
Run: python scripts/make-avatar.py
"""
from PIL import Image, ImageDraw

G = 64  # logical pixel grid (64x64) — scaled x16 to 1024
S = 16

CREAM = (255, 247, 214, 255)
CREAM_DOT = (255, 236, 170, 255)
YELLOW = (255, 214, 10, 255)
YELLOW_DK = (224, 168, 0, 255)
BLACK = (20, 18, 16, 255)
WHITE = (255, 255, 255, 255)
SKIN = (141, 85, 36, 255)
SKIN_DK = (110, 63, 26, 255)
SKIN_HI = (166, 106, 54, 255)
RED = (230, 57, 70, 255)
GLASS = (190, 228, 246, 255)

img = Image.new("RGBA", (G, G), CREAM)
d = ImageDraw.Draw(img)

# --- retro dot grid background ------------------------------------------
for y in range(2, G, 4):
    for x in range(2, G, 4):
        d.point((x, y), fill=CREAM_DOT)

# --- shoulders / yellow blazer ------------------------------------------
d.rectangle([10, 44, 53, 63], fill=YELLOW)
d.rectangle([10, 60, 53, 63], fill=YELLOW_DK)
d.rectangle([10, 44, 13, 63], fill=YELLOW_DK)
d.rectangle([50, 44, 53, 63], fill=YELLOW_DK)
# lapels
d.polygon([(24, 44), (31, 56), (26, 61), (19, 50)], fill=YELLOW_DK)
d.polygon([(39, 44), (32, 56), (37, 61), (44, 50)], fill=YELLOW_DK)
# white shirt + red tie
d.polygon([(26, 44), (37, 44), (32, 55)], fill=WHITE)
d.polygon([(30, 48), (33, 48), (32, 60), (31, 60)], fill=RED)

# --- neck ----------------------------------------------------------------
d.rectangle([27, 39, 36, 46], fill=SKIN_DK)

# --- head ----------------------------------------------------------------
d.rounded_rectangle([20, 15, 43, 43], radius=8, fill=SKIN)
# forehead highlight
d.rectangle([25, 19, 38, 22], fill=SKIN_HI)
# ears
d.rectangle([18, 27, 20, 34], fill=SKIN)
d.rectangle([43, 27, 45, 34], fill=SKIN)

# --- hair ----------------------------------------------------------------
d.rectangle([19, 11, 44, 19], fill=BLACK)
d.rectangle([17, 15, 21, 28], fill=BLACK)
d.rectangle([42, 15, 46, 28], fill=BLACK)
d.rectangle([23, 10, 40, 13], fill=BLACK)
# little curl detail
d.rectangle([22, 20, 26, 23], fill=BLACK)
d.rectangle([38, 20, 42, 23], fill=BLACK)

# --- eyes + glasses --------------------------------------------------------
# left lens
d.rectangle([22, 26, 30, 33], outline=BLACK, width=2, fill=GLASS)
d.rectangle([24, 28, 27, 31], fill=WHITE)
d.rectangle([25, 28, 26, 30], fill=BLACK)
# right lens
d.rectangle([33, 26, 41, 33], outline=BLACK, width=2, fill=GLASS)
d.rectangle([35, 28, 38, 31], fill=WHITE)
d.rectangle([36, 28, 37, 30], fill=BLACK)
# bridge
d.rectangle([31, 28, 32, 29], fill=BLACK)

# --- smile ---------------------------------------------------------------
d.rectangle([27, 37, 36, 39], fill=BLACK)
d.rectangle([29, 37, 34, 37], fill=SKIN)
d.rectangle([27, 37, 28, 38], fill=BLACK)
d.rectangle([35, 37, 36, 38], fill=BLACK)

# --- tiny "RC" pixel badge on the blazer ---------------------------------
d.rectangle([13, 52, 17, 56], fill=BLACK)
d.rectangle([14, 53, 15, 55], fill=YELLOW)

# --- black pixel frame ---------------------------------------------------
d.rectangle([0, 0, G - 1, G - 1], outline=BLACK, width=2)

out = img.resize((G * S, G * S), Image.NEAREST)
out.save("public/agent-avatar.png")
print("wrote public/agent-avatar.png", out.size)
