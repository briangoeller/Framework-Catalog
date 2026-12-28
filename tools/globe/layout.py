#!/usr/bin/env python3
"""Lay the catalog out on a globe. Writes tools/globe/layout.json.

Rerun this only when entries, links or gravities change, then run build_globe.py.
Unlike the build scripts it needs: numpy, scipy, networkx, contourpy.

  pip install numpy scipy networkx contourpy
  python3 tools/globe/layout.py

Each gravity (manifest/gravities.csv) is a continent. Its land area follows the
number of links its entries have. Linked entries pull together, and borders
follow clusters of linked entries. An entry without links becomes an island.
Continent centers are fixed, so new links reshape a continent but do not move it.
"""
import json,math,random,sys
from collections import Counter
from pathlib import Path
import contourpy,networkx as nx,numpy as np
from scipy.ndimage import gaussian_filter
HERE=Path(__file__).resolve().parent; sys.path.insert(0,str(HERE.parent))
from build_globe import GRAVITIES as G,load_map,fingerprint  # noqa: E402
P,L,DISC=load_map()          # entry -> gravity, linked pairs, entry -> discipline
deg=Counter(x for a,c in L for x in(a,c)); rng=np.random.default_rng(7); random.seed(7)
gi={g:i for i,g in enumerate(G)}
area={n:deg[n]+.5 for n in P}; tot=sum(area.values()); LAND=.36
A={g:sum(area[n] for n in P if P[n]==g)/tot*LAND for g in G}          # fraction of the sphere
R=np.array([math.acos(1-2*A[g]) for g in G])                              # cap radius, radians
CENTERS=[[-73.93, -36.98], [170.27, -60.23], [-170.01, 47.85], [86.84, -30.78], [22.79, -49.57], [-151.9, -8.93], [141.74, 2.06], [76.42, 27.55], [-104.43, 25.34], [-6.44, -7.27]]   # lon, lat; same order as GRAVITIES
X=np.array([[math.cos(math.radians(la))*math.cos(math.radians(lo)),math.cos(math.radians(la))*math.sin(math.radians(lo)),math.sin(math.radians(la))] for lo,la in CENTERS])

lon0=np.arctan2(X[:,1],X[:,0]); lat0=np.arcsin(X[:,2])
def inv(x,y,i):   # Lambert azimuthal equal-area back to lon/lat
    r=np.hypot(x,y)+1e-12; c=2*np.arcsin(np.clip(r/2,0,1)); p0=lat0[i]
    la=np.arcsin(np.clip(np.cos(c)*math.sin(p0)+y*np.sin(c)*math.cos(p0)/r,-1,1)); lo=lon0[i]+np.arctan2(x*np.sin(c),r*math.cos(p0)*np.cos(c)-y*math.sin(p0)*np.sin(c))
    return (np.degrees(lo)+180)%360-180,np.degrees(la)
def bearing(i,j):
    dl=lon0[j]-lon0[i]; y=math.sin(dl)*math.cos(lat0[j]); x=math.cos(lat0[i])*math.sin(lat0[j])-math.sin(lat0[i])*math.cos(lat0[j])*math.cos(dl)
    return np.array([y,x])/math.hypot(x,y)
