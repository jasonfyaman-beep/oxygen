import numpy as np,glob,json
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly,resample
from scipy.ndimage import minimum_filter1d
SR=48000;D=159.3;N=int(SR*D);rng=np.random.default_rng(3)
bp=lambda x,a,b,o=2:sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x,axis=0)
hp=lambda x,f,o=2:sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,axis=0);lp=lambda x,f,o=2:sosfilt(butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def rd(p):
    sr,x=wavfile.read(p);x=x.astype(float)/(np.iinfo(x.dtype).max if x.dtype.kind=='i' else 1);x=x if x.ndim==2 else np.stack([x,x],1);return resample_poly(x,SR,sr,axis=0) if sr!=SR else x
K=lambda n:rd(glob.glob(f'sfx/*/addons/*/{n}.wav')[0])
def sweep(x,f):# moving bandpass, done as crossfaded bands
    out=np.zeros_like(x);bands=np.geomspace(180,11000,13);lf=np.log(f)
    for c in bands:out+=bp(x,c/1.32,min(c*1.32,22000),1)*np.exp(-((lf-np.log(c))/.42)**2)[:,None]
    return out
def whoosh(L=.7,peak=.5,a=350,b=5200,seed=0,tail=.4):# passes by, left to right
    n=int((L+tail)*SR);t=np.arange(n)/SR;r=np.random.default_rng(seed);x=r.standard_normal((n,2));u=np.clip(t/L,0,1);e=np.where(u<peak,(u/peak)**2.4,np.exp(-(t-peak*L)*6.5));f=a*(b/a)**np.where(u<peak,u/peak,1-.75*(u-peak)/(1-peak));y=sweep(x,f)*e[:,None];p=np.clip(u,0,1);y[:,0]*=1.15-.5*p;y[:,1]*=.65+.5*p;return y
def boom(L=1.6,f0=38,f1=120):n=int(L*SR);t=np.arange(n)/SR;f=f0+f1*np.exp(-t*20);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*2.9);x=np.tanh(1.9*x);c=bp(rng.standard_normal(n),200,2600)*np.exp(-t*26)*.45;return np.stack([x+c,x+.9*np.roll(c,90)],1)*np.clip(t/.003,0,1)[:,None]
def riser(L):n=int(L*SR);t=np.arange(n)/SR;u=t/L;x=sweep(rng.standard_normal((n,2)),300*(26**u));s=np.sin(2*np.pi*np.cumsum(174.6*2**(u**1.5))/SR)*.12;e=u**2.6;e*=np.clip((L-t)/.03,0,1);return (x+s[:,None])*e[:,None]
def pop(f=520,L=.16):n=int(L*SR);t=np.arange(n)/SR;ff=f*(1+.9*np.exp(-t*60));x=np.sin(2*np.pi*np.cumsum(ff)/SR)*np.exp(-t*34)*np.clip(t/.002,0,1);return np.stack([x,x],1)
def chime(notes,gap=.07,L=1.5):
    n=int((L+gap*len(notes))*SR);o=np.zeros((n,2))
    for i,m in enumerate(notes):f=440*2**((m-69)/12);k=int(L*SR);t=np.arange(k)/SR;x=(np.sin(2*np.pi*f*t)*np.exp(-t*4.4)+.35*np.sin(2*np.pi*f*2.756*t)*np.exp(-t*12)+.12*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*24))*np.clip(t/.002,0,1);s=int(i*gap*SR);p=(-1)**i*.35;o[s:s+k,0]+=x*(1-p);o[s:s+k,1]+=x*(1+p)
    return o
