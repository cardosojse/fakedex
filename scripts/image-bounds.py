"""Regenerate display bounds without modifying original PNG files. Requires Pillow."""
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
paths = set()
for pokemon in json.loads((root / 'pokemons.json').read_text()):
    for key in ['img', 'shiny', 'altForm', 'altFormShiny']:
        if pokemon.get(key):
            paths.add(pokemon[key])
    paths.update(stage['img'] for stage in pokemon['evolution'])
bounds = {}
for path in sorted(paths):
    with Image.open(root / 'public' / path) as original:
        image = original.convert('RGBA')
        box = image.getbbox()
        # Kalarudon's normal export has faint stray pixels far to the right.
        # Ignore that export residue when framing, keeping the PNG untouched.
        if path == 'images/catalog/135.png':
            box = image.getchannel('A').point(lambda alpha: 255 if alpha > 30 else 0).getbbox()
        if box:
            left, top, right, bottom = box
            bounds[path] = dict(width=image.width, height=image.height, left=left, top=top, right=right, bottom=bottom)
(root / 'src' / 'image-bounds.json').write_text(json.dumps(bounds, indent=2) + '\n')
print(f'Updated display bounds for {len(bounds)} images.')
