"""국보감정평가법인 홈페이지용 이미지 생성기 (법인소개 지적도).

코드로 그린 장면(SVG)을 만들고, render_images.js 가 이것을 JPG 로 굽는다.
    python3 tools/make_images.py && node tools/render_images.js
"""
import math
import os
import random

OUT = os.path.join(os.path.dirname(__file__), "svg")
os.makedirs(OUT, exist_ok=True)
W, H = 1920, 1080

NOISE = """
<filter id="grain" x="0" y="0" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
  <feColorMatrix type="saturate" values="0"/>
  <feComponentTransfer><feFuncA type="linear" slope="0.06"/></feComponentTransfer>
</filter>
<filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="blur2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
  <feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#050b1f" flood-opacity="0.45"/>
</filter>
<filter id="shadowSm" x="-20%" y="-20%" width="140%" height="140%">
  <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#050b1f" flood-opacity="0.4"/>
</filter>
"""


def svg(body, defs="", w=W, h=H):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
        f"<defs>{NOISE}{defs}</defs>{body}"
        f'<rect width="{w}" height="{h}" filter="url(#grain)"/></svg>'
    )


def save(name, content):
    with open(os.path.join(OUT, name + ".svg"), "w", encoding="utf-8") as f:
        f.write(content)


# ---------------------------------------------------------------- 1. 도심 업무지구 (해질녘)
def city():
    r = random.Random(11)
    horizon = 790
    defs = """
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#0b1633"/><stop offset="0.35" stop-color="#22366a"/>
  <stop offset="0.62" stop-color="#6f78a8"/><stop offset="0.8" stop-color="#e9a9a2"/>
  <stop offset="1" stop-color="#f6cfc4"/>
</linearGradient>
<radialGradient id="sun" cx="0.72" cy="0.74" r="0.45">
  <stop offset="0" stop-color="#ffe2d4" stop-opacity="0.95"/>
  <stop offset="0.25" stop-color="#f5b3a8" stop-opacity="0.55"/>
  <stop offset="1" stop-color="#f5b3a8" stop-opacity="0"/>
</radialGradient>
<linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#3a4776"/><stop offset="1" stop-color="#0c1530"/>
</linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#1a2850"/><stop offset="0.55" stop-color="#2c3d70"/>
  <stop offset="1" stop-color="#121c3b"/>
</linearGradient>
<linearGradient id="glassWarm" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#1d2a52"/><stop offset="0.7" stop-color="#5a5f8e"/>
  <stop offset="1" stop-color="#c79aa0"/>
</linearGradient>
<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#f3c3ba" stop-opacity="0"/>
  <stop offset="1" stop-color="#f3c3ba" stop-opacity="0.35"/>
</linearGradient>
"""
    b = [f'<rect width="{W}" height="{H}" fill="url(#sky)"/>',
         f'<rect width="{W}" height="{H}" fill="url(#sun)"/>']
    # 먼 산
    pts = [(0, horizon - 40)]
    x = 0
    while x < W:
        x += r.randint(60, 140)
        pts.append((x, horizon - 60 - 90 * abs(math.sin(x / 300)) - r.randint(0, 40)))
    pts += [(W, horizon), (0, horizon)]
    b.append('<polygon fill="#58628f" opacity="0.55" points="%s"/>' % " ".join(f"{a:.0f},{c:.0f}" for a, c in pts))

    def tower(x, w, h, base, fill, win, lit, warm=False):
        g = [f'<rect x="{x}" y="{base-h}" width="{w}" height="{h}" fill="{fill}"/>']
        if r.random() < 0.35:
            g.append(f'<rect x="{x+w*0.2:.0f}" y="{base-h-18}" width="{w*0.6:.0f}" height="18" fill="{fill}"/>')
        cols = max(2, int(w / win[0]))
        rows = int(h / win[1])
        cw = w / cols
        for i in range(rows):
            for j in range(cols):
                if r.random() < lit:
                    c = r.choice(["#ffe1b8", "#ffd4a3", "#f8c9c0", "#fff1dc"])
                    g.append(
                        f'<rect x="{x+j*cw+cw*0.2:.1f}" y="{base-h+8+i*win[1]:.1f}" '
                        f'width="{cw*0.6:.1f}" height="{win[1]*0.5:.1f}" fill="{c}" '
                        f'opacity="{r.uniform(0.55,1):.2f}"/>')
        if warm:
            g.append(f'<rect x="{x+w-6}" y="{base-h}" width="6" height="{h}" fill="#f3b8ad" opacity="0.6"/>')
        return "".join(g)

    # 먼 빌딩 층
    x = -20
    while x < W:
        w = r.randint(40, 90)
        b.append(tower(x, w, r.randint(80, 220), horizon, "#4a5584", (14, 16), 0.05))
        x += w + r.randint(-6, 8)
    b.append(f'<rect y="{horizon-260}" width="{W}" height="260" fill="url(#haze)"/>')
    # 중간 층
    x = -10
    while x < W:
        w = r.randint(50, 120)
        hgt = r.randint(150, 360) + (150 if 900 < x < 1700 else 0)
        b.append(tower(x, w, hgt, horizon + 10, "#2a3765", (13, 15), 0.12))
        x += w + r.randint(4, 30)
    # 앞쪽 고층 빌딩(오른쪽 중심)
    for (x, w, h, f) in [(860, 130, 520, "url(#glass)"), (1010, 170, 690, "url(#glassWarm)"),
                         (1205, 120, 600, "url(#glass)"), (1345, 190, 760, "url(#glassWarm)"),
                         (1560, 140, 560, "url(#glass)"), (1720, 210, 470, "url(#glass)"),
                         (700, 120, 380, "url(#glass)")]:
        b.append(tower(x, w, h, horizon + 30, f, (16, 18), 0.22, warm=True))
        # 첨탑
        b.append(f'<line x1="{x+w/2}" y1="{horizon+30-h}" x2="{x+w/2}" y2="{horizon+30-h-50}" stroke="#1a2650" stroke-width="3"/>')
        b.append(f'<circle cx="{x+w/2}" cy="{horizon+30-h-50}" r="3" fill="#f28c84"/>')
    # 강변 도로
    b.append(f'<rect y="{horizon+30}" width="{W}" height="22" fill="#121c3a"/>')
    for i in range(60):
        cx = r.randint(0, W)
        b.append(f'<rect x="{cx}" y="{horizon+38}" width="{r.randint(8,26)}" height="3" '
                 f'fill="{r.choice(["#ffdcb0", "#f28c84"])}" opacity="0.9"/>')
    # 물과 반사
    top = horizon + 52
    b.append(f'<rect y="{top}" width="{W}" height="{H-top}" fill="url(#water)"/>')
    for i in range(140):
        y = r.uniform(top + 5, H)
        x = r.uniform(600, 1950)
        w = r.uniform(20, 160) * (1 - (y - top) / (H - top) * 0.4)
        c = r.choice(["#f6c3b8", "#ffe1c4", "#8b93c0"])
        b.append(f'<rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="2" fill="{c}" opacity="{r.uniform(0.15,0.55):.2f}"/>')
    b.append(f'<rect y="{top}" width="{W}" height="40" fill="#f3c3ba" opacity="0.12" filter="url(#soft)"/>')
    save("hero-finance", svg("".join(b), defs))