def mouse():n=int(.09*SR);t=np.arange(n)/SR;x=bp(rng.standard_normal(n),1500,6500);y=x*np.exp(-t*420)+.55*np.roll(x,int(.055*SR))*np.where(t>.055,np.exp(-(t-.055)*480),0);y+=.35*np.sin(2*np.pi*240*t)*np.exp(-t*130);return np.stack([y,y],1)
r=np.random.default_rng(9);n=int(1.6*SR);IR=r.standard_normal((n,2))*np.exp(-np.arange(n)/SR*4.6)[:,None];IR=lp(hp(IR,300),6500);IR/=np.sqrt((IR**2).sum(0))
OFF=0
fx=np.zeros((N,2));wet=np.zeros((N,2));LOG=[]
def put(x,at,db,pitch=0,w=.12,align='peak',pan=0):
    at=at+OFF;x=x.copy()
    if pitch:x=resample(x,max(8,int(len(x)/2**(pitch/12))),axis=0)
    e=np.sqrt(np.convolve((x**2).mean(1),np.ones(480)/480,'same'));pk=e.argmax() if align=='peak' else 0;x*=10**(db/20)/max(e.max(),1e-9)
    if pan:x[:,0]*=1-pan;x[:,1]*=1+pan
    i=int(at*SR)-pk;a,b=max(0,i),min(N,i+len(x))
    if b>a:fx[a:b]+=x[a-i:b-i];wet[a:b]+=x[a-i:b-i]*w
    LOG.append((at,db))
keys=[K(f'click{i}') for i in range(1,6)]
def typ(t0,t1,n,db=-25):
    for i in range(n):put(keys[rng.integers(5)],t0+(t1-t0)*i/n+rng.uniform(-.006,.006),db+rng.uniform(-3,1),rng.uniform(1,5),.05,pan=rng.uniform(-.25,.25))
tick=[K('tick_001'),K('tick_002'),K('tick_004')];sel=K('select_001')
W=lambda at,db=-15,L=.7,seed=0,**k:put(whoosh(L,seed=seed,**k),at,db,0,.25)
B=lambda at,db=-10,**k:put(boom(**k),at,db,0,.12,'start')
P=lambda at,db=-20,f=520:put(pop(f),at,db,0,.2)
M=lambda at,db=-16:put(mouse(),at,db,0,.06)
word=lambda ts,db=-23,f=700:[P(t+.03,db,f*2**([0,2,4,7,9,12][i%6]/12)) for i,t in enumerate(ts)]
# 1-2 opening
for i in range(11):put(tick[i%3],.66+i*.034,-26,rng.uniform(4,9),.3)
for i in range(11):put(tick[i%3],1.95+i*.027,-28,rng.uniform(-2,3),.3)
W(2.42,-13,.8,1);B(2.55,-9);put(chime([77,81,84,88],.05,2.2),2.62,-19,0,.6,'start');W(4.95,-15,.75,2)
# 3 composer
P(5.72,-18,390);[P(6.16+i*.1,-24,620+90*i) for i in range(4)];typ(6.7,9.24,58,-24);W(7.34,-19,.55,3);W(9.46,-20,.5,4);M(10.06,-13);W(10.45,-17,.7,5,a=700,b=8500);W(10.72,-15,.55,6)
# 4 steps
P(10.9,-20,440)
for i,(a,d) in enumerate([(11.42,12.12),(12.18,12.62),(12.7,13.1),(13.18,13.5),(13.56,13.86),(13.92,None)]):
    put(tick[i%3],a+.05,-24,3,.2)
    if d:P(d+.05,-19,[523,587,659,698,784][i])
