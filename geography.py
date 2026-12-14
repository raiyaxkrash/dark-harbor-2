"""Compile the survey into offline geometry. Run with Python 3 and shapely >=2.1."""
from shapely import Point, Polygon, LineString, MultiPoint, voronoi_polygons, union_all, prepare
from shapely.ops import substring
from shapely.affinity import scale
from math import *
from random import Random
import json
from pathlib import Path
rng=Random(1996)
def smooth(points,n=2,closed=False):
    for _ in range(n):
        pairs=list(zip(points,points[1:]+([points[0]] if closed else [])))
        q=[(x+(a-x)*t,z+(b-z)*t) for (x,z),(a,b) in pairs for t in (.23,.77)]
        points=q if closed else [points[0]]+q+[points[-1]]
    return points
def curve(coords,n=2):
    return LineString(smooth(coords,n))
def blob(coords):
    return Polygon(smooth(coords,2,True)).buffer(0)
def oval(x,z,a,b,offset=0):
    return blob([(x+a*cos(t)*(1+.12*sin(5*t+offset)+.06*cos(9*t)),z+b*sin(t)*(1+.06*sin(4*t+offset)+.09*cos(7*t))) for t in (j*pi/18 for j in range(36))])
# North is at the top. The mouths of the river converge below Zarechny island.
west=blob([(-230,-320),(180,-315),(279,-94),(315,-5),(310,34),(271,59),(265,78),(279,99),(328,127),(327,155),(301,179),(292,211),(244,235),(241,262),(262,290),(258,329),(226,358),(217,384),(235,409),(259,420),(252,443),(214,451),(191,433),(165,428),(151,459),(113,464),(108,434),(83,426),(70,383),(30,369),(17,339),(-19,348),(-65,310),(-191,338)])
east=blob([(302,-300),(830,-300),(850,333),(661,344),(633,332),(611,355),(626,387),(600,410),(560,410),(536,436),(517,462),(471,476),(444,453),(475,431),(470,414),(420,419),(391,410),(399,384),(435,370),(418,349),(377,352),(371,326),(389,302),(399,262),(374,237),(325,207),(324,189),(348,161),(350,116),(300,90),(294,73),(341,41),(345,-12)])
lake=oval(455,86,42,30,1)
east=east.difference(lake)
island=blob([(306,218),(346,231),(382,259),(377,298),(351,342),(310,363),(263,360),(276,299),(254,258),(271,237)])
islets=[oval(*v) for v in [(307,398,21,11),(350,370,11,19),(277,468,32,12),(389,472,11,6),(556,476,10,14),(457,87,9,5),(370,439,20,7),(333,489,9,8)]]
land=union_all([west,east,island,*islets])
centers=[(179,118),(216,204),(379,75),(86,271),(194,292),(186,382),(397,177),(532,320),(88,179),(89,369),(562,208),(551,88),(104,70),(468,245),(313,286),(493,402)]
angles=[-8,20,-21,10,-22,13,31,-13,-32,-9,34,11,24,-19,29,-18]
sets=[[12,0,8,1,3,4,9,5],[2,11,6,13,10,7,15],[14]]
areas=[None]*16
def parts(g,kind='LineString'):
    if g.geom_type==kind:return [g] if not g.is_empty else []
    return sum([parts(v,kind) for v in getattr(g,'geoms',[])],[])
box=Polygon([(31,35),(608,35),(608,451),(31,451)])
for ids,region in zip(sets,[west,east,island]):
    for i,cell in zip(ids,voronoi_polygons(MultiPoint([centers[j] for j in ids]),extend_to=land,ordered=True).geoms if len(ids)>1 else [region]):
        areas[i]=max(parts(cell.intersection(region).intersection(box),'Polygon'),key=lambda a:a.area)
