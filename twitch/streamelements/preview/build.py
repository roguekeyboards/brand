# Builds self-contained preview pages in preview/built/, with each widget's CSS, JS and the Sora fonts
# inlined, so they open straight from disk. Run from twitch/streamelements: python3 -I preview/build.py
import base64, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
fonts = root.parent.parent / 'dist' / 'fonts'  # the brand repo's own fonts
face = ''.join(
    f"@font-face{{font-family:'Sora';font-weight:{w};src:url(data:font/woff2;base64,"
    f"{base64.b64encode((fonts / f'sora-latin-{w}.woff2').read_bytes()).decode()}) format('woff2');}}"
    for w in (300, 400, 500)
)
out = root / 'preview' / 'built'
out.mkdir(exist_ok=True)
for name, w, h in (('chat', 560, 800), ('alerts', 900, 320)):
    page = (root / 'preview' / f'{name}.html').read_text()
    css = re.sub(r'@import url\([^)]*\);', '', (root / name / 'widget.css').read_text())
    js = (root / name / 'widget.js').read_text()
    page = re.sub(r'<link rel="stylesheet" href="[^"]*fonts.css" />', f'<style>{face}</style>', page)
    page = page.replace(
        f'<link rel="stylesheet" href="../{name}/widget.css" />',
        f'<style>{css} html,body{{background:#8e3fa4}} body{{width:{w}px;height:{h}px;position:relative}}</style>',
    )
    page = page.replace(f'<script src="../{name}/widget.js"></script>', f'<script>{js}</script>')
    (out / f'{name}.html').write_text(page)
    print(out / f'{name}.html')
