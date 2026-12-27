import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=48000;D=159.3;N=int(SR*D);rng=np.random.default_rng(7);T=np.arange(N)/SR
def hz(n):return 440*2**((n-69)/12)
def env(t0,t1,a=.3,r=.6):e=np.clip((T-t0)/a,0,1)*np.clip((t1+r-T)/r,0,1);return .5-.5*np.cos(np.pi*e)
def auto(pts):p=np.array(pts,float);return np.interp(T,p[:,0],p[:,1])
def lp(x,f,o=2):return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x,axis=0)
def ir(sec,dark,seed):r=np.random.default_rng(seed);n=int(SR*sec);t=np.arange(n)/SR;x=r.standard_normal((n,2))*np.exp(-t*6.2/sec)[:,None];x[:int(.012*SR)]*=np.linspace(0,1,int(.012*SR))[:,None];x=lp(hp(x,220),dark);return x/np.sqrt((x**2).sum(0))
HALL=ir(3.6,5200,1);ROOM=ir(.9,8000,2)
def rev(x,k=HALL):return np.stack([fftconvolve(x[:,c],k[:,c])[:N] for c in(0,1)],1)
def add(buf,x,at,g=1,pan=0):
    i=int(at*SR);j=min(N,i+len(x))
    if i<0 or i>=N:return
    if x.ndim==1:x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
    buf[i:j]+=g*x[:j-i]
def MV(t):return t if t<70.45 else t+32 if t<79.7 else t+40 if t<88.85 else t+64
def fit(p,new):return sorted([(MV(q[0]),)+tuple(q[1:]) for q in p]+new)
# ---- chords: Fmaj9, Dm9, Bbmaj9, C6/9 : four bars of two beats-a-second
CH=[([53,57,60,64,67],29),([50,57,60,64,65],26),([53,58,62,65,69],34),([52,55,60,62,69],36)]
seg=[(2.5+4*i,CH[i%4]) for i in range(-1,40)]
# pad: soft detuned saws under two moving filters
dry=np.zeros((N,2))
for t0,(notes,_) in seg:
    a,b=max(0,t0-.25),min(D,t0+4.25)
    i,j=int(a*SR),int(b*SR)
    if j<=i:continue
    t=T[i:j];e=np.clip((t-t0+.25)/.7,0,1)*np.clip((t0+4.25-t)/.7,0,1);e=np.sin(e*np.pi/2)
    for k,n in enumerate(notes):
        for d,pn in((-7,-.8),(0,0),(6,.8)):
            f=hz(n)*2**(d/1200);ph=(f*t+rng.random())%1;s=sum(np.sin(2*np.pi*f*h*t+rng.random()*6)/h for h in range(1,9)) if False else 2*ph-1
            s=s*e*(.85 if k else 1);dry[i:j,0]+=s*(1-pn)*.5;dry[i:j,1]+=s*(1+pn)*.5
lo,mid,brt=lp(dry,480,2),lp(dry,1300,2),lp(dry,3600,2)
E=auto(fit([(0,0),(.4,.0),(2.45,.18),(2.6,.62),(5,.5),(5.3,.34),(10.6,.4),(10.8,.3),(15.2,.4),(16.4,.85),(19.7,.7),(23,.85),(26.3,.85),(26.6,.38),(29.5,.4),(29.7,.85),(31,.7),(33.8,.75),(34,.36),(35.6,.55),(36,.8),(42.8,.85),(43,.95),(50.2,1),(50.6,.42),(53.6,.62),(54,1),(56.2,.95),(56.5,.4),(57.6,.75),(58.6,.6),(58.9,.45),(61.9,.6),(62.2,1),(66.4,1),(66.8,.4),(70.3,.5),(70.6,.55),(76.6,.8),(79.4,.85),(79.8,.32),(82.5,.6),(83.7,.75),(84,.9),(87.7,.9),(88,.45),(89,.4),(91.1,.75),(91.4,1),(92.5,.85),(95.3,.0)],[(70.44,.5),(73.2,.6),(73.6,.75),(74,.8),(80.4,.85),(81.5,.95),(88.4,.85),(89,.7),(89.2,1),(98.6,.95),(99,1),(101.9,1),(102.3,.55),(111.5,.7),(112.4,.75),(116.3,.85),(116.5,1),(119.3,.9),(119.68,.32),(128.8,.42),(129,.26),(131.2,.24),(138.2,.28),(138.7,.45),(140.8,.6),(141.2,.85),(146.6,.9),(147,.8),(147.4,.9),(152.4,.9),(152.84,.45)]))
lfo=.5+.5*np.sin(2*np.pi*T/7.3)
pad=lo*(1.0)+mid*(.45*E)[:,None]+brt*(.30*np.clip(E-.35,0,1)*(.6+.4*lfo))[:,None]
pad=hp(pad,130);pad=pad/np.abs(pad).max()*.5;pad=(pad*.55+rev(pad)*.75)*(E**.8)[:,None]
# ---- drums and bass sections (120 a minute, everything sits on the half second)
SEC=[(MV(a),MV(a)+b-a,v) for a,b,v in [(16.5,26.25,.8),(31,33.75,.9),(36,42.5,.85),(43,50.0,1),(54,56.0,1),(62.5,66.5,1),(72.5,79.25,.8),(84,87.75,.95)]]+[(74.5,88.25,.85),(89.5,98.5,1),(99,101.75,1),(112.5,116.0,.75),(116.5,119.25,.95),(141.5,146.5,.85),(147.5,152.25,.9)]
def kick(v=1):
    n=int(.42*SR);t=np.arange(n)/SR;f=46+92*np.exp(-t*34);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*8.5);x+=.10*bp(rng.standard_normal(n),900,3500)*np.exp(-t*160);return np.tanh(1.5*x)*.8*v
