"""Regenerate the physical accessory models, SVG faces and catalogue."""
import chips, dice, markers, sticks
from check import verify

if __name__ == '__main__':
    for family in (sticks, dice, markers, chips):
        family.build()
    verify()
