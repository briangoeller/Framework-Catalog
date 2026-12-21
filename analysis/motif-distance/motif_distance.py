"""Shared code: motif lists, recording-effort model, migration distance, shuffles. See protocol.md.

Run fetch_data.py first. Needs numpy and pandas."""
import sys, math, re
from pathlib import Path
import numpy as np, pandas as pd
B=Path(__file__).resolve().parent/'data'; rng=np.random.default_rng(20261222)
d=pd.read_stata(B/'Motifs_Berezkin_groups.dta'); g=pd.read_csv(B/'groups.csv'); t=pd.read_stata(B/'Motif_Master.dta')
assert (d.group_Berezkin==g.group_Berezkin).all()
M=d.iloc[:,9:]; ids=list(M.columns); X=(~M.astype(str).isin(['','0','0.0','nan','None'])).values.astype(float)
txt=(t.title_english.astype(str)+' '+t.desc_eng.astype(str)); 
SETS={'trickster':[m for m,x in zip(t.motif_id,txt) if re.search('trickster',x,re.I)],
'hero':'j23 j4 j50b j55 j56 j57 k38b k38b1 k38b2 k38f k38f1 k38f2 k38f3 k8a k8aa k8c k8d l33d k35c l110a k27n k40'.split(),
'devouring-mother':'f9a f9c j18a j6a k27zz k13c l103a l121 l41 l41b l42 l42i1 l42g l65d l76 l1b b84 l25'.split(),
'wonder-child':'j26 j26a j27b f2 f3 j3 j60 k93b1 k93b2 k73 k73a1 k33a1 l15a1'.split(),
'flood':'c10 c10a c4 c7 c9a c2 c12a c12b c13 c14 l28a g9a b7b k38d'.split(),
'earth-diver':'c6 c6a c6b c6c c6c1 c6d c6e c6g'.split(),
'cosmic-hunt':'b42 b42b b42c b42d b42e b42h b42h1 b42k b42l b42m b42m2 b42mn b42n b42r'.split(),
'origin-of-death':'a36 h10 h11 h2 h24c h3 h31 h36a h36h h4 h41 h42 h5 h56 h6a h6bb h6c h8 h9 h9a h9b'.split(),
'theft-of-fire':'b58 d4a d4aa d4b d4d d4e d4e1 d4h d4i d4j d4k d4o d4p d4q d7 d8 d9 g1'.split(),
'magic-flight':'l100 l103 l72 l72a l72b l72c l72d l72f l72g l101'.split(),
'magic-wife':'e9i j8 k24b k25a1 k25a2 k25a3 k25a5 k27x k24a k25'.split(),
'sky-axis':'b77 b77a b77b1 b77b2 b77c b86 c23 c24 g6 g8 g8d i91 b21 m27'.split()}
JUNG=['trickster','hero','devouring-mother','wonder-child']
eff=X.sum(1); keep=eff>=40; X=X[keep]; g=g[keep].reset_index(drop=True); eff=eff[keep]; n=len(g)
ok=X.sum(0)>=5; pos={m:i for i,m in enumerate(ids)}
missing={k:[m for m in v if m not in pos] for k,v in SETS.items()}
S={k:np.array([pos[m] for m in v if m in pos and ok[pos[m]]]) for k,v in SETS.items()}
def rasch(X,it=60,ridge=0.):
    a=np.zeros(len(X)); f=np.clip(X.mean(0),1e-4,1-1e-4); b=np.log(f/(1-f))
    for _ in range(it):
        p=1/(1+np.exp(-(a[:,None]+b))); w=p*(1-p); a+=np.clip(((X-p).sum(1)-a*ridge)/(w.sum(1)+ridge),-1,1)
        p=1/(1+np.exp(-(a[:,None]+b))); w=p*(1-p); b+=np.clip((X-p).sum(0)/w.sum(0),-1,1)
    return 1/(1+np.exp(-(a[:,None]+b)))