unit=4*math.pi*LAND/tot                 # steradians per unit of area
land=[];ent=[]
for i,g in enumerate(G):
    N=[n for n in P if P[n]==g]; ix={n:k for k,n in enumerate(N)}; m=len(N)
    r=np.array([math.sqrt(area[n]*unit/math.pi) for n in N]); RR=2*math.sin(R[i]/2)
    I=[(ix[a],ix[c]) for a,c in L if P[a]==g==P[c]]
    pull=np.zeros((m,2)); H=nx.Graph(); H.add_nodes_from(range(m)); H.add_edges_from(I)
    for a,c in L:
        for u,v in((a,c),(c,a)):
            if P[u]==g and P[v]!=g: pull[ix[u]]+=bearing(i,gi[P[v]])
    com=[sorted(c) for c in nx.community.greedy_modularity_communities(H,resolution=.7)] if I else [[k] for k in range(m)]
    big=[c for c in com if len(c)>=4]; lab=np.full(m,-1)
    for q,c in enumerate(big): lab[c]=q
    iso=np.array([deg[n]==0 for n in N])
    p=rng.normal(size=(m,2))*RR*.35+pull*RR*.12
    for q,c in enumerate(big):
        t=2*math.pi*q/len(big); p[c]=p[c]*.4+RR*.5*np.array([math.cos(t),math.sin(t)])
    I=np.array(I).reshape(-1,2)
    for it in range(900):
        f=-p*.035+pull/np.maximum(1,np.abs(pull).sum(1))[:,None]*RR*.018
        if len(I):
            dv=p[I[:,1]]-p[I[:,0]]; np.add.at(f,I[:,0],dv*.09); np.add.at(f,I[:,1],-dv*.09)
        for q,c in enumerate(big): f[c]+=(p[c].mean(0)-p[c])*.03
        D=p[:,None]-p[None]; ds=np.sqrt((D**2).sum(-1))+1e-9; ov=np.clip((r[:,None]+r[None])*.98-ds,0,None); np.fill_diagonal(ov,0)
        f+=(D/ds[...,None]*ov[...,None]).sum(1)*.45; p=p+f*(1-it/1300)
    p-=np.average(p,axis=0,weights=r**2)
    far=np.hypot(*p[~iso].T).max()
    p*=RR*.9/far; far=RR*.9; ext=RR*1.25+.16; M=320; ax=np.linspace(-ext,ext,M); gx,gy=np.meshgrid(ax,ax)
    dd=np.sqrt((gx[None]-p[:,0,None,None])**2+(gy[None]-p[:,1,None,None])**2)
    noise=sum(a*np.sin(gx*fx+u)*np.sin(gy*fy+v) for a,fx,fy,u,v in [(.5/z,rng.uniform(.6,1.4)*z*16,rng.uniform(.6,1.4)*z*16,*rng.uniform(0,6.3,2)) for z in(1,1.7,2.9,4.7) for _ in range(2)])
    ker=np.exp(-(dd/(r[:,None,None]*1.15))**2); fld=ker[~iso].sum(0)*(1+.28*noise)
    cell=(ax[1]-ax[0])**2; goal=sum(area[n] for n in N)*unit; thr=np.sort(fld.ravel())[::-1][min(M*M-1,int(goal/cell))]
    ks=np.where(iso)[0]; t0=rng.random()*6.28
    for q,k in enumerate(ks):                                   # unlinked entries: islands just off the coast
        t=t0+2*math.pi*q/len(ks); u=np.array([math.cos(t),math.sin(t)]); tt=np.linspace(0,ext*.98,400)
        on=[fld[int(round((u[1]*z+ext)/(2*ext)*(M-1))),int(round((u[0]*z+ext)/(2*ext)*(M-1)))]>thr for z in tt]
        p[k]=u*(max(z for z,o in zip(tt,on) if o)+.06)
    dd=np.sqrt((gx[None]-p[:,0,None,None])**2+(gy[None]-p[:,1,None,None])**2)
    for k in range(m): fld=np.maximum(fld,thr*(1.6*np.exp(-(dd[k]/max(.02 if iso[k] else .011,r[k]*.62))**2)))   # every entry stands on land
    msk=fld>thr
    rings=[]
    for ln in contourpy.contour_generator(ax,ax,fld).lines(thr):
        if len(ln)<5: continue
        x,y=ln[:,0],ln[:,1]; ar=abs(np.dot(x,np.roll(y,1))-np.dot(y,np.roll(x,1)))/2; inside=False
        if ar<cell*4: continue
        s=ln[::2] if len(ln)>40 else ln; lo,la=inv(s[:,0],s[:,1],i); rings.append([[round(float(a),2),round(float(b),2)] for a,b in zip(lo,la)])
    near=(dd/r[:,None,None]).argmin(0); own=lab.copy()
    for k in range(m):
        if own[k]<0 and not iso[k] and big:
            o=[q for q in range(m) if lab[q]>=0]; own[k]=lab[min(o,key=lambda q:np.hypot(*(p[q]-p[k])))]
    C=own[near]; bor=[]
    for q in range(len(big)):
        z=np.where(msk,(C==q).astype(float),np.nan)
        zz=gaussian_filter((C==q).astype(float),1.6); zz=np.ma.array(zz,mask=~msk)
        for ln in contourpy.contour_generator(ax,ax,zz).lines(.5):
            if len(ln)<5: continue
            s=ln[::2]; lo,la=inv(s[:,0],s[:,1],i); bor.append([[round(float(a),2),round(float(b),2)] for a,b in zip(lo,la)])
    lo,la=inv(p[:,0],p[:,1],i)
    ctry=[]
    for q,c in enumerate(big):
        a,b=inv(*[np.array([v]) for v in p[c].mean(0)],i); hub=max(c,key=lambda k:deg[N[k]]); ds=Counter(DISC[N[k]] for k in c).most_common(1)[0]
        ctry.append(dict(hub=N[hub],n=int((own==q).sum()),disc=ds[0],share=round(ds[1]/len(c),2),at=[round(float(a[0]),2),round(float(b[0]),2)]))
    got=msk.sum()*cell/(4*math.pi)
    land.append(dict(name=g,at=[round(math.degrees(lon0[i]),2),round(math.degrees(lat0[i]),2)],entries=m,links=sum(deg[n] for n in N),inside=len(I),land=round(got*100,2),rings=rings,borders=bor,countries=ctry))
    for k,n in enumerate(N): ent.append([n,round(float(lo[k]),2),round(float(la[k]),2)])
    print(f"{g}: {m} entries, {round(got*100,2)}% of the globe, {len(big)} clusters, {int(iso.sum())} without links")
out=dict(fingerprint=fingerprint(P,L),land=land,at=sorted(ent))
with open(HERE/'layout.json','w',encoding='utf-8') as f: json.dump(out,f,ensure_ascii=False,separators=(',',':'),indent=None); f.write('\n')
