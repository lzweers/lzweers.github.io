"""Aurora Pulse: original arcade/chiptune arrangement, 16 bars at 120 BPM.
Band-limited pulse/triangle oscillators, short envelopes, circular stereo mix.
Requires NumPy; recreates the lossless, seamless 32-second loop.
"""
from pathlib import Path
import wave
import numpy as np

RATE = 24000
BEAT = .5
BARS = 16
N = int(RATE * BEAT * 4 * BARS)
rng = np.random.default_rng(2201)
mix = np.zeros((N, 2))


def time(duration):
    return np.arange(round(duration * RATE)) / RATE


def freq(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def envelope(x, attack, release):
    return np.minimum(1, x / attack) * np.minimum(1, np.maximum(0, (len(x) / RATE - x) / release))


def pulse(midi, x, duty=.25, harmonics=9):
    f = freq(midi)
    # Fourier pulse with softened high harmonics; no aliasing or hard clicks.
    y = np.zeros_like(x)
    for k in range(1, min(harmonics, int(8000 / f)) + 1):
        y += 2 * np.sin(np.pi * k * duty) / (np.pi * k) * np.cos(2 * np.pi * k * f * x) * np.exp(-.065 * (k - 1)**2)
    return y


def triangle(midi, x):
    f = freq(midi)
    return sum((-1)**((k-1)//2) * np.sin(2*np.pi*k*f*x) / k**2 for k in (1,3,5,7) if k*f < 8000)


def add(y, beat, pan=0, gain=1):
    idx = (np.arange(len(y)) + round(beat * BEAT * RATE)) % N
    mix[idx, 0] += y * gain * np.sqrt((1-pan)/2)
    mix[idx, 1] += y * gain * np.sqrt((1+pan)/2)

# Original D minor arcade progression. Eight-bar A/B phrasing.
chords = [(38,[62,65,69,72]), (34,[58,62,65,69]), (41,[60,65,69,72]), (36,[60,64,67,70])]
melody = [
    [(0,69,.65),(1,72,.4),(1.5,74,.4),(2,77,.65),(3,74,.35),(3.5,72,.35)],
    [(0,69,.8),(1.5,65,.4),(2,67,.4),(2.5,69,.75)],
    [(0,70,.65),(1,74,.4),(1.5,77,.4),(2.5,74,.4),(3,70,.6)],
    [(0,69,.8),(1.5,65,.4),(2,62,.8),(3.5,65,.35)],
    [(0,72,.65),(1,69,.4),(1.5,72,.4),(2,77,.75),(3,76,.4)],
    [(0,74,.65),(1,72,.45),(2,69,.8),(3.5,72,.35)],
    [(0,67,.65),(1,70,.4),(1.5,72,.4),(2,76,.65),(3,72,.4)],
    [(0,70,.65),(1,67,.45),(2,64,.55),(3,67,.4),(3.5,69,.35)],
]
for bar in range(BARS):
    root, tones = chords[(bar//2)%4]; b = bar*4
    # Very quiet atmospheric underlay retains the Aurora mood.
    x = time(2.4)
    for i,m in enumerate(tones):
        add(np.sin(2*np.pi*freq(m)*x)*envelope(x,.27,.54), b-.18, (-.7,-.25,.25,.7)[i], .022)
    # Classic triangle bass, octave skips, short arcade groove.
    for j,m in enumerate([root,root,root+12,root,root+7,root,root+12,root+7]):
        x=time(.22); add(triangle(m,x)*envelope(x,.007,.045)*np.exp(-3*x), b+j*.5,0,.19 if j%2==0 else .13)
    # Soft 25% pulse arpeggio with step accents, panned gently.
    pattern = [0,1,2,3,2,1,3,2] if bar%2==0 else [0,2,1,3,1,2,3,1]
    for j,k in enumerate(pattern):
        x=time(.17); m=tones[k]+12
        add(pulse(m,x,.25,7)*envelope(x,.006,.035)*np.exp(-5*x), b+j*.5,(-1)**j*.32,.085 if j%2==0 else .055)
    # Lead motif, a pulse/triangle blend rather than a piercing square wave.
    for off,m,d in melody[bar%8]:
        x=time(d*BEAT)
        y=.72*pulse(m,x,.35,8)+.28*triangle(m,x)
        add(y*envelope(x,.009,.055)*np.exp(-1.7*x),b+off,.08,.105 if bar<8 else .12)
    # Retro noise-channel percussion and a rounded pitch-swept kick.
    for j in range(4):
        if j in (0,2) or (bar%4==3 and j==3):
            x=time(.22); y=np.sin(2*np.pi*(44*x+64*(1-np.exp(-43*x))/43))
            add(y*envelope(x,.003,.035)*np.exp(-16*x),b+j,0,.21)
        if j%2:
            x=time(.13); n=np.repeat(rng.uniform(-1,1,int(np.ceil(len(x)/3))),3)[:len(x)]
            y=.8*n+.16*np.sin(2*np.pi*170*x)
            add(y*envelope(x,.003,.023)*np.exp(-23*x),b+j,0,.16)
        for off in ((.5,.75) if j==3 and bar%2 else (.5,)):
            x=time(.05); n=rng.uniform(-1,1,len(x)); y=np.diff(n,prepend=n[0])
            add(y*envelope(x,.002,.013)*np.exp(-55*x),b+j+off,(-1)**j*.32,.032)
# Wrap the echoes and all note tails across the seam, preserving the beat.
dry=mix.copy()
for delay,g in [(0.375,.09),(.75,.045)]:
    mix += np.roll(dry[:,::-1],round(delay*RATE),axis=0)*g
mix=np.tanh(mix*1.1);mix*=.78/np.max(np.abs(mix))
mix=.12*np.roll(mix,1,axis=0)+.76*mix+.12*np.roll(mix,-1,axis=0)
# A 4 ms circular seam correction avoids any discontinuity at the sample join.
# Smoothly distribute only the endpoint mismatch (no gap or rhythmic shift).
k=96; delta=(mix[0]-mix[-1])/2
ramp=(.5+.5*np.cos(np.linspace(0,np.pi,k)))[:,None]
mix[:k]-=ramp*delta;mix[-k:]+=ramp[::-1]*delta
path=Path(__file__).resolve().parents[1]/'assets/audio/aurora/aurora-loop.wav'
with wave.open(str(path),'wb') as w:
    w.setparams((2,2,RATE,0,'NONE','not compressed'))
    w.writeframes(np.round(mix*32767).astype('<i2').tobytes())
print(path,N/RATE,'seconds; seam delta',np.abs(mix[0]-mix[-1]).max(),'rms',np.sqrt(np.mean(mix**2)))