# ---------------------------------------------------------------- 2. 회의 탁자 위 서류
def desk():
    r = random.Random(5)
    defs = """
<linearGradient id="table" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#1b2647"/><stop offset="1" stop-color="#2c3a66"/>
</linearGradient>
<radialGradient id="lamp" cx="0.68" cy="0.45" r="0.6">
  <stop offset="0" stop-color="#fff3ea" stop-opacity="0.35"/>
  <stop offset="1" stop-color="#fff3ea" stop-opacity="0"/>
</radialGradient>
<filter id="wood"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.08" numOctaves="3" seed="3"/>
  <feColorMatrix values="0 0 0 0 0.6  0 0 0 0 0.65  0 0 0 0 0.85  0 0 0 0.10 0"/></filter>
<linearGradient id="screen" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#22336a"/><stop offset="1" stop-color="#0f1a3a"/>
</linearGradient>
<radialGradient id="coffee" cx="0.45" cy="0.4" r="0.6">
  <stop offset="0" stop-color="#7a4a35"/><stop offset="1" stop-color="#3a2216"/>
</radialGradient>
"""
    b = [f'<rect width="{W}" height="{H}" fill="url(#table)"/>',
         f'<rect width="{W}" height="{H}" filter="url(#wood)"/>']

    def paper(x, y, w, h, rot, content):
        return (f'<g transform="translate({x} {y}) rotate({rot})" filter="url(#shadow)">'
                f'<rect width="{w}" height="{h}" rx="4" fill="#fbfaf7"/>{content}</g>')

    def lines(x0, y0, w, n, gap=22, col="#c9cedb"):
        s = ""
        for i in range(n):
            lw = w * r.uniform(0.55, 1)
            s += f'<rect x="{x0}" y="{y0+i*gap}" width="{lw:.0f}" height="7" rx="3" fill="{col}"/>'
        return s

    # 보고서 1 (막대그래프)
    c = '<rect x="40" y="40" width="220" height="16" rx="4" fill="#1b2d5c"/>'
    c += lines(40, 80, 440, 4)
    base = 470
    for i, v in enumerate([120, 160, 140, 210, 190, 250, 280]):
        col = "#f08c84" if i == 6 else "#5a72b5"
        c += f'<rect x="{60+i*58}" y="{base-v}" width="34" height="{v}" rx="3" fill="{col}"/>'
    c += f'<rect x="40" y="{base}" width="440" height="2" fill="#9aa3bd"/>'
    c += lines(40, 510, 440, 7)
    b.append(paper(980, 120, 520, 700, -8, c))
    # 보고서 2 (표)
    c = '<rect x="36" y="36" width="170" height="14" rx="4" fill="#1b2d5c"/>'
    c += lines(36, 70, 380, 3)
    for i in range(9):
        c += f'<rect x="36" y="{150+i*40}" width="388" height="1.5" fill="#d5d9e4"/>'
        for j, cw in enumerate([120, 110, 100]):
            c += f'<rect x="{46+j*130}" y="{162+i*40}" width="{cw*r.uniform(0.4,0.8):.0f}" height="8" rx="3" fill="{"#1b2d5c" if i==0 else "#b4bbcc"}"/>'
    c += '<circle cx="360" cy="560" r="46" fill="none" stroke="#e46f66" stroke-width="5" opacity="0.75"/>'
    c += '<circle cx="360" cy="560" r="34" fill="none" stroke="#e46f66" stroke-width="2" opacity="0.75"/>'
    c += '<rect x="338" y="548" width="44" height="8" fill="#e46f66" opacity="0.7"/><rect x="338" y="564" width="44" height="8" fill="#e46f66" opacity="0.7"/>'
    b.append(paper(1430, 330, 460, 640, 7, c))
    # 노트북
    b.append('<g transform="translate(620 560) rotate(-14)" filter="url(#shadow)">'
             '<rect width="560" height="360" rx="16" fill="#c4c9d6"/>'
             '<rect x="14" y="14" width="532" height="332" rx="8" fill="url(#screen)"/>'
             '<polyline fill="none" stroke="#f08c84" stroke-width="5" stroke-linejoin="round" '
             'points="50,280 120,250 190,262 260,200 330,214 400,150 470,120 520,90"/>'
             '<polyline fill="none" stroke="#8ea2dc" stroke-width="3" opacity="0.8" '
             'points="50,300 120,290 190,280 260,270 330,250 400,240 470,220 520,210"/>'
             '<rect x="50" y="50" width="160" height="12" rx="4" fill="#8ea2dc"/>'
             '<rect x="50" y="74" width="100" height="8" rx="4" fill="#4a5c94"/>'
             '<rect x="-20" y="360" width="600" height="26" rx="10" fill="#aab0c0"/></g>')
    # 계산기
    calc = '<rect width="200" height="290" rx="18" fill="#e9ebf1"/><rect x="18" y="20" width="164" height="56" rx="6" fill="#26345e"/>'
    calc += '<rect x="80" y="44" width="90" height="14" rx="3" fill="#cfe0ff" opacity="0.8"/>'
    for i in range(4):
        for j in range(4):
            col = "#f08c84" if (j == 3) else "#c9cedb"
            calc += f'<rect x="{18+j*42}" y="{96+i*46}" width="34" height="36" rx="7" fill="{col}"/>'
    b.append(f'<g transform="translate(1580 60) rotate(12)" filter="url(#shadowSm)">{calc}</g>')
    # 펜
    b.append('<g transform="translate(1280 880) rotate(-32)" filter="url(#shadowSm)">'
             '<rect width="360" height="18" rx="9" fill="#1b2d5c"/><rect x="300" width="60" height="18" rx="9" fill="#c7ccd9"/>'
             '<polygon points="0,2 -30,9 0,16" fill="#c7ccd9"/><rect x="60" y="-4" width="110" height="6" rx="3" fill="#c7ccd9"/></g>')
    # 커피잔
    b.append('<g transform="translate(820 230)" filter="url(#shadow)">'
             '<circle r="118" fill="#f4f1ec"/><circle r="92" fill="#e6e2db"/><circle r="78" fill="url(#coffee)"/>'
             '<ellipse cx="-20" cy="-26" rx="30" ry="12" fill="#fff" opacity="0.15"/>'
             '<rect x="104" y="-22" width="70" height="44" rx="22" fill="#f4f1ec"/></g>')
    # 안경
    b.append('<g transform="translate(1120 900) rotate(10)" fill="none" stroke="#0e1530" stroke-width="7" opacity="0.85" filter="url(#shadowSm)">'
             '<circle cx="0" cy="0" r="56"/><circle cx="140" cy="0" r="56"/><path d="M56 -6 Q70 -22 84 -6"/>'
             '<path d="M-56 -8 L-150 -40"/></g>')
    b.append(f'<rect width="{W}" height="{H}" fill="url(#lamp)"/>')
    save("hero-corporate", svg("".join(b), defs))


