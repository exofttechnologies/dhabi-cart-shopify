from PIL import Image
import numpy as np

# Load alpha mask
img = Image.open('assets/dirham-symbol.png')
w, h = img.size
alpha = np.array(img)[:,:,3]
# Threshold
binary = (alpha > 120).astype(np.uint8)

# Let's inspect horizontal spans (run-length encoding) or contours
# Writing run-length rectangles or vectorizing with simplified polygons:
rects = []
for y in range(h):
    row = binary[y]
    diff = np.diff(np.pad(row, (1, 1), 'constant'))
    starts = np.where(diff == 1)[0]
    ends = np.where(diff == -1)[0]
    for s, e in zip(starts, ends):
        rects.append((s, y, e - s, 1))

print(f'RLE rects count: {len(rects)}')
