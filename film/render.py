"""Adaptive motion blur: every 60fps frame is the average of 2-14 moments inside a 1/50s shutter, more when things move fast."""
import sys,os,io,time,numpy as np,cv2,base64
from playwright.sync_api import sync_playwright
w,n=int(sys.argv[1]),int(sys.argv[2]);OUT=sys.argv[3];A=float(sys.argv[4]);B=float(sys.argv[5]);FPS=60;SH=1/60;os.makedirs(OUT,exist_ok=True)
CH=60 # each worker takes blocks of a second, so nearby frames share work
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--force-color-profile=srgb','--hide-scrollbars']);g=b.new_page(viewport={'width':1920,'height':1080});cdp=g.context.new_cdp_session(g)
    g.goto('file:///home/claude/oxygen/film/film.html');g.wait_for_function('window.ready&&window.ready()');g.wait_for_timeout(400)
    def shot(t):
        g.evaluate(f'R({max(0,min(95.29,t))})');d=cdp.send('Page.captureScreenshot',{'format':'jpeg','quality':96,'optimizeForSpeed':True})['data'];return cv2.imdecode(np.frombuffer(base64.b64decode(d),np.uint8),1)
    T=time.time();done=0;tot=0;LK=-9;LZ=None
    for k in range(round(A*FPS),round(B*FPS)):
        if (k//CH)%n!=w: continue
        fn=f'{OUT}/{k:05d}.jpg'
        if os.path.exists(fn): continue
        t=k/FPS;a=LZ if LK==k-1 else shot(t-SH/2);z=shot(t+SH/2);LK=k;LZ=z
        sa,sz=[cv2.resize(x,(480,270),interpolation=cv2.INTER_AREA) for x in (a,z)];d=cv2.absdiff(sa,sz);m=float(d.mean());pk=float(np.percentile(d,99.7));s=max(m*3,pk/7)
        c=2 if s<1 else 3 if s<2 else 5 if s<5 else 7 if s<11 else 9
        acc=a.astype(np.uint16)+z
        for j in range(1,c-1): acc=cv2.add(acc,shot(t-SH/2+SH*j/(c-1)).astype(np.uint16))
        cv2.imwrite(fn+'.tmp.jpg',((acc+c//2)//c).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,97]);os.rename(fn+'.tmp.jpg',fn);done+=1;tot+=c
        if done%60==0: print(w,k,'fps',round(done/(time.time()-T),2),'sub',round(tot/done,1),flush=True)
print('done',w)
