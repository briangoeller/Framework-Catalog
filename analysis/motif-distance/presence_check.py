"""Are Jung's archetypes more widespread than matched random motif sets? Usage: python3 presence_check.py"""
from motif_distance import *
w=eff>=100; cnt=X.sum(0); jung=set(np.concatenate([S[q] for q in JUNG])); pool=np.array([m for m in np.where(ok)[0] if m not in jung])
print('Share of well-recorded peoples (100+ motifs) with any motif of the set, against 300 matched random sets')
for k in JUNG:
    s=S[k]; v=[]
    for _ in range(300):
        out=[]
        for m in s:
            q=pool[np.argsort(np.abs(cnt[pool]-cnt[m])+rng.random(len(pool))*.5)[:30]]; out.append(rng.choice([x for x in q if x not in out]))
        v.append((X[w][:,out].sum(1)>0).mean())
    o=(X[w][:,s].sum(1)>0).mean(); print(k,f'{o:.0%}; random {np.mean(v):.0%} (5-95%: {np.quantile(v,.05):.0%}-{np.quantile(v,.95):.0%}); wider than {np.mean(o>np.array(v)):.0%}')
ti=dict(zip(t.motif_id,t.title_english))
for i in np.where((fam=='Khoisan')|((c=='Oceania')&np.char.startswith(fam,'Austral')&~np.char.startswith(fam,'Austron')))[0]: print(g.group_Berezkin[i],int(eff[i]),[ (ids[m],ti.get(ids[m])) for m in S['trickster'] if X[i,m]])
