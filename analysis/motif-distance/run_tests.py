"""Main result and stress tests. Usage: python3 run_tests.py main | stress | presence | random SET"""
from motif_distance import *
part=sys.argv[1]; al=list(sims.values()); J=[sims[k] for k in JUNG]; O=[sims[k] for k in sims if k not in JUNG]
def show(name,sm,Y=RD,k=1000): r,p,sd=perm(sm,Y,k); print(f'{name}: r={r:+.3f} p={p:.4f} shuffled sd={sd:.3f}',flush=True)
def sub(f,Xs=None,sets=None): # rebuild on a subset of peoples
    out=[]
    for k,s in (sets or S).items():
        idx=np.where(f)[0]; h,Sm=simset(Z[idx],X[idx],s)
        if len(h)>=25: out.append((idx[h],Sm))
    return out
if part=='main':
    show('PRIMARY all archetypes',al)
    for k in sims: show('  '+k,[sims[k]],k=300)
    show('Jung four',J); show('other eight',O); show('great-circle distance',al,geo)
    o,p,q=relatives(al); print(f'same family, distance matched: +{o:.3f} sd p={p:.4f}')
    b=[0,1000,2500,5000,10000,15000,20000,99999]
    for nm,sm in(('all',al),('jung',J),('other',O)):
        print('bands',nm,[(b[z],round(float(np.mean([Sm[i][(D[h[i[0]],h[i[1]]]>=b[z])&(D[h[i[0]],h[i[1]]]<b[z+1])].mean() for h,Sm in sm for i in [np.triu_indices(len(h),1)] if ((D[h[i[0]],h[i[1]]]>=b[z])&(D[h[i[0]],h[i[1]]]<b[z+1])).sum()>20])),3)) for z in range(7)])
if part=='stress':
    lad=np.abs(lat[:,None]-lat); print('r with latitude gap',round(meanr(al,lad),3))
    def pc(h,Sm):
        i=np.triu_indices(len(h),1); s,dd,l=Sm[i],RD[h[i[0]],h[i[1]]],lad[h[i[0]],h[i[1]]]; A=np.c_[np.ones(len(l)),l]
        f=lambda v:v-A@np.linalg.lstsq(A,v,rcond=None)[0]; return np.corrcoef(f(s),f(dd))[0,1]
    print('distance, latitude gap held fixed',round(np.mean([pc(*x) for x in al]),3))
    print('unrelated families only',round(np.mean([corr(Sm,RD[np.ix_(h,h)],~same[np.ix_(h,h)]) for h,Sm in al]),3))
    for lo in(1000,3000,5000,10000): print(f'pairs over {lo} km only',round(np.mean([corr(Sm,RD[np.ix_(h,h)],D[np.ix_(h,h)]>lo) for h,Sm in al]),3))
    for z in('Africa','North America','South America','Asia'): show('within '+z,sub(c==z),k=300)
    show('no Europe',sub(c!='Europe'),k=300); show('100+ motifs recorded',sub(eff>=100),k=300)
    show('trickster without animal-identity motifs',[simset(Z,X,np.array([m for m in S['trickster'] if not ids[m].startswith('m29')]))],k=300)
    print('leave one out',[(k,round(meanr([v for q,v in sims.items() if q!=k],RD),3)) for k in sims])
if part=='presence':
    w=eff>=100; print('well-recorded peoples',w.sum()); reg=np.where((c=='Oceania')&np.char.startswith(fam,'Austral'),'Australia',c); reg=np.where(fam=='Khoisan','Khoisan',reg)
    for k,s in S.items():
        has=X[:,s].sum(1)>0; print(k,f'{has[w].mean():.0%}',{r:f'{has[w&(reg==r)].sum()}/{(w&(reg==r)).sum()}' for r in sorted(set(reg))},'| all 40+:',{r:f'{has[reg==r].sum()}/{(reg==r).sum()}' for r in('Australia','Khoisan','Oceania')})
    sz={k:len(s) for k,s in S.items()}; print(sz)
if part=='random':
    k=sys.argv[2]; s=S[k]; jung=set(np.concatenate([S[q] for q in JUNG])); cnt=X.sum(0); pool=np.array([m for m in np.where(ok)[0] if m not in jung])
    def draw():
        out=[]
        for m in s:
            q=pool[np.argsort(np.abs(cnt[pool]-cnt[m])+rng.random(len(pool))*.5)[:30]]; q=[x for x in q if x not in out]; out.append(rng.choice(q))
        return np.array(out)
    o=meanr([sims[k]],RD); v=np.array([meanr([simset(Z,X,draw())],RD) for _ in range(300)]); np.save(f'/tmp/rand_{k}.npy',v)
    print(f'{k}: r={o:+.3f}; matched random sets mean {v.mean():+.3f} sd {v.std():.3f}; flatter than {np.mean(o>v):.0%} of them')
