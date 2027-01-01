"""Compose audio/minuit.mp3, le morceau original du site (pip install numpy lameenc).
Minuit tombe à 32,3 s : 2,3 s d'ouverture de l'enveloppe + 30 s de film."""
import numpy as np, lameenc, os
SR, BEAT, DROP = 44100, .575, 32.3
BARS = 32; N = int((DROP + BARS * 4 * BEAT + .01) * SR); mix = np.zeros((N + SR * 3, 2)); rng = np.random.default_rng(3)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
def put(sig, at, vol=1, pan=0, echo=0):
    for k in range(3 if echo else 1):
        i = int((at + k * BEAT * .75) * SR); v = vol * echo ** k if k else vol; p = pan * (-1) ** k
        if i < 0 or i >= len(mix): continue
        s = sig[:len(mix) - i]; mix[i:i + len(s), 0] += s * v * (1 - p) ** .5; mix[i:i + len(s), 1] += s * v * (1 + p) ** .5
def kalimba(m, d=1.1):
    t = T(d); f = hz(m); return (np.sin(2*np.pi*f*t) + .35*np.sin(2*np.pi*2*f*t)*np.exp(-t*6) + .22*np.sin(2*np.pi*5.4*f*t)*np.exp(-t*28)) * np.exp(-t*4.2) * np.minimum(1, t*400)
def pad(ms, d, a=.5):
    t = T(d); s = sum(np.sin(2*np.pi*hz(m)*r*t + rng.random()*6) / k for m in ms for r in (.997, 1.003) for k in (1,)) ; s += .25*sum(np.sin(2*np.pi*2*hz(m)*t) for m in ms)
    return s / len(ms) * np.minimum(1, t/a) * np.minimum(1, (d-t)/a)
def organ(ms, d=.22):
    t = T(d); return sum(np.sin(2*np.pi*hz(m)*t) + .5*np.sin(4*np.pi*hz(m)*t) + .25*np.sin(6*np.pi*hz(m)*t) for m in ms) / len(ms) * np.exp(-t*9) * np.minimum(1, t*300)
def bass(m, d=.5):
    t = T(d); f = hz(m) * (1 + .5*np.exp(-t*38)); return np.tanh(2.2*np.sin(2*np.pi*np.cumsum(f)/SR)) * np.exp(-t*4.5) * np.minimum(1, (d-t)*40)
def kick():
    t = T(.35); return np.sin(2*np.pi*np.cumsum(48 + 130*np.exp(-t*32))/SR) * np.exp(-t*10)
def noise(d, k, hp=True):
    n = rng.standard_normal(int(d*SR)); n = np.diff(n, prepend=0) if hp else n; return n * np.exp(-T(d)[:len(n)]*k)
def clap(): return sum(np.pad(noise(.16, 26), (int(o*SR), 0))[:int(.2*SR)] if len(np.pad(noise(.16, 26), (int(o*SR), 0))) >= int(.2*SR) else np.pad(np.pad(noise(.16, 26), (int(o*SR), 0)), (0, int(.2*SR)))[:int(.2*SR)] for o in (0, .011, .023))
def conga(m): t = T(.22); return np.sin(2*np.pi*np.cumsum(hz(m)*(1+.25*np.exp(-t*60)))/SR) * np.exp(-t*17)
CH = [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]]; ROOT = [38, 35, 31, 33]      # Ré, Si m, Sol, La
RIFF = [[(0,74),(.75,78),(1.5,81),(2.5,78),(3.25,76)], [(0,74),(.75,71),(1.5,78),(2.75,76)], [(0,71),(.75,74),(1.5,79),(2.5,78),(3.25,74)], [(0,76),(1,73),(1.75,76),(2.5,81)]]
LEAD = [[(0,86,1),(1.5,85,.5),(2,83,1),(3.5,81,.5)], [(.5,83,1),(2,81,.5),(2.5,78,1)], [(0,79,.5),(.75,81,.5),(1.5,83,1),(3,86,1)], [(.5,85,1),(2,81,1),(3.5,78,.5)]]
t0 = DROP - 56 * BEAT
for b in range(10):                                        # introduction : 10 mesures jusqu'au compte à rebours
    at, c = t0 + b*4*BEAT, b % 4; put(pad([m-12 for m in CH[c]] + CH[c][:1], 4*BEAT+.5), at, .13)
    if at > 21: break
    if b: [put(kalimba(m), at+x*BEAT, .2, (-1)**i*.35, .35) for i, (x, m) in enumerate(RIFF[c]) if at+x*BEAT < 22.1]
    if b >= 4: [put(noise(.05, 70), at+k*BEAT/2, .035+.02*(k%2), .4) for k in range(8) if at+k*BEAT/2 < 22]
    if b >= 6: [put(kick(), at+x*BEAT, .42) for x in (0, 1.5, 3) if at+x*BEAT < 22]