# Through routes include bridges across both arms, the northern ford and the lake outlet.
avenues=[
[(-55,158),(49,147),(127,130),(194,119),(231,112),(268,89),(328,75),(387,58),(457,37),(535,78),(645,102)],
[(-50,258),(58,248),(103,213),(154,207),(217,203),(277,181),(340,175),(407,171),(461,183),(539,199),(665,157)],
[(14,-60),(60,66),(87,159),(92,199),(85,256),(101,303),(95,366),(133,431)],
[(158,-45),(134,78),(196,139),(209,194),(184,251),(189,305),(153,361),(202,405),(232,422)],
[(63,339),(147,315),(198,287),(245,270),(315,284),(383,302),(440,301),(524,321),(598,371)],
[(375,-74),(389,48),(380,103),(396,168),(455,226),(461,276),(466,322),(508,402),(472,450)],
[(594,-75),(539,91),(529,153),(568,225),(573,279),(540,320),(494,372),(445,396),(411,399)],
[(191,387),(244,334),(301,308),(333,273),(376,209),(414,172),(495,116),(562,66)],
[(512,5),(516,99),(482,141),(441,143),(389,135),(363,103)],
[(98,71),(158,56),(205,51),(260,77),(284,133),(250,172),(215,205),(203,227),(174,239),(125,218),(86,176),(38,164)],
[(575,382),(500,353),(450,339),(407,338)],
[(110,177),(158,178),(185,157),(229,148),(241,161),(235,196),(219,222),(197,222),(182,200),(189,184),(213,177),(240,179)],
[(278,253),(306,272),(336,290),(343,310),(305,335),(288,317),(306,279),(345,254)]
]
rail=[curve([(-45,94),(98,108),(170,99),(224,91),(269,131),(322,145),(383,143),(429,119),(485,137),(568,131),(665,67)],3),curve([(36,103),(66,105),(120,125),(143,206),(131,274),(126,326),(162,361),(216,395)],3)]
arteries=[curve(a,3) for a in avenues[:-1]]
shore=land.boundary
roads=[]
for a in arteries:
    for seg in parts(a.intersection(land.buffer(-1.3))):
        if seg.length>3: roads.append([seg,1])
bridges=[]
for j,a in enumerate(arteries+rail):
    for seg in parts(a.difference(land.buffer(-1.35))):
        if seg.length>2 and land.contains(Point(seg.coords[0])) and land.contains(Point(seg.coords[-1])):
            bridges.append([seg,int(j>=len(arteries))])
# Coastal boulevards follow the banks, linking piers and local streets.
for coast in [west,east,island]:
    for l in parts(coast.buffer(-5).boundary.intersection(box.buffer(3))):
        if l.length>12:roads.append([l.simplify(.28),2])
mains=union_all([*rail,*arteries,*[l for l,k in roads if k==2]])
for i,(x,z) in enumerate(centers):
    ang=radians(angles[i])
    for axis in (0,1):
        a=ang+pi/2*axis
        step=35 if axis==0 else (46 if i not in (1,8,13,14) else 38)
        amp=[2,4,7,1,4,2,5,4,5,1,4,6,8,2,3,2][i]
        for j in range(-4,5):
            points=[]
            for u in range(-160,167,6):
                v=j*step+(6 if axis else -2)+amp*sin(u*.042+i+axis*4)+amp*.3*cos(.085*u+j)
                points.append((x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a)))
            limit=areas[i].buffer(-1.5).intersection(land.buffer(-5))
            for seg in parts(LineString(points).intersection(limit)):
                if seg.length<12:continue
                a0,a1=seg.coords[0],seg.coords[-1]
                from shapely.ops import nearest_points
                new=list(seg.coords)
                for side,p in [(0,a0),(-1,a1)]:
                    a2,b2=nearest_points(Point(p),mains)
                    if a2.distance(b2)<13 and land.contains(LineString([a2,b2])):
                        if side==0:new.insert(0,b2.coords[0])
                        else:new.append(b2.coords[0])
                roads.append([LineString(new).simplify(.22),0])
for i,area in enumerate(areas):
    for j in range(i):
        for l in parts(area.intersection(areas[j]).intersection(land.buffer(-5))):
            if l.length>14:roads.append([l,0])
roads.extend([[r,3] for r in rail])
def nearpoint(line,t):
    p=line.interpolate(t);u=line.interpolate(max(0,t-.65));v=line.interpolate(t+.65)
    a=atan2(v.y-u.y,v.x-u.x)
    return p.x,p.y,a
