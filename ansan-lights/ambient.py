"""Original ambient track, no music: winter wind + soft chimes on each cut. usage: python3 ambient.py <out.wav>"""
import math,random,struct,sys,wave
R=22050;cuts=[0,3.5,6,8,10,12,14,15.5,17.5,19,20.5];T=24.0
random.seed(7);lp=0;out=bytearray()
for i in range(int(R*T)):
    t=i/R;lp+=0.03*(random.uniform(-1,1)-lp)
    v=lp*(0.55+0.3*math.sin(t*0.9))
    for c in cuts:
        u=t-c-0.1
        if 0<=u<1.5:
            for f,a in ((1318,0.12),(1976,0.07),(2637,0.04)):
                v+=a*math.exp(-3.5*u)*math.sin(2*math.pi*f*u)
    v*=min(1,t/0.5,(T-t)/1.2)
    out+=struct.pack('<h',int(max(-1,min(1,v))*30000))
with wave.open(sys.argv[1],'wb') as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes(bytes(out))