def heart(v=1):n=int(.7*SR);t=np.arange(n)/SR;f=43+34*np.exp(-t*22);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*6)*np.clip(t/.006,0,1)*v
def tick(v,f=7600):n=int(.05*SR);t=np.arange(n)/SR;return hp(rng.standard_normal(n),f)*np.exp(-t*95)*v
def shaker(v):n=int(.09*SR);t=np.arange(n)/SR;return bp(rng.standard_normal(n),5200,11500)*np.sin(np.pi*np.clip(t/.09,0,1))**2*v
def snap(v):n=int(.3*SR);t=np.arange(n)/SR;x=bp(rng.standard_normal(n),1300,5200);e=np.exp(-t*32)+.6*np.exp(-np.abs(t-.011)*500);return x*e*v
drum=np.zeros((N,2));low=np.zeros((N,2));room=np.zeros((N,2));KT=[]
for a,b,v in SEC:
    k=0;t=a
    while t<b-.01:
        drum_v=v*(1 if k%4==0 else .82);add(low,kick(drum_v),t,.72);KT.append(t)
        if k%2==1:add(room,snap(.34*v),t,1);
        for q in(.0,.125,.25,.375):add(drum,shaker((.16 if q==.25 else .07)*v),t+q+(.008 if q in(.125,.375) else 0),1,.35*np.sin(t*2+q*9))
        add(drum,tick(.13*v),t+.25,1,-.25);k+=1;t+=.5
# quiet stretches keep a heartbeat
for t in list(np.arange(5.5,10.5,1))+list(np.arange(11,16,1))+[MV(x) for x in [23.0,27,28.5,34.5,35.0,51,52,53,57,57.5,59,60,61,67.5,68.5,69.5,71,72,80,81,82,82.5,89.5,90,90.5]]+[71,72,73,129,130,131,133,135,137,139,140]:add(low,heart(.6),t,.75);add(low,heart(.36),t+.24,.75);KT.append(t)
duck=np.ones(N)
for t in KT:
    i=int(t*SR);n=int(.36*SR);j=min(N,i+n);duck[i:j]=np.minimum(duck[i:j],1-.52*np.exp(-np.arange(j-i)/SR*11))
bass=np.zeros(N)
for t0,(_,r) in seg:
    for a,b,v in SEC:
        for q,l in((0,.42),(.75,.2),(1.0,.4),(1.75,.2),(2.0,.42),(2.75,.2),(3.0,.4),(3.5,.36)):
            t=t0+q
            if a-.01<=t<b-.05:
                n=int((l+.12)*SR);i=int(t*SR);j=min(N,i+n);u=np.arange(j-i)/SR;e=np.clip(u/.012,0,1)*np.clip((l+.12-u)/.12,0,1);f=hz(r+12);bass[i:j]+=v*e*np.tanh(1.7*(np.sin(2*np.pi*f*u)+.35*np.sin(4*np.pi*f*u)*np.exp(-u*7)))*.42
low+=np.stack([lp(bass,900)*duck]*2,1)*.72
# ---- glassy plucks: a rising line with an echo
pl=np.zeros((N,2))
def pluck(n,v,br=1):
    L=int(1.1*SR);t=np.arange(L)/SR;f=hz(n);m=np.sin(2*np.pi*f*3.01*t)*np.exp(-t*16)*1.3*br;x=np.sin(2*np.pi*f*t+m)*np.exp(-t*5.2)+.22*np.sin(2*np.pi*f*2*t)*np.exp(-t*9);return x*np.clip(t/.003,0,1)*v