def resid(X,P): return np.clip((X-P)/np.sqrt(P*(1-P)),-5,5)
# distance
lat,lon=np.radians(g.latitude_forgeo.values),np.radians(g.longitude_forgeo.values)
def gcm(la1,lo1,la2,lo2): return 6371*np.arccos(np.clip(np.sin(la1)*np.sin(la2)+np.cos(la1)*np.cos(la2)*np.cos(lo1-lo2),-1,1))
R=lambda a,b:(math.radians(a),math.radians(b)); CAI,ANA,RUP,PAN,PNH=R(30,31),R(64,177),R(54,-130),R(9,-79.5),R(11,104)
chain={'Europe':[],'Asia':[],'Africa':[CAI],'North America':[RUP,ANA],'South America':[PAN,RUP,ANA],'Oceania':[PNH]}
c=g.continent_bere.values; geo=gcm(lat[:,None],lon[:,None],lat,lon); D=geo.copy()
eur=np.isin(c,['Europe','Asia'])
for i in range(n):
    for j in range(i):
        if c[i]==c[j] or (eur[i] and eur[j]): continue
        a,b=chain[c[i]],chain[c[j]]
        while a and b and a[-1]==b[-1] and len(a)>1 and len(b)>1 and a[-2]==b[-2]: a,b=a[:-1],b[:-1]
        if {c[i],c[j]}=={'North America','South America'}: way=[PAN]
        else: way=a+b[::-1]
        pts=[(lat[i],lon[i])]+way+[(lat[j],lon[j])]
        D[i,j]=D[j,i]=sum(gcm(*p,*q) for p,q in zip(pts,pts[1:]))
iu=np.triu_indices(n,1); rk=np.empty(len(iu[0])); rk[np.argsort(D[iu],kind='stable')]=np.arange(len(rk)); rk/=len(rk)
RD=np.zeros((n,n)); RD[iu]=rk; RD+=RD.T
fam=g.language1.astype(str).str.replace('?','',regex=False).to_numpy(dtype=object).astype(str); same=(fam[:,None]==fam)&~np.isin(fam,['isolate','nan'])
def simset(Z,X,s,minhold=2,refit=True):
    """Resemblance among peoples holding minhold or more motifs of set s."""
   
    h=np.where(X[:,s].sum(1)>=minhold)[0]; x=X[np.ix_(h,s)]; x=x[:,(x.sum(0)>0)&(x.sum(0)<len(x))]; z=resid(x,rasch(x,30,.1)) if refit else Z[np.ix_(h,s)]; z=z/np.maximum(np.linalg.norm(z,axis=1,keepdims=True),1e-9); return h,z@z.T
def corr(Sm,Y,mask=None):
    i=np.triu_indices(len(Sm),1); x,y=Sm[i],Y[i]
    if mask is not None: m=mask[i]; x,y=x[m],y[m]
    x=x-x.mean(); y=y-y.mean(); return float(x@y/math.sqrt((x@x)*(y@y)))
def prep(sims):
    out=[]
    for h,Sm in sims:
        i,j=np.triu_indices(len(h),1); x=Sm[i,j].astype(np.float32); x-=x.mean(); out.append((h[i],h[j],x/np.linalg.norm(x)))
    return out
def meanr(sims,Y): return np.mean([corr(Sm,Y[np.ix_(h,h)]) for h,Sm in sims])
def perm(sims,Y,k=1000):
    """Average correlation, one-sided p for a fall, and the spread of the shuffled values."""
    r=meanr(sims,Y); it=prep(sims); Y=Y.astype(np.float32); nul=[]
    for _ in range(k):
        p=rng.permutation(n); v=[]
        for a,b,x in it: y=Y[p[a],p[b]]; v.append(x@y/(np.std(y)*math.sqrt(len(y))))
        nul.append(np.mean(v))
    nul=np.array(nul); return r,(1+(nul<=r).sum())/(k+1),nul.std()
def relatives(sims,k=1000):
    """Mean resemblance of same-family pairs over 3,000 km apart, minus other pairs in the same 500 km band."""
    items=[]
    for h,Sm in sims:
        i,j=np.triu_indices(len(h),1); dd=D[h[i],h[j]]; q=dd>3000; i,j=i[q],j[q]; b=(dd[q]//500).astype(int); s=Sm[i,j]
        s=s-(np.bincount(b,s)/np.maximum(np.bincount(b),1))[b]; items.append((h[i],h[j],s/s.std()))
    f=lambda p:np.mean([(lambda m:s[m].mean()-s[~m].mean())(same[p[a],p[b]]) for a,b,s in items])
    o=f(np.arange(n)); nul=np.array([f(rng.permutation(n)) for _ in range(k)]); npairs=int(np.mean([same[a,b].sum() for a,b,_ in items])); return o,(1+(nul>=o).sum())/(k+1),npairs
P=rasch(X); Z=resid(X,P); sims={k:simset(Z,X,s) for k,s in S.items()}
