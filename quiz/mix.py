"""Sound for QUIZ: a bouncy 120 BPM game-show groove (kick, clap, hats, slap bass, organ stabs on C–Am–F–G),
cut to a ticking clock + drum roll for each countdown, a ding + brass hit on the reveal, button drops rising in pitch.
Narration over it, music ducked and carved under the voice. LIB=<library> python mix.py (reads events.json)."""
import json, os, sys, numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import SR, t_, bp, lp, hp, norm, limit, add
from scipy.ndimage import maximum_filter1d, uniform_filter1d
rng = np.random.default_rng(7)
ev = json.load(open(os.path.join(HERE, 'events.json'))); DUR = ev['dur']; N = int(round(DUR * SR)); tt = np.arange(N) / SR
fx = np.zeros((N, 2)); vo = np.zeros((N, 2)); mus = np.zeros((N, 2)); nz = lambda d: rng.standard_normal(int(round(d * SR)))
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
BEAT = .5
# countdown windows (no groove): from cd to rev of every round
CD = [(e['t'], e['t'] + 3.0) for e in ev['ev'] if e['type'] == 'tick' and e.get('i') == 0]
def in_cd(t): return any(a - .01 <= t < b for a, b in CD)
# —— drum kit ——
def kick(): d = .35; x = t_(d); f = 50 + 110 * np.exp(-x / .03); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / .12) * .9
def clap(): d = .25; x = t_(d); e = sum(np.exp(-np.clip(x - o, 0, None) / .012) * (x >= o) for o in (0, .01, .02)) + np.exp(-x / .08) * .5; return bp(nz(d), 1000, 3500) * e * .5
def hat(o=False): d = .25 if o else .06; x = t_(d); return hp(nz(d), 7000) * np.exp(-x / (.08 if o else .015)) * .22
def saw(f, d): x = t_(d); return 2 * ((f * x + rng.random()) % 1) - 1
def bass(m, d): x = t_(d); y = lp(saw(mtof(m), d) + .6 * np.sin(2 * np.pi * mtof(m) * x), 700) * np.exp(-x / .22); return y * np.minimum(1, (d - x) / .02) * .45
def organ(ms, d):
    x = t_(d); y = sum(np.sin(2 * np.pi * mtof(m) * k * x) * a for m in ms for k, a in ((1, 1), (2, .5), (3, .3), (4, .15)))
    return y / len(ms) * (1 + .15 * np.sin(2 * np.pi * 6 * x)) * np.exp(-x / .35) * np.minimum(1, (d - x) / .03) * .16
CH = [([60, 64, 67], 36), ([57, 60, 64], 33), ([53, 57, 60], 29), ([55, 59, 62], 31)]   # C Am F G
for b in range(int(DUR / BEAT)):
    t = b * BEAT
    if t >= DUR - .6 or in_cd(t): continue
    bar, beat = divmod(b, 4); ch, root = CH[bar % 4]
    add(mus, kick(), t, 1, 0)
    if beat in (1, 3): add(mus, clap(), t, 1, 0)
    add(mus, hat(), t + BEAT / 2, 1, .35); add(mus, hat(), t, .6, -.35)
    if beat == 3 and bar % 2: add(mus, hat(True), t + BEAT / 2, 1, .35)
    for k, (off, dm) in enumerate(((0, 0), (.25, 12), (.375, 0))): add(mus, bass(root + dm, .2), t + off, 1, 0)
    if beat in (0, 2): add(mus, organ(ch, .3), t + BEAT / 2, 1, (.25 if beat else -.25))
# —— effects ——
def stamp(): d = .5; x = t_(d); return (np.sin(2 * np.pi * np.cumsum(70 + 200 * np.exp(-x / .02)) / SR) * np.exp(-x / .1) + lp(nz(d), 2000) * np.exp(-x / .04) * .6) * .8
def whoosh(): d = .6; x = t_(d); return bp(nz(d), 600, 5000) * np.sin(np.pi * x / d) ** 2 * .5
def pop(): d = .15; x = t_(d); return np.sin(2 * np.pi * (500 + 900 * x / d) * x) * np.exp(-x / .04) * .45
def drop(i): d = .3; x = t_(d); f = mtof(72 + [0, 4, 7, 12][i % 4]); return (np.sin(2 * np.pi * f * x) + .3 * np.sin(2 * np.pi * 2 * f * x)) * np.exp(-x / .09) * .45
def tick(i): d = .25; x = t_(d); return (bp(nz(d), 2500, 6000) * np.exp(-x / .008) * 1.2 + np.sin(2 * np.pi * [880, 880, 1175][i] * x) * np.exp(-x / .07) * .35)
def clock(d):   # soft tock under the countdown, 4 per second
    y = np.zeros(int(d * SR))
    for k in range(int(d * 4)): s = int(k * .25 * SR); z = bp(nz(.03), 1500, 4000) * np.exp(-t_(.03) / .004) * .25; y[s:s + len(z)] += z[:len(y) - s]
    return y
