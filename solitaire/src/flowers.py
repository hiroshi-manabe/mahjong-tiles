"""Four plants in ascending seat order."""
from inscriptions import titled
from ink import *

def plum_blossom(x,y,r,angle=0):
    petals=merge(*(move(ellipse(0,-9.3,7.4,7.7),0,0,i*72) for i in range(5)))
    ring=petals.difference(ellipse(0,0,7.9))
    filaments=merge(*(move(ellipse(0,-4.8,1.13,1.95),0,0,i*60) for i in range(6)),ellipse(0,0,1.6))
    return move(merge(ring,filaments),x,y,angle,r/17)

def plum():
    t=titled('1f','梅')
    wood=merge(
        shape('14 139 Q20 130 21 119 L19 111 Q20 105 32 97 L39 88 Q50 83 59 81 L74 69 L86 68 L100 56 L103 57 L89 73 L77 75 L67 83 L62 90 Q50 90 44 96 L32 110 L34 117 L29 128 L26 143 L17 145 Z'),
        pen('39 94 Q40 84 32 74 L34 59 Q33 53 27 50',(5,4,3.2,2.4,1)),
        pen('33 68 L48 55 Q50 42 46 34',(3.3,2.8,2.3,.9)),
        pen('44 87 Q60 74 57 51 L61 46',(3.1,2.8,2.4,1.1)),
        pen('55 87 Q66 116 88 110',(4.3,3.4,2.8,2.2,1.2)),
        pen('82 105 Q85 117 96 123',(3,2,1)),
        pen('27 116 Q42 108 45 125',(3.1,2.8,1.4)),
        pen('23 120 L14 110 L15 101',(3.9,2,1)),
        pen('79 72 L79 61 L85 55',(2.6,1.8,1)))
    t.add(INK,wood.difference(merge(pen('18 140 Q27 123 24 111',(1.9,2.1,.8)),
         pen('34 101 L42 92 L52 88',(1,1.6,.8)))))
    t.add(GREEN,blade(66,95,57,95,51,113,7.7),blade(68,98,72,107,62,118,5.7),
        blade(41,61,36,49,37,42,5.5),blade(82,69,74,57,74,51,5))
    t.add(RED,plum_blossom(30,68,15,13),plum_blossom(67,78,18.2,27),
          plum_blossom(90,106,14,-7),plum_blossom(51,42,11.7,7),
          ellipse(99,58,4.5,6,40),ellipse(29,51,3.6,4.8,-33),ellipse(97,124,5.1,3.65,35),
          plum_blossom(45,124,11.4,-8),space=1.35)
    t.save()

def orchid_bloom(x,y,r,theta):
    lobes=merge(shape('-2 -3 C-10 -17 -1 -26 2 -21 C6 -15 4 -10 1 -3 Z'),
        shape('-4 1 C-21 4 -27 -6 -23 -8 Q-16 -11 -4 -3 Z'),
        shape('4 -2 C13 -12 23 -11 25 -5 Q21 2 4 1 Z'),
        shape('-3 3 C-21 6 -22 21 -14 16 Q-6 13 -3 3 Z'),
        shape('3 3 Q5 16 17 16 C22 15 17 7 3 3 Z'))
    lip=shape('-1 3 C-4 5 -1 7 -4 11 C-6 15 -1 20 4 16 Q6 14 3 10 L1 4 Z')
    return move(merge(lobes,ellipse(0,0,2.65,2.15),lip),x,y,theta,r)

def orchid():
    t=titled('2f','蘭')
    t.add(GREEN, pen('55 140 Q56 73 35 58',(3.9,3,2.5)),pen('58 141 Q57 98 87 69',(3.9,2.9,1.6)),
          pen('52 105 Q48 90 32 92',(3.1,2.6,1.8)),pen('49 86 Q56 71 65 52',(2.5,2.2,1)),
          blade(58,144,3,107,17,70,6.3),
          blade(56,144,12,112,12,137,6.4),
          blade(52,144,20,82,77,102,6.8),
          blade(54,143,77,94,108,101,8.3),
          blade(62,144,86,103,105,134,6.9),
          blade(63,144,103,125,94,85,5.3),

          blade(55,143,48,43,61,26,4.7))
    t.add(RED,orchid_bloom(36,61,.99,-14),orchid_bloom(85,70,.87,18),orchid_bloom(30,96,.7,-35),
          ellipse(65,53,3.4,6.6,28),space=1.15)
    t.save()