roadArea=union_all([l.buffer([1.31,2.44,1.35,1.9][k],quad_segs=3) for l,k in roads])
safe=land.buffer(-3.85).difference(roadArea.buffer(3.08,quad_segs=3))
prepare(safe)
allowed=[a.buffer(1) for a in areas]
for v in allowed:prepare(v)
candidates=[[] for _ in centers]
for l,k in roads:
    if k==3:continue
    for t in range(2,int(l.length),1):
        x,z,a=nearpoint(l,t)
        for side in (-1,1):
            for d in ([6.1,7.65,9.3] if k==1 else [5.2,6.6,8.15]):
                u=x-side*d*sin(a);v=z+side*d*cos(a)
                p=Point(u,v)
                if not safe.contains(p):continue
                for i,area in enumerate(allowed):
                    if area.contains(p):
                        cx,cz=centers[i];dist=hypot(cx-u,cz-v)
                        candidates[i].append([dist*(.47 if i in (0,1,3,4,5,8,9,13) else .19)+rng.random()*13-k*1.6,u,v,a+(pi if side>0 else 0),k])
                        break
                break
positions=[[] for i in centers]
taken=[]
for i in sorted(range(16),key=lambda j:len(candidates[j])):
    for gap in (9.5,9.1,8.7,8.3,7.95,7.6,7.25,6.91,6.62):
        if len(positions[i])==64:break
        if positions[i]:del taken[-len(positions[i]):];positions[i]=[]
        for _,x,z,a,k in sorted(candidates[i]):
            if all((x-u)**2+(z-v)**2>gap**2 for u,v in taken):
                positions[i].append([x,z,a,k]);taken.append((x,z))
                if len(positions[i])==64:break
    print(i,int(areas[i].area),len(candidates[i]),len(positions[i]),gap)
def coords(geom):
    return [[round(x,2),round(y,2)] for x,y in geom.coords]
def dump(name,d):
    Path(name).write_text("'use strict';\nconst survey="+json.dumps(d,ensure_ascii=False,separators=(',',':'))+";\n",encoding='utf8')

assert all(len(p)==64 for p in positions)
# Place the station by the line and lighthouses on separate points.
for d,idx,x,z in [(0,0,196,109),(1,0,219,201),(5,4,236,423),(5,24,164,421),(2,21,379,73),(3,0,80,265),(9,0,85,365),(13,5,463,251),(4,16,221,283)]:
    group=positions[d]
    other=min(range(len(group)),key=lambda i:hypot(group[i][0]-x,group[i][1]-z))
    group[idx],group[other]=group[other],group[idx]
for group in positions:
    for pt in group:
        x,z,a,k=pt
        near=min(hypot(x-u,z-v) for u,v in taken if (u,v)!=(x,z))
        pt.append(min(4.5,near*.49,roadArea.distance(Point(x,z))+.2))
        pt[:]=[round(q,3) for q in pt]
blocks=union_all([Point(*v).buffer(4.45,quad_segs=2) for v in taken])
grass=land.buffer(-1.3).difference(roadArea.buffer(.8)).difference(blocks)
prepare(grass)
trees=[]
for n in range(31000):
    x=rng.uniform(-66,693); z=rng.uniform(-75,470)
    density=sin(x*.063)+sin(z*.093+x*.016)+cos(x*.14-z*.119)
    outside=x<33 or x>606 or z<40
    if not outside and density<.18 and rng.random()>.13:continue
    if grass.contains(Point(x,z)):trees.append([round(x,1),round(z,1),round(rng.uniform(.52,1.52),2)])
crossings=[]
for j,a in enumerate(arteries):
    for b in arteries[:j]:
        for p in parts(a.intersection(b),'Point'):
            if land.contains(p):
                x,z,ang=nearpoint(a,a.project(p))
                crossings.append([round(x,2),round(z,2),round(ang,3)])
print(len(trees),'trees',len(roads),'streets',len(bridges),'bridges',len(crossings),'squares')
dump('survey.js',dict(roads=[[coords(l),k] for l,k in roads],traffic=[coords(l) for l in arteries],rails=[coords(l) for l in rail],bridges=[[coords(l),k] for l,k in bridges],land=[coords(a.exterior) for a in [west,east,island,*islets]],lake=coords(lake.exterior),lots=positions,areas=[coords(a.exterior) for a in areas],centers=centers,trees=trees,squares=crossings))
