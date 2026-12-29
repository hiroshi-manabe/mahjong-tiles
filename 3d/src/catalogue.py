"""Stable tile codes and optional red-five variants in catalogue order."""

STANDARD = tuple(r+s for s in 'mps' for r in '1234567890') + tuple(r+'z' for r in '1234567')
DOTTED = {f'0{s}-dotted': f'0{s}' for s in 'mps'}
CODES = STANDARD + tuple(DOTTED)