W(14.2,-22,.5,7);put(chime([84,89],.075,1.2),14.93,-14,0,.4,'start');put(riser(1.15),16.3,-17,0,.2)
# 5 cards
B(16.55,-10);W(16.5,-14,.65,8);W(18.95,-9,1.7,9,a=250,b=7500,peak=.62)
for i in range(13):put(tick[i%3],17.5+1.1*(i/13)**.6,-23,-2+i*.7,.1)
# 6 table
B(19.86,-9);W(19.72,-14,.6,10);[put(tick[i%3],20.66+i*.105,-20,i*.5,.15) for i in range(14)];W(22.86,-17,.5,11)
# 7 counter
word([23,23.22,23.42,23.6,23.74]);[put(tick[1],23.68+1.35*(i/26)**1.7,-26,2+i*.28,.1) for i in range(26)];W(24.12,-14,.5,12);B(24.18,-14);P(25.2,-16,880);W(26.36,-19,.5,13)
# 8 the turn
word([26.58,26.7,26.84,26.98,27.1,27.24],-22,440);W(28.1,-22,.5,14);word([28.2,28.32,28.46,28.58,28.7],-22,523);put(riser(.9),29.6,-18,0,.2);B(29.65,-6,L=2.2);W(29.62,-13,.5,15);put(chime([77,84,89],.04,2),29.68,-17,0,.6,'start')
# 9 photos
W(31,-15,.55,16)
for i,t in enumerate([31.36,31.7,32.04,32.38,32.72,33.1,33.44]):M(t,-16);P(t+.23,-16,[523,587,659,698,784,880,988][i])
W(33.9,-16,.5,17)
# 10-11 AI
word([34.22,34.34,34.46,34.58],-21,587);W(34.74,-14,.5,18);B(34.8,-13);W(35.84,-15,.55,19);put(K('drop_002'),36.18,-17,0,.2)
for i in range(9):put(tick[i%3],36.46+i*.09,-25,i*.6,.1)
for i,t in enumerate([37.42,37.72,37.95,38.0,38.18,38.32,38.42,38.55,38.72]):P(t+.08,-18,[523,587,659,698,784,880,988,1047,1175][i])
M(39.95,-13);W(40.12,-17,.5,20);B(40.05,-15);put(K('confirmation_001'),40.55,-19,0,.3);M(41.8,-14);P(41.9,-17,494);[P(41.96+i*.07,-22,659+90*i) for i in range(3)];W(42.86,-14,.6,21)
# 12 columns
for i,a in enumerate([43.12,44.2,45.0,45.76,46.72,47.7,48.72]):W(a+.12,-18,.42,22+i);put(K('drop_003'),a+.2,-15,i*.7,.2);[P(a+.42+j*.075,-23,(587,659,784,880)[j]) for j in range(4)]
W(50.38,-16,.55,30)
# 13 orbit
word([50.66,50.8,50.96,51.08,51.22,51.36],-23,440);[W(51.1+i*.42,-25,.8,31+i) for i in range(5)];W(53.9,-10,.8,37,a=300,b=7800);B(54.02,-9);P(54.34,-17,880);W(56.3,-16,.5,38)
# 14 friend
word([56.5,56.74,56.98,57.2,57.42],-20,523);W(57.7,-14,.5,39);B(57.78,-12);W(58.6,-20,.4,40);P(58.92,-19,392);M(59.36,-19);P(59.38,-18,659);M(59.74,-19);P(59.76,-18,784);W(60.1,-18,.5,41);M(60.6,-12);W(61.05,-19,.5,42);put(chime([81,84,89],.07,1.3),61.36,-14,0,.4,'start')
# 15 flips
B(62.2,-8);W(62.2,-13,.8,43);word([62.36,62.5,62.62,62.74,62.86,62.98],-23,523);[ (put(K('switch_002'),t+.05,-17,0,.2),P(t+.06,-19,f)) for t,f in((63.2,587),(63.52,659),(64.02,698),(64.52,784),(65.04,880),(65.62,1047))];W(66.7,-15,.6,44)
# 16 text it
P(66.76,-21,392);word([66.98,67.14,67.28,67.42],-20,587);W(67.72,-14,.5,45);B(67.8,-13);W(68.36,-17,.5,46);P(68.72,-18,784);P(68.9,-18,988);W(70.36,-17,.5,47)
OFF=32
# 17 chat
P(70.62,-20,392);typ(70.98,72.05,20,-23);M(72.3,-13);put(K('maximize_006'),72.45,-19,0,.2);W(72.66,-17,.6,48);P(73.0,-15,494);W(73.55,-21,.5,49)
for a,d,f in((74.02,74.62,587),(74.72,75.22,659),(75.32,76.42,784)):put(tick[0],a+.04,-23,3,.2);P(d+.05,-18,f)
put(K('click_003'),76.44,-14,0,.1);W(76.6,-16,.55,50);[P(t+.04,-18,f) for t,f in((77.34,659),(77.66,784),(77.92,880),(78.16,988))];put(chime([77,81,84,89],.06,1.6),78.58,-13,0,.5,'start');W(79.62,-9,.7,51,a=400,b=8500)
OFF=40
# 18 truth
word([79.92,80.04,80.14,80.28,80.42],-22,440);W(81.45,-22,.45,52);word([81.68,81.84,82,82.14,82.26,82.36],-20,523);W(82.7,-14,.5,53);B(82.78,-12);W(83.72,-15,.55,54)
# 19 page
B(83.98,-11);M(84.86,-13);W(85.16,-13,.6,55);M(85.8,-13);[put(tick[i%3],85.92+i*.07,-24,i,.1) for i in range(6)];B(86.4,-13);P(86.42,-15,392);[P(t,-20,f) for t,f in((86.55,523),(86.7,587),(86.9,698))];W(87.5,-18,.7,56,a=700,b=8000);W(87.9,-16,.5,57);put(chime([81,88],.07,1.2),88.04,-15,0,.4,'start')
OFF=64
# 21-22 home
word([89.04,89.3,89.56,89.84],-19,523);W(90.2,-13,.5,58);B(90.26,-12);put(riser(1.5),91.36,-13,0,.25);B(91.42,-4,L=2.8);W(91.44,-11,.9,59);put(chime([65,72,77,81,84,89],.055,3),91.5,-13,0,.8,'start')
OFF=0
# 23 it lives in telegram
word([70.62,70.78,70.94,71.08],-20,523);P(71.34,-18,988);W(71.62,-13,.5,70);B(71.7,-12);W(73.4,-14,.7,71,a=300,b=5200)
# 24 the texts
buz=lambda at,db=-17:[put(np.stack([np.sin(2*np.pi*168*np.arange(int(.16*SR))/SR)*np.hanning(int(.16*SR))]*2,1),at+d,db,0,.02,'start') for d in(0,.21)]
buz(74.3);put(chime([81,88],.09,1.2),74.36,-13,0,.4,'start');word([74.38,74.46,74.53,74.6],-26,587);W(76.2,-23,.6,72)
buz(77.62);P(77.66,-15,523);word([77.78,77.86,77.94,78.0,78.08],-26,494)
typ(80.0,80.55,12,-26);put(K('maximize_006'),80.64,-17,0,.2);P(80.68,-17,440);buz(81.5);W(81.52,-15,.5,73);put(chime([77,81,88],.07,1.5),81.56,-12,0,.5,'start');B(81.6,-12);[P(82.0+i*.05,-24,660+45*i) for i in range(10)];W(83.0,-23,.6,74)
M(84.92,-16);put(K('maximize_006'),85.04,-15,0,.2);P(85.08,-18,587);buz(86.0);put(chime([77,81,84,89],.06,1.6),86.08,-12,0,.5,'start');W(88.5,-20,.5,75)
# the app opens
M(89.0,-10);W(89.24,-9,.8,76,a=280,b=7600);B(89.34,-7);put(chime([72,77,84,89],.05,2),89.4,-15,0,.6,'start');W(90.5,-20,.7,77)
M(92.2,-12);W(92.3,-16,.45,78);[put(tick[i%3],92.4+i*.07,-19,i*.6,.12) for i in range(7)];[put(tick[i%3],93.4+1.5*(i/12)**.8,-24,i*.3,.1) for i in range(12)]
M(95.7,-12);W(95.85,-13,.8,79);[P(95.86+i*.055,-21,523*2**([0,2,4,7,9,12,14,16,19][i]/12)) for i in range(9)]
W(98.9,-10,.7,80,a=300,b=7800);B(99.05,-7);P(99.1,-16,392);P(99.24,-16,523);put(chime([77,84,88,93],.05,2),99.36,-15,0,.6,'start');W(102.3,-14,.6,81,a=700,b=8200)
# 25 the atom
W(111.75,-13,.7,82)
for i,t in enumerate([113.0,113.25,113.5,113.75,114.0,114.25]):f=[523,587,659,784,880,1047][i];P(t+.03,-13,f);put(K('drop_002'),t+.02,-21,i*1.5,.2)
W(115.6,-17,.5,83);P(115.78,-12,1175);W(116.1,-17,.5,84);P(116.28,-12,1319);B(116.5,-6);W(116.5,-12,.6,85);put(chime([72,77,81,84,89,93],.045,2.6),116.52,-11,0,.8,'start');W(119.6,-17,.5,86)
# 26 serious: almost nothing
P(129.1,-28,262);P(129.9,-26,196);[(put(K('switch_002'),132.8+i*.4,-20,-3,.2),P(132.82+i*.4,-25,[330,294,262][i])) for i in range(3)];put(chime([69,76],.12,2.2),134.72,-22,0,.7,'start');put(chime([72,76],.12,2.2),135.22,-23,0,.7,'start')
# 27 how it works
word([138.72,138.9,139.42,139.6],-20,523);W(139.98,-13,.5,87);B(140.04,-12);W(141.05,-14,.7,88)
for i in range(3):
    a=141.2+i*1.15;W(a+.08,-16,.45,89+i);put(K('drop_003'),a+.14,-14,i*2,.2);[P(a+.28+k*.16,-21,[587,698,880][k]) for k in range([2,3,1][i])]
    if i<2:P(142.24+i*1.15,-14,[784,988][i])