# ---------------------------------------------------------------- 3. 주거지와 공사 현장 (아침)
def renewal():
    r = random.Random(23)
    horizon = 700
    defs = """
<linearGradient id="sky3" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#2b3d72"/><stop offset="0.45" stop-color="#7f8fc4"/>
  <stop offset="0.8" stop-color="#f1c2b6"/><stop offset="1" stop-color="#fbe2d6"/>
</linearGradient>
<radialGradient id="sun3" cx="0.8" cy="0.62" r="0.35">
  <stop offset="0" stop-color="#fff4e6"/><stop offset="0.3" stop-color="#ffd8c6" stop-opacity="0.6"/>
  <stop offset="1" stop-color="#ffd8c6" stop-opacity="0"/>
</radialGradient>
<linearGradient id="ground3" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#3c4a78"/><stop offset="1" stop-color="#151f40"/>
</linearGradient>
<linearGradient id="mist3" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#fbe2d6" stop-opacity="0"/><stop offset="1" stop-color="#fbe2d6" stop-opacity="0.5"/>
</linearGradient>
"""
    b = [f'<rect width="{W}" height="{H}" fill="url(#sky3)"/>', f'<rect width="{W}" height="{H}" fill="url(#sun3)"/>']
    # 산 두 겹
    for col, off, amp, op in [("#8b8fb8", 120, 110, 0.6), ("#5d6898", 60, 80, 0.8)]:
        pts = [(0, horizon)]
        for x in range(0, W + 40, 40):
            pts.append((x, horizon - off - amp * (0.5 + 0.5 * math.sin(x / 260 + off)) - r.randint(0, 15)))
        pts.append((W, horizon))
        b.append(f'<polygon fill="{col}" opacity="{op}" points="%s"/>' % " ".join(f"{a:.0f},{c:.0f}" for a, c in pts))
    # 아파트 단지 (뒤)
    x = 0
    while x < W:
        w = r.randint(70, 110)
        h = r.randint(180, 300)
        b.append(f'<rect x="{x}" y="{horizon-h}" width="{w}" height="{h}" fill="#4d5b8c"/>')
        for i in range(int(h / 14)):
            b.append(f'<rect x="{x+6}" y="{horizon-h+6+i*14}" width="{w-12}" height="3" fill="#6a78a8" opacity="0.7"/>')
        x += w + r.randint(30, 70)
    b.append(f'<rect y="{horizon-200}" width="{W}" height="200" fill="url(#mist3)"/>')
    # 공사 중 건물 (철골 격자)
    for (bx, bw, bh) in [(1180, 260, 430), (1500, 220, 330)]:
        base = horizon + 40
        b.append(f'<rect x="{bx}" y="{base-bh}" width="{bw}" height="{bh*0.55:.0f}" fill="none"/>')
        floors = int(bh / 34)
        for i in range(floors + 1):
            y = base - i * 34
            b.append(f'<rect x="{bx}" y="{y-4}" width="{bw}" height="6" fill="#26315a"/>')
        for j in range(0, bw + 1, 52):
            b.append(f'<rect x="{bx+j-3}" y="{base-floors*34}" width="6" height="{floors*34}" fill="#26315a"/>')
        # 아래 절반은 외벽 완성
        done = floors // 2
        b.append(f'<rect x="{bx}" y="{base-done*34}" width="{bw}" height="{done*34}" fill="#e7e2ea"/>')
        for i in range(done):
            for j in range(0, bw - 20, 52):
                b.append(f'<rect x="{bx+j+12}" y="{base-(i+1)*34+9}" width="28" height="16" fill="#5a6a9c"/>')
        b.append(f'<rect x="{bx-10}" y="{base-floors*34-10}" width="{bw+20}" height="{floors*34-done*34+10}" fill="#f08c84" opacity="0.10"/>')

    def crane(x, base, h, jib, flip=1):
        s = f'<g stroke="#1b2550" stroke-width="3" fill="none">'
        s += f'<rect x="{x-12}" y="{base-h}" width="24" height="{h}"/>'
        for y in range(int(base - h), int(base), 24):
            s += f'<path d="M{x-12} {y} L{x+12} {y+24} M{x+12} {y} L{x-12} {y+24}"/>'
        jy = base - h
        s += f'<path d="M{x-90*flip} {jy} L{x+jib*flip} {jy} L{x+jib*flip} {jy+18} L{x-90*flip} {jy+18} Z"/>'
        for xx in range(0, jib, 30):
            s += f'<path d="M{x+xx*flip} {jy} L{x+(xx+30)*flip} {jy+18}"/>'
        s += f'<path d="M{x} {jy-70} L{x+jib*0.7*flip} {jy} M{x} {jy-70} L{x-90*flip} {jy}"/>'
        s += f'<line x1="{x+jib*0.6*flip}" y1="{jy+18}" x2="{x+jib*0.6*flip}" y2="{jy+180}"/></g>'
        s += f'<rect x="{x-90*flip-(30 if flip>0 else 0)}" y="{jy+18}" width="30" height="34" fill="#1b2550"/>'
        s += f'<rect x="{x+jib*0.6*flip-24}" y="{jy+180}" width="48" height="16" fill="#f08c84"/>'
        s += f'<circle cx="{x}" cy="{jy-72}" r="5" fill="#f08c84"/>'
        return s

    b.append(crane(1120, horizon + 40, 600, 420))
    b.append(crane(1760, horizon + 40, 520, 330, -1))
    # 저층 주택 (앞)
    ground = horizon + 40
    b.append(f'<rect y="{ground}" width="{W}" height="{H-ground}" fill="url(#ground3)"/>')
    x = -30
    row_y = ground + 60
    for row in range(3):
        x = -40 + row * 35
        y = row_y + row * 95
        while x < W:
            w = r.randint(90, 150)
            h = r.randint(50, 80)
            wall = r.choice(["#eeeaf0", "#e4e6ef", "#f4e6e3", "#d9deeb"])
            roof = r.choice(["#2d3a6a", "#3c4a7d", "#b8706c", "#46507d"])
            b.append(f'<g filter="url(#shadowSm)"><rect x="{x}" y="{y-h}" width="{w}" height="{h}" fill="{wall}"/>'
                     f'<polygon points="{x-8},{y-h} {x+w/2},{y-h-34} {x+w+8},{y-h}" fill="{roof}"/>'
                     f'<rect x="{x+14}" y="{y-h+16}" width="18" height="16" fill="#5a6a9c"/>'
                     f'<rect x="{x+w-34}" y="{y-h+16}" width="18" height="16" fill="#5a6a9c"/>'
                     f'<rect x="{x+w/2-9}" y="{y-28}" width="18" height="28" fill="#2d3a6a"/></g>')
            if r.random() < 0.3:
                b.append(f'<circle cx="{x+w+14}" cy="{y-26}" r="20" fill="#5f7a6a"/>')
            x += w + r.randint(20, 50)
    b.append(f'<rect y="{ground}" width="{W}" height="60" fill="#fbe2d6" opacity="0.18" filter="url(#soft)"/>')
    save("hero-renewal", svg("".join(b), defs))