PV=auto(fit([(0,0),(5.4,0),(5.5,.35),(10.5,.55),(10.8,.5),(16.4,.8),(16.5,.7),(26,.75),(26.5,.25),(29.4,.3),(31,.8),(34,.35),(36,.8),(43,1),(50.2,1),(50.6,.3),(54,.95),(56.4,.3),(58.8,.5),(62.2,1),(66.6,.9),(66.9,.35),(70.5,.55),(79.3,.8),(79.8,.25),(84,.95),(87.8,.8),(88.9,.4),(91.2,.9),(91.5,.5),(93.5,0),(95.3,0)],[(70.44,.5),(73.4,.6),(74,.8),(88.6,.8),(89.2,1),(102,1),(102.4,.5),(111.6,.7),(116.5,1),(119.4,.8),(119.68,.25),(128.8,.4),(129,.12),(138.2,.12),(139,.35),(141.2,.85),(152.4,.9),(152.84,.4)]))
PT=[0,2,4,1,3,4,2,3];step=.125;k=0;t=5.5
while t<158:
    ch=[c for c in seg if c[0]<=t+1e-6][-1][1][0];v=float(np.interp(t,T[::480],PV[::480]))
    sparse=v<.45
    if v>.02 and (not sparse or k%4 in(0,3)):
        if rng.random()<.86:n=ch[PT[k%8]]+12*(1+(k%16>=8 and k%3==0));add(pl,pluck(n,(.17 if k%4 else .24)*v*(.75+.4*rng.random()),.5+v*.6),t,1,.6*np.sin(k*1.7))
    k+=1;t+=step
def echo(x,d,fb,n=5):
    y=x.copy();g=1
    for i in range(1,n):g*=fb;s=int(d*i*SR);z=np.zeros_like(x);z[s:]=x[:-s][:, ::-1] if i%2 else x[:-s];y+=lp(z,5200-700*i)*g
    return y
pl=echo(pl,.375,.42);pl=pl*.8+rev(pl)*.55
# a slow top line in the big moments
ld=np.zeros((N,2))
for t,n,l in [(MV(a),b,c) for a,b,c in [(29.65,81,1.2),(43,84,1.5),(45,81,1.5),(47,79,1.5),(49,76,1.2),(54,84,.9),(55,81,.9),(62.5,79,.9),(63.5,81,.45),(64,84,.45),(64.5,86,.45),(65,88,.5),(65.6,91,.9),(84,81,1.4),(86,84,1.4),(91.4,84,3.2),(91.4,88,3.2)]]+[(74.5,81,1.2),(81.5,84,1.4),(86,81,1.2),(89.2,88,1.6),(92.5,84,1.4),(96,86,1.4),(99,88,2.6),(116.5,88,2.2),(141.5,81,1.4),(147.5,84,1.4),(149.5,81,1.4)]:
    L=int((l+1.2)*SR);u=np.arange(L)/SR;e=np.clip(u/.05,0,1)*np.exp(-u*1.5);f=hz(n);x=(np.sin(2*np.pi*f*u+.12*np.sin(2*np.pi*5*u))+.3*np.sin(4*np.pi*f*u))*e;add(ld,x,t,.055,.2)
ld=ld*.6+rev(echo(ld,.5,.4,4))*1.1
# air
air=np.stack([bp(rng.standard_normal(N),1800,9000) for _ in(0,1)],1);air=rev(air*.02)*(.35+.65*E)[:,None]*1.2
drum=drum+room*.55+rev(room,ROOM)*.5
mus=(pad*1.05*duck[:,None]+pl*.95*(.55+.45*duck)[:,None]+ld+air*.8*duck[:,None])
mus=hp(mus,110)+low*.95+drum*.75
mus*=np.clip(T/.5,0,1)[:,None]*np.clip((D-T)/1.6,0,1)[:,None]
# tidy bus: gentle glue
e=np.sqrt(lp((mus**2).mean(1),6)+1e-9);g=np.minimum(1,(.22/np.maximum(e,1e-6))**.35);mus*=g[:,None]
mus/=np.abs(mus).max()/.9
wavfile.write('music.wav',SR,(mus*32767).astype(np.int16))
for s in range(0,159,5):print(s,round(20*np.log10(np.sqrt((mus[s*SR:(s+5)*SR]**2).mean())+1e-9),1),end=' | ')
