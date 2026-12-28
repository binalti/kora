from PIL import Image, ImageDraw
import math

def icon(size, path):
    img = Image.new('RGBA', (size, size), (7, 12, 19, 255))
    d = ImageDraw.Draw(img)
    c = size / 2
    r1 = size * 0.455
    d.ellipse([c - r1, c - r1, c + r1, c + r1], outline=(0, 226, 122, 255), width=max(1, int(size * 0.026)))
    r2 = size * 0.36
    d.ellipse([c - r2, c - r2, c + r2, c + r2], outline=(0, 226, 122, 90), width=max(1, int(size * 0.010)))
    R = size * 0.14
    cy = c - size * 0.09
    pts = [(c + R * math.cos(math.radians(-90 + 72 * i)), cy + R * math.sin(math.radians(-90 + 72 * i))) for i in range(5)]
    d.polygon(pts, fill=(0, 226, 122, 255))
    for i in range(5):
        a = math.radians(-90 + 72 * i)
        x1 = c + R * 0.95 * math.cos(a); y1 = cy + R * 0.95 * math.sin(a)
        x2 = c + size * 0.23 * math.cos(a); y2 = cy + size * 0.23 * math.sin(a)
        d.line([x1, y1, x2, y2], fill=(11, 165, 255, 255), width=max(2, int(size * 0.022)))
    img.save(path)

icon(192, 'assets/icon-192.png')
icon(512, 'assets/icon-512.png')
print('icons ok')