# ---------------------------------------------------------------- 4. 도면과 돋보기
def blueprint():
    r = random.Random(41)
    defs = """
<linearGradient id="desk4" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#d9d3cc"/><stop offset="1" stop-color="#b9b2ad"/>
</linearGradient>
<linearGradient id="bp" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#22397a"/><stop offset="1" stop-color="#16285c"/>
</linearGradient>
<pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
  <path d="M24 0 L0 0 0 24" fill="none" stroke="#a9bdf0" stroke-width="0.6" opacity="0.35"/>
</pattern>
<radialGradient id="lens" cx="0.4" cy="0.35" r="0.7">
  <stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/><stop offset="0.6" stop-color="#dfe8ff" stop-opacity="0.12"/>
  <stop offset="1" stop-color="#9fb2e6" stop-opacity="0.25"/>
</radialGradient>
<radialGradient id="warm4" cx="0.75" cy="0.3" r="0.8">
  <stop offset="0" stop-color="#ffe9df" stop-opacity="0.35"/><stop offset="1" stop-color="#1b2d5c" stop-opacity="0.25"/>
</radialGradient>
<clipPath id="lensClip"><circle cx="0" cy="0" r="150"/></clipPath>
"""
    b = [f'<rect width="{W}" height="{H}" fill="url(#desk4)"/>']
    # 도면 내용
    plan = ""
    s = "#e8efff"
    rooms = [(0, 0, 360, 260), (360, 0, 300, 260), (660, 0, 240, 180), (660, 180, 240, 220),
             (0, 260, 220, 280), (220, 260, 440, 280), (660, 400, 240, 140)]
    for (x, y, w, h) in rooms:
        plan += f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="{s}" stroke-width="5"/>'
    for (cx, cy, rot) in [(360, 120, 0), (220, 400, 0), (660, 300, 90), (500, 260, 180)]:
        plan += (f'<g transform="translate({cx} {cy}) rotate({rot})"><path d="M0 0 L0 -60 A60 60 0 0 1 60 0" '
                 f'fill="none" stroke="{s}" stroke-width="2" opacity="0.8"/></g>')
    plan += f'<g stroke="{s}" stroke-width="1.5" opacity="0.8"><line x1="0" y1="-50" x2="900" y2="-50"/>'
    for x in [0, 360, 660, 900]:
        plan += f'<line x1="{x}" y1="-60" x2="{x}" y2="-40"/>'
    plan += '<line x1="-50" y1="0" x2="-50" y2="540"/><line x1="-60" y1="0" x2="-40" y2="0"/><line x1="-60" y1="540" x2="-40" y2="540"/></g>'
    for (x, y, w) in [(140, -74, 80), (480, -74, 80), (750, -74, 70), (60, 110, 120), (420, 110, 110), (700, 70, 110), (720, 270, 100), (60, 380, 100), (360, 380, 130)]:
        plan += f'<rect x="{x}" y="{y}" width="{w}" height="10" rx="3" fill="{s}" opacity="0.75"/>'
    # 계단/가구
    for i in range(8):
        plan += f'<line x1="680" y1="{420+i*14}" x2="880" y2="{420+i*14}" stroke="{s}" stroke-width="1.5" opacity="0.7"/>'
    plan += f'<rect x="260" y="300" width="160" height="90" rx="10" fill="none" stroke="{s}" stroke-width="2" opacity="0.7"/>'
    plan += f'<circle cx="560" cy="460" r="44" fill="none" stroke="{s}" stroke-width="2" opacity="0.7"/>'
    sheet = (f'<g transform="translate(720 90) rotate(-6)" filter="url(#shadow)">'
             f'<rect width="1180" height="860" fill="url(#bp)"/><rect width="1180" height="860" fill="url(#grid)"/>'
             f'<rect x="20" y="20" width="1140" height="820" fill="none" stroke="#e8efff" stroke-width="2" opacity="0.6"/>'
             f'<rect x="900" y="720" width="240" height="100" fill="none" stroke="#e8efff" stroke-width="2" opacity="0.7"/>'
             f'<rect x="920" y="745" width="140" height="10" fill="#e8efff" opacity="0.7"/><rect x="920" y="770" width="190" height="8" fill="#e8efff" opacity="0.5"/>'
             f'<g transform="translate(150 170)">{plan}</g></g>')
    b.append(sheet)
    # 자
    ruler = '<rect width="760" height="70" rx="4" fill="#f3efe6"/>'
    for i in range(0, 760, 12):
        hh = 26 if i % 60 == 0 else 14
        ruler += f'<rect x="{i+8}" y="0" width="2" height="{hh}" fill="#26345e"/>'
    ruler += '<rect x="0" y="54" width="760" height="16" fill="#f08c84" opacity="0.5"/>'
    b.append(f'<g transform="translate(560 860) rotate(-16)" filter="url(#shadowSm)">{ruler}</g>')
    # 도장 & 인주
    b.append('<g transform="translate(1690 880)" filter="url(#shadow)"><circle r="78" fill="#20305e"/><circle r="64" fill="#2b3d72"/>'
             '<circle r="30" fill="#f08c84"/></g>')
    b.append('<g transform="translate(1530 960) rotate(-8)" opacity="0.75"><circle r="60" fill="none" stroke="#e45f58" stroke-width="6"/>'
             '<rect x="-30" y="-24" width="60" height="10" fill="#e45f58"/><rect x="-30" y="-4" width="60" height="10" fill="#e45f58"/>'
             '<rect x="-30" y="16" width="60" height="10" fill="#e45f58"/></g>')
    # 돋보기 (확대된 도면)
    mag = (f'<g transform="translate(1260 430)">'
           f'<g clip-path="url(#lensClip)"><g transform="scale(1.6) translate(-200 -180)">'
           f'<rect x="-400" y="-400" width="1200" height="1000" fill="#1f3576"/>'
           f'<g transform="translate(-60 -40)">{plan}</g></g></g>'
           f'<circle r="150" fill="url(#lens)"/>'
           f'<circle r="150" fill="none" stroke="#1a2547" stroke-width="22"/>'
           f'<circle r="150" fill="none" stroke="#c9cfe0" stroke-width="4" opacity="0.6"/>'
           f'<g transform="rotate(40)"><rect x="160" y="-20" width="70" height="40" rx="8" fill="#1a2547"/>'
           f'<rect x="225" y="-26" width="240" height="52" rx="26" fill="#f08c84"/>'
           f'<rect x="240" y="-14" width="210" height="8" rx="4" fill="#fff" opacity="0.35"/></g></g>')
    b.append(f'<g filter="url(#shadow)">{mag}</g>')
    # 연필
    b.append('<g transform="translate(980 980) rotate(-4)" filter="url(#shadowSm)"><rect width="420" height="22" fill="#26345e"/>'
             '<polygon points="420,0 470,11 420,22" fill="#e8d2b5"/><polygon points="455,7 470,11 455,15" fill="#1b2550"/>'
             '<rect x="-30" width="30" height="22" fill="#f08c84"/></g>')
    b.append(f'<rect width="{W}" height="{H}" fill="url(#warm4)"/>')
    save("hero-legal", svg("".join(b), defs))


