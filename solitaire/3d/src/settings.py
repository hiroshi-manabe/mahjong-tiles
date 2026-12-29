"""Use the same source modules as the full riichi set, without changing its assets."""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = Path(os.environ.get('MAHJONG_REPO', ROOT.parents[1])).resolve()
if not (REPO / '3d/src/mesh.py').exists():
    raise SystemExit('Set MAHJONG_REPO to a Japanese Mahjong Tiles v1.4.0 checkout.')
sys.path.insert(0, str(REPO / '3d/src'))
CODES = tuple(f'{n}{s}' for s in 'ft' for n in range(1,5)) + ('5z-frame',)
FINISHES = ('textured','baked','normal','engraved')
