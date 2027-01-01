"""Découpe les petits clips du site à partir des vidéos Pexels (voir CREDITS.txt).
Usage : python3 outils/clips.py DOSSIER [noms]   (fichiers nommés <id>.mp4, ffmpeg requis)
Chaque clip sort en vertical (-v) et en large (-l), avec son image d'attente."""
import subprocess, sys, os
from concurrent.futures import ThreadPoolExecutor
SRC, OUT = os.path.abspath(sys.argv[1]), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'clips'); os.makedirs(OUT, exist_ok=True)
NUIT, CHAUD, VIF = 'eq=contrast=1.1:saturation=1.15', 'eq=contrast=1.06:saturation=1.1:brightness=.01', 'eq=contrast=1.12:saturation=1.25:brightness=.02'
FROID = 'eq=contrast=1.12:saturation=.9,colorbalance=rs=.10:gs=.02:bs=-.12:rh=.06:bh=-.08'
# nom : clip, départ, durée, centre x (vertical), centre y (large), étalonnage
CLIPS = {
 'ville': ('33646696', 2, 5, .42, .5, NUIT), 'feu': ('5617461', 6, 4, .62, .5, 'eq=contrast=1.05:saturation=1.1:gamma=1.55'), 'cierges': ('5617462', 1, 4, .52, .5, CHAUD),
 'sourire': ('6193110', 1.2, 4, .5, .04, CHAUD), 'etincelle': ('10718916', 3, 3, .5, .45, NUIT), 'horloge': ('7033786', 2.3, 3, .42, .5, FROID),
 'danse': ('6193113', .2, 4, .5, .25, CHAUD), 'famille': ('6193112', 1, 4, .5, .33, CHAUD), 'rouge': ('8039293', 5, 4, .5, .5, CHAUD),
 'confettis': ('6396120', .4, 4, .5, .35, CHAUD), 'eclat': ('32163896', 1.1, 3.2, .5, .33, VIF), 'couleurs': ('16216592', 3, 4.5, .5, .4, VIF), 'baie': ('3147227', .2, 8, .44, .5, VIF),
}
def sort(a):
    nom, fmt = a; clip, ss, d, cx, cy, g = CLIPS[nom]; W, H = (540, 960) if fmt == 'v' else (1120, 630); f = f'{OUT}/{nom}-{fmt}'
    vf = f"fps=25,scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}:(iw-ow)*{cx}:(ih-oh)*{.5 if fmt == 'v' else cy},{g},format=yuv420p"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(ss), '-t', str(d), '-i', f'{SRC}/{clip}.mp4', '-an', '-vf', vf, '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'slow', '-crf', '27', '-maxrate', '900k' if fmt == 'v' else '1300k', '-bufsize', '2M', '-g', '50', '-movflags', '+faststart', '-map_metadata', '-1', f + '.mp4'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '0.9', '-i', f + '.mp4', '-frames:v', '1', '-q:v', '7', f + '.jpg'], check=True)
with ThreadPoolExecutor(4) as e: list(e.map(sort, [(n, f) for n in (sys.argv[2:] or CLIPS) for f in 'vl']))
