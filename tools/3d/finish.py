"""render.js 결과(out-*.png, 2배 크기)를 줄이고 다듬어 assets/img 에 저장."""
import os
import numpy as np
from PIL import Image, ImageEnhance

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'img')
NAMES = {'finance': 'hero-finance', 'dusk': 'hero-corporate', 'renewal': 'hero-renewal', 'avenue': 'hero-legal'}

for scene, name in NAMES.items():
    im = Image.open(os.path.join(HERE, f'out-{scene}.png')).convert('RGB').resize((1920, 1080), Image.LANCZOS)
    im = ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(1.06)).enhance(1.05)
    a = np.asarray(im).astype(np.float32)
    h, w, _ = a.shape
    y, x = np.ogrid[:h, :w]
    d = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
    a *= (1 - 0.18 * np.clip(d - 0.45, 0, 1) ** 1.5)[..., None]
    a += np.random.default_rng(1).normal(0, 3.0, (h, w, 1))
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    im.save(os.path.join(OUT, name + '.jpg'), quality=84, optimize=True, progressive=True)
    im.resize((960, 540), Image.LANCZOS).save(os.path.join(OUT, name + '-sm.jpg'), quality=82, optimize=True, progressive=True)
    print(name)
