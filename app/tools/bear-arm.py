"""The painted bear cub in two pieces, so it can raise an arm (Big Swing's pitcher and fielders): assets/pictures/bear-one-arm.webp (the cub without the
arm on our right) and bear-arm.webp (that arm), both the size of bear-awake.webp and laid over it exactly. The arm turns about SHOULDER (game: animal-team.js).
    python3 tools/bear-arm.py        (from app/; needs Pillow)"""
from PIL import Image, ImageChops, ImageDraw
ART, K = 'src/assets/pictures/', 4
bear = Image.open(ART + 'bear-awake.webp').convert('RGBA')
SHOULDER, FUR = (264, 269), (160, 108, 57, 255)
arm_edge = [(250, 262), (265, 285), (279, 307), (291, 327), (295, 338), (294, 345), (289, 352), (287, 362), (289, 374), (295, 384), (303, 391), (314, 398)]
side = [(248, 233), (257, 243), (269, 262), (284, 290), (296, 320), (304, 350), (307, 380), (306, 405), (304, 416)]      # the cub's side, under the arm

def mask(draw):
    m = Image.new('L', (bear.width * K, bear.height * K)); draw(ImageDraw.Draw(m)); return m.resize(bear.size, Image.LANCZOS)
poly = lambda pts: lambda d: d.polygon([(x * K, y * K) for x, y in pts], fill=255)
x, y = SHOULDER
arm = mask(lambda d: (poly(arm_edge + [(347, 398), (347, 269), (264, 240)])(d), d.ellipse([(x - 17) * K, (y - 17) * K, (x + 17) * K, (y + 17) * K], fill=255)))
arm = ImageChops.subtract(arm, mask(poly([(240, 220), (347, 220), (347, 262), (281, 262), (264, 249), (240, 249)])))
alpha = bear.getchannel('A')
piece = bear.copy(); piece.putalpha(ImageChops.multiply(alpha, arm)); piece.save(ART + 'bear-arm.webp', quality=90, alpha_quality=95)
# the cub: everything right of its side goes, and the arm's place is plain fur up to there
right = mask(poly(side + [(347, 416), (347, 233)])); fur = mask(poly(side + [(278, 416), (278, 380), (258, 290), (236, 262), (236, 233)]))
body = bear.copy(); body.putalpha(ImageChops.subtract(alpha, right)); body.paste(FUR, mask=fur); body.save(ART + 'bear-one-arm.webp', quality=90, alpha_quality=95)
