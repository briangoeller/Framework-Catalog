"""The two calibration checks in protocol.md. Usage: python3 calibrate.py"""
from motif_distance import *
print('peoples',n,'missing codes',{k:v for k,v in missing.items() if v}); print({k:(len(s),len(sims[k][0])) for k,s in S.items()},'(motifs, peoples)')
o,p,q=relatives(list(sims.values())); print(f'CHECK 1 relatives >3000km, archetype sets: +{o:.3f} sd, p={p:.4f}, about {q} related pairs per set')
allm=[(np.arange(n),simset(Z,X,np.where(ok)[0],0,False)[1])]; o,p,q=relatives(allm,300); print(f'  whole catalogue: +{o:.3f} sd p={p:.4f} pairs {q}')
rs=[];sig=0
for _ in range(100):
    Y=(rng.random(P.shape)<P).astype(float); Zs=resid(Y,P); sm=[simset(Zs,Y,s) for s in S.values()]; r,pv,_=perm(sm,RD,99); rs.append(r); sig+=pv<=.05
print(f'CHECK 2 synthetic no-geography: mean r {np.mean(rs):+.4f}, sd {np.std(rs):.4f}, significant {sig}/100')