put(K('confirmation_001'),143.85,-17,0,.3);[P(144.74+i*.2,-17,[659,784,988][i]) for i in range(3)];W(146.9,-14,.6,93)
for i in range(3):W(147.46+i*.5,-17,.45,94+i);put(K('drop_003'),147.54+i*.5,-14,i*2,.2);[put(tick[1],147.5+i*.5+.8*(k/12)**1.6,-25,2+k*.4,.1) for k in range(12 if i<2 else 1)]
P(149.44,-20,392);W(152.75,-15,.6,97)
wet=np.stack([fftconvolve(wet[:,c],IR[:,c])[:N] for c in(0,1)],1);fx+=hp(wet,250)
sr,mus=wavfile.read('music.wav');mus=mus.astype(float)/32768
# let the hits breathe: music dips a touch under loud effects
e=np.sqrt(np.convolve((hp(fx,300)**2).mean(1),np.ones(2400)/2400,'same'));mus*=(1-.30*np.clip(e/.10,0,1))[:,None]
mix=mus*.62+fx*1.0
def limit(x,thr=10**(-1.3/20)):
    g=np.minimum(1,thr/np.maximum(np.abs(x).max(1),1e-9));g=minimum_filter1d(g,int(.005*SR));o=np.empty_like(g);c=1.;rel=np.exp(-1/(.09*SR))
    for i in range(len(g)):c=g[i] if g[i]<c else g[i]+(c-g[i])*rel;o[i]=c
    k=np.hanning(97);k/=k.sum();return x*np.convolve(o,k,'same')[:,None]
import subprocess
def lufs(x):
    wavfile.write('/tmp/_m.wav',SR,(np.clip(x,-1,1)*32767).astype(np.int16));t=subprocess.run(['ffmpeg','-hide_banner','-i','/tmp/_m.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr;return float([l for l in t.splitlines() if l.strip().startswith('I:')][-1].split()[1])
for _ in range(3):mix*=10**((-14.5-lufs(limit(mix)))/20)
mix=limit(mix);n=int(.5*SR);mix[-n:]*=np.linspace(1,0,n)[:,None];wavfile.write('mix.wav',SR,(np.clip(mix,-1,1)*32767).astype(np.int16));print('LUFS',lufs(mix),'cues',len(LOG),'peak',np.abs(mix).max())
# are the effects actually audible over the music?
bad=0
for at,db in LOG:
    i=int(at*SR);a,b=max(0,i-1200),i+2400;f=np.sqrt((hp(fx[max(0,a-2000):b],300)[-(b-a):]**2).mean());m=np.sqrt((hp(mus[max(0,a-2000):b]*.62,300)[-(b-a):]**2).mean());bad+=f<m*.35
print('buried',bad,'of',len(LOG))