def mum(x,y,r,theta):
    petals=[]
    for i in range(17):
        petal=blade(0,-15,6,-25,(i%3-1)*1.8,-35+(i%2)*2,5.2)
        petals.append(move(petal,0,0,i*360/17))
    for i in range(10):
        petals.append(move(blade(0,-5,4,-13,0,-18,4.2),0,0,i*36+10))
    return move(merge(*petals,ellipse(0,0,4.2)),x,y,theta,r)

def mum_leaf(x,y,rot,k):
    leaf=shape('0 0 Q-9 -2 -14 -12 L-7 -11 Q-16 -17 -16 -28 L-8 -24 Q-7 -34 0 -39 Q6 -35 6 -26 L14 -31 Q17 -20 7 -15 L16 -18 Q15 -6 0 0 Z')
    vein=merge(pen('0 1 Q-3 -21 0 -33',(1.5,2.4,1)),pen('-1 -12 L8 -21',(2,1.4)),pen('-1 -14 L-10 -20',(2,1)))
    return move(leaf.difference(vein),x,y,rot,k)

def chrysanthemum():
    t=titled('3f','菊')
    t.add(GREEN,pen('58 145 Q60 119 43 76',(5.2,4.4,3.4,2.7)),
          pen('57 128 Q65 97 88 87',(3.8,3.2,2.4)),
          pen('54 119 L41 114',(3,2)),pen('59 137 L74 124',(3,2)),
          mum_leaf(45,116,-57,.93),mum_leaf(74,125,67,.92),
          mum_leaf(54,138,-73,.78),mum_leaf(64,106,6,.63),
          blade(80,93,98,104,107,94,8))
    t.add(RED,mum(43,69,.912,6),mum(90,74,.524,23),space=1.35)
    t.save()

def cane(base,top,dx,w,ys):
    def xx(y):return base+dx*(144-y)/(144-top)
    stalk=[]
    for a,b in zip(ys,ys[1:]):
        x0,x1=xx(a),xx(b)
        stalk.append(shape(f'{x0-w} {a} Q{(x0+x1)/2-w*.66} {(a+b)/2} {x1-w} {b} Q{x1} {b-1.8} {x1+w} {b} Q{(x0+x1)/2+w*.65} {(a+b)/2} {x0+w} {a} Q{x0} {a-1.9} {x0-w} {a} Z').difference(
            pen(f'{x0+w*.38} {a+3} L{x1+w*.38} {b-4}',(1.4,1.8,1))))
    return merge(*stalk).difference(merge(*(pen(f'{xx(y)-w-1} {y} Q{xx(y)} {y-2.3} {xx(y)+w+1} {y}',1.85) for y in ys[1:-1])))

def bamboo():
    t=titled('4f','竹')
    t.add(GREEN,cane(39,27,8,5.9,[27,61,97,144]),cane(82,68,-9,4.3,[68,104,144]))
    t.add(GREEN,pen('46 59 Q53 52 65 52 Q74 52 92 55',(3.6,2.7,1.3)),
          pen('44 63 Q35 49 26 49',(2.6,1.9,1)),
          pen('40 99 Q33 89 24 91',(3,2.1,1.4)),pen('79 107 Q91 94 99 93',(2.9,2,1)),
          pen('78 102 Q64 93 55 100',(2.8,2,1)),
          blade(54,54,56,37,69,23,7.7),blade(64,52,60,68,50,80,7.1),
          blade(67,53,73,66,65,83,6.3),blade(76,54,92,49,106,64,7.6),
          blade(82,55,96,64,93,80,8.2),blade(31,49,18,48,12,66,7.3),
          blade(34,51,21,61,27,78,7.5),blade(30,91,16,78,12,82,6),
          blade(28,92,17,94,12,111,7.2),blade(34,93,22,108,27,123,7.4),
          blade(60,98,48,100,47,119,6.8),blade(65,98,72,115,58,133,7.4),
          blade(96,94,99,85,108,76,6.1),blade(89,98,104,101,108,116,6.3),
          blade(87,98,87,117,102,130,8.4))
    t.save()

def draw():
    for f in (plum,orchid,chrysanthemum,bamboo):f()

if __name__=='__main__':draw()
