"""White Dragon study. Four small mirrored curves in the inner corners."""
from ink import Drawing, BLUE, sh, aff, pen

def rounded(x,y,r):
    return sh.box(x+r,y+r,120-x-r,158-y-r).buffer(r,quad_segs=12)

def draw():
    tile=Drawing('5z-frame','白板')
    outer=rounded(17,16,3.2).difference(rounded(22.65,21.65,1.25))
    inner=rounded(25.1,24.1,1.5).difference(rounded(28.7,27.7,1.05))
    corner=pen('26.8 44.4 C 37.5 44.4 30.3 37.7 34 33 C 38.7 29.3 45.4 36.5 45.4 25.8',3.55)
    tile.add(BLUE,outer,inner,*(aff.scale(corner,x,y,origin=(60,79)) for x in (-1,1) for y in (-1,1)))
    tile.save()

if __name__=='__main__':draw()
