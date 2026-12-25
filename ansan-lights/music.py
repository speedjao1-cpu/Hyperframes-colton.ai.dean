# usage: python3 music.py <seconds> <out.wav>  -- original 120 BPM winter beat (no third-party audio)
import sys,math,random,wave,array
R=44100;dur=float(sys.argv[1]);N=int(R*dur);b=array.array('d',[0])*N;random.seed(1)
def add(t,length,f):
    s=int(t*R)
    for i in range(int(length*R)):
        if s+i<N:b[s+i]+=f(i/R)
def bell(fr,a):return lambda t:a*math.exp(-6*t)*(math.sin(6.2832*fr*t)+.4*math.sin(6.2832*fr*2.76*t))*min(1,t*300)
chords=[(261.6,329.6,392,523.3),(220,261.6,329.6,440),(174.6,220,261.6,349.2),(196,246.9,293.7,392)]
for k in range(int(dur*4)):          # eighth notes = 0.25 s
    t=k*.25;c=chords[int(t//2)%4]
    add(t,.6,bell(c[[0,2,1,3,2,1,3,2][k%8]]*2,.13))
    if k%2==0:
        add(t,.25,lambda x:.55*math.exp(-14*x)*math.sin(6.2832*(48*x+90*(1-math.exp(-30*x))/30)))
        add(t,.45,lambda x,f=c[0]/2:.16*math.exp(-4*x)*math.sin(6.2832*f*x))
    else:add(t,.06,lambda x:.09*math.exp(-70*x)*(random.random()*2-1))
    if k%4==2:add(t,.16,lambda x:.2*math.exp(-28*x)*(random.random()*2-1))
p=max(map(abs,b))
for i in range(N):b[i]*=.89/p*min(1,(N-i)/(R*1.2))
w=wave.open(sys.argv[2],'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R)
w.writeframes(array.array('h',(int(v*32767) for v in b)).tobytes())
