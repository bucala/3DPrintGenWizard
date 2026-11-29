"""Stiahne podmnožinu písma Material Symbols Rounded len s ikonami, ktoré aplikácia používa.

Použitie: python3 scripts/update_fonts.py
Zoznam platných ikon: google/material-design-icons (codepoints). Výsledok: assets/fonts/material-symbols-rounded-subset.woff2
a assets/fonts/icon-names.txt (kontroluje tests/fonts.test.js).
"""
import glob, re, urllib.request

CP = 'https://raw.githubusercontent.com/google/material-design-icons/master/variablefont/MaterialSymbolsRounded%5BFILL,GRAD,opsz,wght%5D.codepoints'
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'}
get = lambda url: urllib.request.urlopen(urllib.request.Request(url, headers=UA)).read()

valid = {l.split()[0] for l in get(CP).decode().splitlines() if l.strip()}
src = ''.join(open(f, encoding='utf-8').read() for f in glob.glob('js/*.js') + ['css/styles.css', 'index.html'])
cands = set(re.findall(r"['\"`]([a-z][a-z0-9_]{1,40})['\"`]", src)) | set(re.findall(r'content:\s*"([a-z_]+)"', src))
used = sorted(c for c in cands if c in valid)
css = get('https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400,0..1,0&icon_names=' + ','.join(used) + '&display=block').decode()
font = get(re.search(r'url\((https://[^)]+)\)', css).group(1))
open('assets/fonts/material-symbols-rounded-subset.woff2', 'wb').write(font)
open('assets/fonts/icon-names.txt', 'w').write(','.join(used))
print(f'{len(used)} ikon, {len(font) // 1024} kB')
