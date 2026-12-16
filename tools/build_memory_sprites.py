"""Tạo pixel sprite cho White Space v0.7.

Không resize tranh AI, không mosaic hóa: mọi chi tiết được đặt trên lưới pixel thực.
Pillow chỉ dùng ghi PNG RGBA. Màu/khung hình tập trung tại đây để dễ sửa sau này.
Chạy: python tools/build_memory_sprites.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SPRITES = ROOT / 'assets/memory/sprites'
PREVIEW = ROOT / 'assets/memory/preview'
SPRITES.mkdir(parents=True, exist_ok=True)
PREVIEW.mkdir(parents=True, exist_ok=True)

INK = '#454655'          # nét chính mềm hơn đen thuần
DARK = '#696a7c'
MID = '#9b9eae'
LIGHT = '#c8cad3'
IVORY = '#f8f8f5'
PAPER = '#fdfdfa'
WHITE = '#ffffff'
LAVENDER = '#e6e6f1'
MINT = '#b5c8b9'
SAGE = '#829d8e'
PALE_MINT = '#e6efe9'
NIGHT = '#64647f'
STAR = '#f6f2f4'
ICE = '#a4bfd2'


def sprite(name, size, painter):
    im = Image.new('RGBA', size, (0, 0, 0, 0))
    painter(ImageDraw.Draw(im))
    im.save(SPRITES / f'{name}.png', optimize=True)
    return im


def door_variant(kind):
    def draw(d):
        # Thân cửa: khung 30x44, nét 1 pixel có một vết khuyết làm dấu nhận diện.
        d.rectangle((7, 3, 24, 42), fill=LIGHT)
        d.rectangle((8, 4, 23, 41), fill=PAPER)
        d.rectangle((10, 7, 21, 38), fill=IVORY)
        if kind == 'field':
            d.rectangle((10, 7, 21, 25), fill=PALE_MINT)
            d.rectangle((10, 25, 21, 38), fill=MINT)
            d.rectangle((10, 33, 21, 38), fill=SAGE)
            # Chỉ vài mảng pixel núi, không cố vẽ nguyên phong cảnh.
            d.polygon([(10, 29), (13, 23), (16, 29)], fill='#bdcebf')
            d.polygon([(15, 29), (19, 20), (22, 29)], fill='#acc0b5')
            d.line([(11, 13), (14, 13)], fill=WHITE)
            d.point((19, 10), fill=WHITE)
            for x, y in [(11, 36), (17, 35), (21, 37)]:
                d.line([(x, y), (x, y - 2)], fill='#657e70')
        elif kind == 'constellation':
            d.rectangle((10, 7, 21, 38), fill=NIGHT)
            d.rectangle((10, 28, 21, 38), fill='#51546d')
            # 3 ngôi sao với chòm sao chỉ nối bằng vài pixel.
            for x, y in [(12, 13), (19, 17), (14, 26), (20, 32)]:
                d.point((x, y), fill=STAR)
            d.line([(12, 14), (18, 17), (14, 25)], fill='#a5a5c1', width=1)
            d.point((16, 10), fill=ICE)
        else:
            d.rectangle((10, 7, 21, 38), fill=LAVENDER)
            d.rectangle((13, 17, 18, 29), fill='#d3d4e2')
            d.line([(13, 17), (15, 15), (18, 17)], fill=LIGHT)
        # Xương khung và ngưỡng, cố ý mất một mẩu góc trên bên phải.
        d.line([(6, 42), (6, 3), (22, 3)], fill=INK)
        d.line([(24, 6), (24, 42), (7, 42)], fill=INK)
        d.line([(9, 6), (20, 6)], fill=MID)
        d.line([(9, 40), (22, 40)], fill=MID)
        d.point((22, 3), fill=IVORY)
        d.point((23, 4), fill=LIGHT)
        d.rectangle((20, 24, 21, 26), fill=INK)  # tay nắm
        d.line([(4, 43), (26, 43)], fill=MID)
        d.point((5, 41), fill=LIGHT)
        d.point((26, 41), fill=LIGHT)
        # Một pixel màu 'thoát' ra ngoài khung ký ức.
        d.point((25, 10), fill=SAGE if kind == 'field' else ICE if kind == 'constellation' else MID)
    return sprite(f'door-{kind}', (32, 46), draw)


def bulletin(d):
    d.rectangle((2, 3, 33, 25), fill=INK)
    d.rectangle((3, 4, 32, 24), fill=LIGHT)
    d.rectangle((5, 6, 30, 21), fill=IVORY)
    # Ba tờ giấy không thẳng hàng: tránh cảm giác UI card.
    d.rectangle((7, 8, 14, 17), fill=WHITE)
    d.line([(8, 11), (12, 11)], fill=MID)
    d.line([(8, 13), (11, 13)], fill=LIGHT)
    d.rectangle((18, 7, 26, 14), fill=LAVENDER)
    d.line([(20, 10), (24, 10)], fill=MID)
    d.rectangle((17, 17, 29, 21), fill=WHITE)
    d.point((10, 8), fill='#7b889c')
    d.point((24, 7), fill='#7b889c')
    d.line([(8, 25), (7, 28)], fill=MID)
    d.line([(28, 25), (29, 28)], fill=MID)


def archive(d):
    # Hộp lưu trữ: dạng khay tài liệu, không phải cửa.
    d.rectangle((2, 14, 31, 30), fill=INK)
    d.rectangle((3, 15, 30, 28), fill='#dde0e4')
    d.rectangle((5, 17, 28, 24), fill=IVORY)
    d.rectangle((9, 5, 26, 15), fill=LIGHT)
    d.rectangle((10, 4, 25, 14), fill=PAPER)
    d.rectangle((7, 8, 21, 15), fill=LAVENDER)
    d.rectangle((8, 7, 20, 14), fill=WHITE)
    d.line([(11, 10), (18, 10)], fill=MID)
    d.line([(11, 12), (16, 12)], fill=LIGHT)
    d.rectangle((12, 19, 22, 21), fill=INK)
    d.rectangle((14, 19, 20, 20), fill=ICE)
    d.point((3, 31), fill=LIGHT)
    d.point((31, 29), fill=MID)


def profile(d):
    # Khung chân dung khuyết: motif riêng, có một mảng màu hiếm ở tâm.
    d.line([(4, 27), (4, 3), (24, 3)], fill=INK)
    d.line([(26, 6), (26, 28), (7, 28)], fill=INK)
    d.line([(7, 6), (22, 6)], fill=LIGHT)
    d.line([(7, 6), (7, 24)], fill=LIGHT)
    d.line([(23, 9), (23, 25)], fill=LIGHT)
    d.rectangle((10, 13, 20, 22), fill=LAVENDER)
    d.rectangle((12, 11, 18, 16), fill='#8596bd')
    d.rectangle((13, 12, 17, 15), fill='#7186b1')
    d.rectangle((11, 19, 19, 22), fill='#c6cbdc')
    d.point((25, 2), fill=ICE)
    d.point((28, 5), fill=MID)
    d.point((2, 26), fill=LIGHT)


def footprint(d):
    # Một bàn chân hướng lên; Canvas xoay theo vector chuyển động.
    d.rectangle((3, 4, 6, 8), fill=MID)
    d.rectangle((3, 2, 4, 4), fill=LIGHT)
    d.rectangle((5, 1, 6, 3), fill=MID)
    d.point((2, 3), fill=LIGHT)


assets = {
    'door-field': door_variant('field'),
    'door-constellation': door_variant('constellation'),
    'door-plain': door_variant('plain'),
    'bulletin': sprite('bulletin', (36, 30), bulletin),
    'archive': sprite('archive', (34, 34), archive),
    'profile': sprite('profile', (32, 32), profile),
    'footprint': sprite('footprint', (10, 10), footprint),
}

# Một ảnh preview để xem mọi sprite cùng nhau ở đúng khoảng trắng.
# KHÔNG dùng ảnh preview làm map trong runtime.
W, H = 960, 540
scene = Image.new('RGB', (W, H), '#fafaf9')

def stamp(name, x, y, scale=3):
    im = assets[name].resize((assets[name].width * scale, assets[name].height * scale), Image.Resampling.NEAREST)
    scene.paste(im, (x, y), im)

stamp('door-field', 450, 88, 3)
stamp('door-constellation', 684, 185, 3)
stamp('door-plain', 160, 185, 3)
stamp('bulletin', 220, 375, 2)
stamp('archive', 580, 395, 2)
stamp('profile', 335, 255, 2)
# Hyou được ghép từ sheet thật làm kiểm tra tương quan kích thước.
hyou = Image.open(ROOT / 'assets/ashes/hyou-walk.png').convert('RGBA').crop((0, 96, 16, 128))
hyou = hyou.resize((22, 42), Image.Resampling.NEAREST)
scene.paste(hyou, (472, 380), hyou)
scene.save(PREVIEW / 'style-anchor-v07.png', optimize=True)
print('Generated', len(assets), 'sprites and style-anchor-v07.png')
for name, im in assets.items():
    print(name, im.size)
