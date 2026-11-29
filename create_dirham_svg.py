import base64
from PIL import Image

img = Image.open('assets/dirham-symbol.png')
w, h = img.size

with open('assets/dirham-symbol.png', 'rb') as f:
    b64 = base64.b64encode(f.read()).decode('ascii')

svg_content = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="1em" height="1em" class="dirham-symbol-svg" aria-label="AED" style="vertical-align: -0.15em; display: inline-block;">
  <image href="data:image/png;base64,{b64}" width="{w}" height="{h}"/>
</svg>'''

with open('assets/dirham-symbol.svg', 'w') as f:
    f.write(svg_content)

print(f'dirham-symbol.svg generated successfully ({w}x{h})')
