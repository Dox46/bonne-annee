"""Monte le film muet à partir des clips Pexels (voir CREDITS.txt).
Usage : python3 outils/monter.py DOSSIER_DES_CLIPS   (clips nommés <id>.mp4, ffmpeg requis)
Les coupes suivent audio/minuit.mp3 : minuit à 32,3 s, un temps = 0,575 s."""
import hashlib, shutil, subprocess, sys, os, tempfile
from concurrent.futures import ThreadPoolExecutor
SRC, ICI = os.path.abspath(sys.argv[1]), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CACHE = os.path.join(tempfile.gettempdir(), 'monter-cache'); os.makedirs(CACHE, exist_ok=True)
FPS, n = 30, lambda k: 32.3 - .575 * k
NUIT, CHAUD, FROID = 'eq=contrast=1.1:saturation=1.15', 'eq=contrast=1.06:saturation=1.08:brightness=.01', 'eq=contrast=1.12:saturation=.9,colorbalance=rs=.10:gs=.02:bs=-.12:rh=.06:bh=-.08'
VIF = 'eq=contrast=1.12:saturation=1.25:brightness=.02'
# début, clip, départ dans le clip, vitesse, centre x et y du cadrage vertical, centre y du cadrage horizontal, zoom début et fin, étalonnage, entrée
PLANS = [
 (0,      '9935090', 2,   1,  .55, .5, .5, 1.00, 1.08, NUIT,  'noir'),
 (n(48),  '33646696', 2,  1.5,.42, .5, .5, 1.00, 1.10, NUIT,  ''),
 (n(40),  '7012593', .2,  1,  .5,  .5, .5, 1.00, 1.05, CHAUD, ''),
 (n(36),  '5617461', 6,   1,  .62, .5, .5, 1.00, 1.10, CHAUD, ''),
 (n(32),  '5617462', 1,   1,  .52, .5, .5, 1.05, 1.15, CHAUD, ''),
 (n(28),  '6193110', 1.2, .8, .5,  .5, .04, 1.00, 1.08, CHAUD, ''),
 (n(24),  '10718916', 3,  1,  .5,  .5, .45, 1.00, 1.10, NUIT, ''),
 (n(21),  '7033786', .1,  1  ,.42, .5, .5, 1.00, 1.12, FROID, ''),
 (22.3,   '9160921', 4,   1,  .45, .5, .5, 1.10, 1.20, FROID, 'eclair'),
 (23.3,   '5617462', 6,   1,  .62, .5, .5, 1.25, 1.35, CHAUD, 'eclair'),
 (24.3,   '6193112', 4,   1,  .5,  .5, .33, 1.05, 1.15, CHAUD, 'eclair'),
 (25.3,   '7033786', 2.3, 1  ,.42, .5, .5, 1.20, 1.30, FROID, 'eclair'),
 (26.3,   '10718916', 8,  1,  .5,  .5, .45, 1.15, 1.25, NUIT, 'eclair'),
 (27.3,   '6193113', 3,   1,  .5,  .5, .25, 1.00, 1.08, CHAUD, 'eclair'),
 (28.3,   '8039293', 2,   1,  .5,  .5, .5, 1.00, 1.10, CHAUD, 'eclair'),
 (29.3,   '9160921', 7,   1,  .45, .5, .5, 1.25, 1.35, FROID, 'eclair'),
 (30.3,   '5617462', 8.5, 1,  .48, .5, .45, 1.45, 1.60, CHAUD, 'eclair'),
 (31.3,   '7033786', 3.4, 1.5,.42, .4, .4, 1.45, 1.70, FROID, 'coupure'),
 (32.3,   '32163896', 1.25,.9,.5,  .5, .33, 1.00, 1.05, VIF,  'eclair'),
 (n(-4),  '6396120', .4,  1,  .5,  .5, .35, 1.00, 1.06, CHAUD, 'eclair'),
 (n(-6),  '6193113', .2,  1,  .5,  .5, .25, 1.05, 1.12, CHAUD, ''),
 (n(-8),  '16216592', 4.2,1,  .5,  .5, .4, 1.00, 1.06, VIF,   ''),
 (n(-10), '8039293', 5,  1,  .5,  .5, .5, 1.00, 1.08, CHAUD, ''),
 (n(-12), '6193112', 1,   1,  .5,  .5, .35, 1.10, 1.16, CHAUD, ''),
 (n(-14), '34767729', 1.2,1,  .5,  .5, .4, 1.00, 1.06, VIF,   ''),
 (n(-16), '3147227', .2,  1,  .44, .5, .5, 1.00, 1.06, VIF,   'eclair'),   # fond de la carte finale, rejoué en boucle
]
FIN = n(-16) + 9.6
def plan(i, W, H, d):
    t, clip, ss, v, cx, cy, hy, z0, z1, grade, entree = PLANS[i]; t1 = PLANS[i+1][0] if i + 1 < len(PLANS) else FIN
    nf = round(t1 * FPS) - round(t * FPS); y = cy if H > W else hy; gw, gh = W * 3 // 2 // 2 * 2, H * 3 // 2 // 2 * 2
    vf = [f'setpts=(PTS-STARTPTS)/{v}', f'fps={FPS}', f'scale={gw}:{gh}:force_original_aspect_ratio=increase:flags=bicubic', f'crop={gw}:{gh}:(iw-ow)*{cx}:(ih-oh)*{y}',
          f"zoompan=z='{z0}+{z1-z0:.3f}*on/{nf}':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=1:s={W}x{H}:fps={FPS}", 'format=yuv420p', grade,
          "curves=r='0/0 .25/.235 .75/.78 1/1':b='0/.035 .5/.5 1/.95'", 'vignette=PI/5.5']
    if entree == 'noir': vf.append('fade=in:st=0.1:d=1.6')
    if entree in ('eclair', 'coupure'): vf.append('fade=in:0:5:color=0xFFF0D8')
    if entree == 'coupure': vf.append(f'fade=out:{nf-7}:1')
    out = os.path.join(d, f'{i:02d}.mp4')
    cle = hashlib.md5(repr((vf, nf, clip, ss)).encode()).hexdigest(); cache = os.path.join(CACHE, cle + '.mp4')
    if os.path.exists(cache): return shutil.copy(cache, out)   # plan déjà rendu à l'identique
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(ss), '-i', f'{SRC}/{clip}.mp4', '-an', '-vf', ','.join(vf), '-frames:v', str(nf), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', out], check=True)
    lu = subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout.strip(', \n')
    got = int(lu or 0)
    assert got == nf, f'plan {i} ({clip}) : {got} images au lieu de {nf}'
    shutil.copy(out, cache)
def film(nom, W, H, debit):
    with tempfile.TemporaryDirectory() as d:
        with ThreadPoolExecutor(2) as e: list(e.map(lambda i: plan(i, W, H, d), range(len(PLANS))))
        open(f'{d}/l.txt', 'w').writelines(f"file '{i:02d}.mp4'\n" for i in range(len(PLANS)))
        sortie = [(nom, W, H, debit)] + ([('film-leger', 540, 960, 620)] if H > W else [])
        for s, w, h, b in sortie:
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-i', f'{d}/l.txt', '-vf', f'scale={w}:{h}:flags=lanczos', '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'slow', '-crf', '24', '-maxrate', f'{b}k', '-bufsize', f'{b*2}k', '-g', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-map_metadata', '-1', f'{ICI}/media/{s}.mp4'], check=True)
with ThreadPoolExecutor(2) as e: list(e.map(lambda a: film(*a), [('film-vertical', 720, 1280, 1300), ('film-large', 1280, 720, 1500)]))