def roll(): d = 1.0; x = t_(d); sn = bp(nz(d), 300, 6000) * (.5 + .5 * np.abs(np.sin(np.pi * 16 * x))) * (x / d) ** 1.5; return sn * .55
def ding():
    d = 2.2; x = t_(d); bell = sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x / tau) for f, a, tau in ((1047, 1, .9), (1047 * 2.0, .4, .5), (1047 * 3.0, .2, .3), (1568, .5, .7)))
    brass = sum(lp(saw(mtof(m), d), 2500) for m in (60, 64, 67, 72)) / 4 * np.minimum(1, x / .02) * np.exp(-x / .5)
    return bell * .3 + brass * .45
def shout(): d = .8; x = t_(d); return sum(lp(saw(mtof(m), d), 3000) for m in (60, 64, 67, 72)) / 4 * np.minimum(1, x / .02) * np.exp(-x / .3) * .4
for e in ev['ev']:
    ty, t = e['type'], e['t']
    if ty == 'stamp': add(fx, stamp(), t, 1, 0)
    elif ty == 'whoosh': add(fx, whoosh(), t, 1, 0)
    elif ty == 'pop': add(fx, pop(), t, 1, .15)
    elif ty == 'drop': add(fx, drop(e['i']), t, 1, -.3 + .2 * e['i'])
    elif ty == 'tick':
        add(fx, tick(e['i']), t, 1, 0)
        if e['i'] == 0: add(mus, clock(3.0), t, 1, 0)
    elif ty == 'roll': add(fx, roll(), t, 1, 0)
    elif ty == 'ding': add(fx, ding(), t, 1, 0); add(fx, stamp(), t, .8, 0)
    elif ty == 'shout': add(fx, shout(), t, 1, 0)
    elif ty == 'vo':
        y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav')); y = y.mean(1) if y.ndim > 1 else y
        y = soxr.resample(y, sr, SR) if sr != SR else y; add(vo, y / (np.abs(y).max() + 1e-9) * .9, t, 1, 0)
# low suspense pad under each countdown
for a, b in CD:
    d = b - a; x = t_(d); pad = lp(saw(mtof(43), d) + saw(mtof(43.07), d) + saw(mtof(50), d), 500) / 3 * np.minimum(1, x / .3) * (.6 + .4 * x / d) * .25
    add(mus, pad, a, 1, 0)
venv = uniform_filter1d(maximum_filter1d(np.abs(vo).max(1), int(.25 * SR)), int(.12 * SR)); kv = np.clip(venv / (venv.max() * .25 + 1e-9), 0, 1)
duck = 1 - (1 - 10 ** (-12 / 20)) * kv
band = np.stack([bp(mus[:, c], 300, 4000) for c in range(2)], 1); musd = (mus - band * (.6 * kv)[:, None]) * duck[:, None]
mix = musd * .4 + fx * .45 * (1 - .3 * kv)[:, None] + vo
fade = np.clip((DUR - tt) / .6, 0, 1); mix *= fade[:, None]
mix = mix / (np.abs(mix).max() + 1e-9) * .89
mix = np.stack([limit(mix[:, 0], .7), limit(mix[:, 1], .7)], 1) / .7 * .85
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
r = lambda a, b, x: 20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-12)
print('voice', ' '.join(f'{r(a, a + 3, vo):.0f}' for a in range(0, 66, 3))); print('music', ' '.join(f'{r(a, a + 3, musd * .9):.0f}' for a in range(0, 66, 3)))
m = kv > .6; rms = lambda x: 20 * np.log10(np.sqrt((x[m] ** 2).mean()) + 1e-12)
print('under voice: voice %.1f  music %.1f  fx %.1f' % (rms(vo), rms(musd * .4), rms(fx * .45 * .7)))