# ---------------------------------------------------------------- 5. 지적도 (법인소개)
def parcels():
    r = random.Random(3)
    w, h = 1200, 1500
    defs = """
<linearGradient id="pbg" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#eef1f8"/><stop offset="1" stop-color="#e3e8f3"/>
</linearGradient>
"""
    b = [f'<rect width="{w}" height="{h}" fill="url(#pbg)"/>']
    fills = ["#ffffff", "#f6f7fb", "#e6ebf7", "#dbe2f3", "#f9eceb"]
    blocks = []
    y = 40
    while y < h:
        bh = r.randint(220, 320)
        x = 40
        while x < w:
            bw = r.randint(260, 380)
            if w - x - 40 >= 160:
                blocks.append((x, y, min(bw, w - x - 40), bh))
            x += bw + 40
        y += bh + 40
    # 하천과 공원
    b.append('<path d="M-20 980 C 300 900, 520 1120, 820 1040 S 1180 980, 1240 1020 L1240 1080 C 1160 1050, 1000 1100, 820 1110 S 300 980, -20 1050 Z" fill="#bccbea"/>')
    hl = r.randrange(len(blocks))
    for k, (x, y, bw, bh) in enumerate(blocks):
        if 950 < y + bh / 2 < 1120:
            continue
        if r.random() < 0.08:
            b.append(f'<rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="6" fill="#cfdccf"/>')
            for i in range(14):
                b.append(f'<circle cx="{x+r.uniform(20,bw-20):.0f}" cy="{y+r.uniform(20,bh-20):.0f}" r="{r.randint(10,22)}" fill="#a9bfa9"/>')
            continue
        # 블록을 필지로 나누기
        cols = r.randint(2, 4)
        rows = 2
        xs = sorted([x] + [x + bw * (i + r.uniform(-0.2, 0.2)) / cols for i in range(1, cols)] + [x + bw])
        for i in range(rows):
            py = y + i * bh / rows
            for j in range(cols):
                px, pw = xs[j], xs[j + 1] - xs[j]
                f = r.choice(fills)
                stroke = "#9aa7c9"
                extra = ""
                if k == hl and i == 0 and j == 1:
                    f, stroke = "#f6c9c3", "#e46f66"
                    extra = f'<circle cx="{px+pw/2:.0f}" cy="{py+bh/rows/2:.0f}" r="10" fill="#e46f66"/>'
                b.append(f'<rect x="{px:.0f}" y="{py:.0f}" width="{pw:.0f}" height="{bh/rows:.0f}" fill="{f}" stroke="{stroke}" stroke-width="2"/>{extra}')
                if r.random() < 0.6:
                    b.append(f'<rect x="{px+12:.0f}" y="{py+12:.0f}" width="{r.randint(24,46)}" height="7" rx="3" fill="#8b98bd" opacity="0.6"/>')
    # 도로 중심선
    for yy in range(20, h, 260):
        b.append(f'<line x1="0" y1="{yy}" x2="{w}" y2="{yy}" stroke="#ffffff" stroke-width="2" stroke-dasharray="14 12" opacity="0.8"/>')
    save("about-parcels", svg("".join(b), defs, w, h))


if __name__ == "__main__":
    # 첫 화면 4장은 tools/3d 의 3D 렌더로 바뀌었고, 여기서는 법인소개 지적도만 만든다.
    parcels()
    print("svg written to", OUT)
