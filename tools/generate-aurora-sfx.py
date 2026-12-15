"""Original Aurora Assault sound synthesis; Python 3 + NumPy + SciPy.
Run from any directory. No source recordings or external assets required.
"""
from pathlib import Path
import wave
import numpy as np
from scipy.signal import butter, sosfilt

RATE = 24000
rng = np.random.default_rng(216)
OUT = Path(__file__).resolve().parents[1] / 'assets' / 'audio' / 'aurora'

def time(d): return np.arange(round(d*RATE))/RATE

def sweep(t, start, end, rate=16):
    phase = 2*np.pi*(end*t + (start-end)*(1-np.exp(-rate*t))/rate)
    return np.sin(phase)

def noise(t, lo, hi):
    return sosfilt(butter(2,[lo,hi],fs=RATE,btype='bandpass',output='sos'),rng.normal(0,1,len(t)))

def decay(t, speed, attack=.003):
    return (1-np.exp(-t/attack))*np.exp(-speed*t)

def glass(t, scale=1, drop=0):
    y=np.zeros_like(t)
    for i,(f,a) in enumerate([(1320,.58),(2180,.37),(3150,.25),(4620,.13),(5780,.08)]):
        y+=a*sweep(t,f*scale,(f-drop)*scale,30)*decay(t,18+i*5,.0015)
    return y+.18*noise(t,2200,8000)*decay(t,48,.001)

def crystal_chime(t, f, tail=25):
    # Mostly pitched, rounded bell partials: no hard glass/noise transient.
    y=np.zeros_like(t)
    for ratio,amp,extra in [(1,.78,0),(2,.21,13),(3,.065,28),(4.08,.025,42)]:
        y+=amp*np.sin(2*np.pi*f*ratio*t)*decay(t,tail+extra,.004)
    return y

def balanced_glass():
    # Same glass transient and pitched resonances for both events. The break
    # adds two short scattered chips, not a long melodic arpeggio.
    def impact(t):
        return .72*glass(t,1.05,35)+.36*crystal_chime(t,1386,32)
    t=time(.17); y=impact(t)
    save('glass-hit',y,.37)
    t=time(.23); y=impact(t)
    for delay,scale,amp in [(.022,1.19,.44),(.047,.89,.28)]:
        n=round(delay*RATE); tt=t[:len(t)-n]
        y[n:]+=amp*(.8*glass(tt,scale,65)+.2*crystal_chime(tt,1386*scale,35))
    y+=.07*noise(t,2200,6900)*decay(t,33,.002)
    save('glass-shatter',y,.46)

def explosion(t, depth=1):
    return .82*sweep(t,170*depth,44*depth,11)*decay(t,10,.004)+.58*noise(t,80,1600)*decay(t,12,.003)+.25*noise(t,1200,6500)*decay(t,25,.001)

def save(name,y,peak):
    # Tiny end fade eliminates abrupt waveform cuts; conservative peak levels.
    y=y.copy(); n=min(240,len(y));y[-n:]*=np.linspace(1,0,n)
    y-=np.mean(y);y[:n//8]*=np.linspace(0,1,n//8);y[-n:]*=np.linspace(1,0,n)
    y=y/max(np.max(np.abs(y)),1e-8)*peak
    with wave.open(str(OUT/(name+'.wav')),'wb') as w:
        w.setparams((1,2,RATE,0,'NONE','not compressed'));w.writeframes(np.round(y*32767).astype('<i2').tobytes())

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    t=time(.18);save('laser',(.8*sweep(t,1750,280,29)+.18*sweep(t,2700,560,26)+.10*noise(t,1300,6000))*decay(t,19,.0018),.43)
    t=time(.21);save('enemy-laser',(.8*sweep(t,710,190,17)+.25*sweep(t,1130,360,17))*decay(t,17,.005),.30)
    # Preserve the legacy random stream so all non-glass WAVs stay byte-identical.
    t=time(.21);glass(t,1.05,35)
    t=time(.45);y=np.zeros_like(t)
    for delay,scale,amp in [(0,.78,1),(.025,1.1,.7),(.061,1.34,.52),(.105,.95,.32),(.145,1.5,.20)]:
        n=round(delay*RATE);y[n:]+=amp*glass(t[:len(t)-n],scale,90)
    y+=.35*noise(t,1700,8000)*decay(t,15,.001)
    t=time(.18);save('drone-hit',(.62*sweep(t,1150,400,32)+.33*noise(t,800,4000))*decay(t,26,.001),.32)
    t=time(.46);save('crash',explosion(t,.86)+.18*glass(t,.65,140),.61)
    t=time(.54);save('drone-explosion',explosion(t,1.12)+.36*sweep(t,940,140,12)*decay(t,9,.004)+.24*glass(t,.9,180),.59)
    t=time(.34);save('shield-on',(.55*sweep(t,320,960,12)+.3*sweep(t,480,1440,12)+.12*noise(t,500,2700))*decay(t,8,.018),.35)
    t=time(.34);save('shield-hit',(.7*sweep(t,1050,160,20)+.23*noise(t,700,4600))*decay(t,12,.003)+.22*glass(t,1.1,50),.45)

    balanced_glass()

if __name__=='__main__': main()