for k in range(10):                                        # dix secondes, dix coups de cloche
    at = DROP - 10 + k; put(kalimba(74 + (k >= 7)*2 + (k == 9)*3, 1.4), at, .3, 0, .25); put(kick(), at, .5); put(pad([50, 57, 62], 1.02, .1), at, .05+.012*k)
t = T(10); rise = rng.standard_normal(len(t)); rise = np.diff(rise, prepend=0); put(rise * (t/10)**2.6 * np.minimum(1, (10-t)*60), DROP-10, .13)
x = DROP - 4
while x < DROP - .05: put(noise(.09, 38), x, .08+.16*(x-DROP+4)/4, .1); x += max(.07, .29*(DROP-x)/4)
put(noise(2.6, 1.6), DROP, .3); put(kick(), DROP, .8)
for b in range(BARS):                                      # la fête
    at, c, full = DROP + b*4*BEAT, b % 4, b % 16 >= 4; P = lambda s, q, *a: put(s, at+q*BEAT, *a)
    for q in (0, 1, 2, 3): P(kick(), q, .55)
    for q in (.75, 1.5, 2.75, 3.5): P(clap() if q in (1.5, 3.5) else noise(.07, 60), q, .11, .15)
    for k in range(16): P(noise(.04, 90), k/4 + (.02 if k % 2 else 0), (.05, .02, .035, .022)[k % 4], -.45)
    for q, m in ((.5, 62), (1.25, 57), (2.25, 62), (2.5, 62), (3.75, 57)): P(conga(m), q, .17, .5)
    for q, o in ((0, 0), (.75, 0), (1.5, 12), (2.5, 7), (3.25, 0)): P(bass(ROOT[c]+o), q, .27)
    for q in (.5, 1.5, 2.5, 3.5): P(organ(CH[c] + [CH[c][0]+12]), q, .17, -.25)
    P(pad(CH[c], 4*BEAT+.3, .2), 0, .08)
    for i, (q, m) in enumerate(RIFF[c]): P(kalimba(m), q, .19, (-1)**i*.4, .3)
    if full:
        for q, m, v in LEAD[c]: P(kalimba(m-12, 1.3) + .6*kalimba(m, 1.3), q, .2*v+.05, .1, .3)
mix[int(DROP*SR):int(DROP*SR)+SR*3] += mix[N:N+SR*3] * 0
m = np.tanh(mix[:N] * 1.15); m = m / np.abs(m).max() * .92; m[:400] *= np.linspace(0, 1, 400)[:, None]
e = lameenc.Encoder(); e.set_bit_rate(128); e.set_in_sample_rate(SR); e.set_channels(2); e.set_quality(2); e.silence()
pcm = (m*32767).astype('<i2'); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio', 'minuit.mp3')
open(out, 'wb').write(bytes(e.encode(pcm.tobytes()) + e.flush()))
for a, b in ((0,8),(8,22),(22,32),(32.3,42),(42,60)): print(f'{a}-{b}s niveau', round(float(np.sqrt((m[int(a*SR):int(b*SR)]**2).mean())), 3))
print('durée', round(N/SR, 1), 's', 'pics>.9 :', round(float((np.abs(m) > .9).mean()*100), 3), '%')
