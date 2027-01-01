#!/usr/bin/env python3
"""Agrega o quita los enlaces internos de Todo en Vending. Uso: enlazar.py (ver|poner|quitar) RAIZ RESPALDO
Cada cambio es texto insertado junto a un punto conocido; quitar borra solo ese texto y respeta ediciones posteriores."""
import os, shutil, sys
from pathlib import Path
modo, raiz, resp = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
ES, EN = '/casos-de-exito/todo-en-vending/', '/en/case-studies/todo-en-vending/'
B = 'https://blackringbusiness.com'


def menu(en):
    u, t, n = (EN, 'Vending machines in Mexico', '/en/case-studies/nye-staffing/') if en else (ES, 'Máquinas expendedoras en México', '/casos-de-exito/nye-staffing/')
    return [(f'<li><a href="{n}" data-cta="nav-caso-nye">', f'<li><a href="{u}" data-cta="nav-caso-tev"><b>Todo en Vending</b><small>{t}</small></a></li>\n            '),
            (f'<a class="n3-ov-link n3-ov-sub" href="{n}" data-cta="menu-caso-nye">', f'<a class="n3-ov-link n3-ov-sub" href="{u}" data-cta="menu-caso-tev">Todo en Vending</a>\n    ')]


def tarjeta(u, lugar, h, p, a, alt):
    return (f'<article class="caso caso-nye reveal"><div><small>{lugar}</small><h3>{h}</h3><p>{p}</p><a class="link" href="{u}" data-cta="casos-tev">{a} →</a></div>'
            f'<a href="{u}" data-cta="casos-tev-foto"><img src="/assets/img/casos/todo-en-vending-sitio-720.webp" alt="{alt}" width="720" height="450" loading="lazy"></a></article>\n      ')


NYE = '<article class="caso caso-nye reveal"><div><small>NYE Staffing'
# (archivo, ancla única, texto que se inserta antes del ancla)
FIJOS = [
    ('index.html', NYE, tarjeta(ES, 'Todo en Vending · Monterrey, México', 'Crecimiento de 10x en nueve años', 'Acompañamos a esta empresa de máquinas expendedoras con posicionamiento digital, estrategia de marketing y tecnología inteligente. Dato informado por Black Ring Business.', 'Ver el caso de Todo en Vending', 'Sitio web de Todo en Vending, máquinas expendedoras en México')),
    ('en/index.html', NYE, tarjeta(EN, 'Todo en Vending · Monterrey, Mexico', '10x growth in nine years', 'We have worked with this vending machine company on digital positioning, marketing strategy and intelligent technology. Figure reported by Black Ring Business.', 'See the Todo en Vending case', 'Website of Todo en Vending, vending machines in Mexico')),
    ('otros-servicios/index.html', '<div class="card"><span class="tag">Universidad Villanueva', f'<div class="card"><span class="tag"><a href="{ES}" style="color:inherit">Todo en Vending</a> · Monterrey</span><h3>Sitio web y posicionamiento</h3><p>Catálogo de máquinas y refacciones, con una página para cada uno de los 32 estados.</p></div>'),
    ('sitemap-landings.xml', '</urlset>', ''.join(f'  <url><loc>{B}{u}</loc><lastmod>2027-01-01</lastmod><changefreq>monthly</changefreq><priority>0.80</priority></url>\n' for u in (ES, EN))),
    ('llms.txt', '- Caso NYE Staffing (', f'- Caso Todo en Vending (máquinas expendedoras en México, con base en Apodaca, Nuevo León; cliente desde hace 9 años; crecimiento de 10x según Black Ring Business, métrica sin publicar): {B}{ES} · English: {B}{EN} · Sitio del cliente: https://todoenvending.com/\n'),
]
# (archivo, texto actual, texto nuevo)
CAMBIOS = [(f, '<li><b>Todo en Vending</b></li>', f'<li><b><a href="{u}" style="color:inherit">Todo en Vending</a></b></li>')
           for f, u in (('casos-de-exito/index.html', ES), ('en/case-studies/index.html', EN))]
plan, faltan = {}, []


def cambiar(f, a, b, obligatorio):
    if not (raiz / f).is_file():
        faltan.append(f'{f} (no existe)')
        return
    s = plan.setdefault(f, (raiz / f).read_bytes().decode('utf-8'))
    if modo == 'quitar':
        plan[f] = s.replace(b, a, 1)
    elif b in s:
        return
    elif s.count(a) == 1:
        plan[f] = s.replace(a, b)
    elif obligatorio:
        faltan.append(f'{f} (el punto de inserción aparece {s.count(a)} veces: {a[:50]})')


for f, a, n in FIJOS:
    cambiar(f, a, n + a, True)
for f, a, b in CAMBIOS:
    cambiar(f, a, b, True)
for d, ds, fs in os.walk(raiz):
    ds[:] = [x for x in ds if not x.startswith('.') and x != 'node_modules']
    for x in fs:
        p = Path(d) / x
        if x.endswith('.html') and not p.is_symlink() and b'data-cta="nav-caso-' in p.read_bytes():
            for en in (False, True):
                for a, n in menu(en):
                    cambiar(str(p.relative_to(raiz)), a, n + a, False)
if faltan and modo != 'quitar':
    print('No se modificó nada. Revisar:', *faltan, sep='\n  ')
    sys.exit(1)
cambios = {f: s for f, s in plan.items() if s.encode() != (raiz / f).read_bytes()}
print(f'{len(cambios)} archivos con enlaces por ' + ('quitar' if modo == 'quitar' else 'agregar'))
if modo == 'ver':
    sys.exit()
for f, s in cambios.items():
    if modo == 'poner':
        (resp / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(raiz / f, resp / f)
    st = (raiz / f).stat()
    t = raiz / (f + '.tev-tmp')
    t.write_bytes(s.encode())
    os.chmod(t, st.st_mode)
    try:
        os.chown(t, st.st_uid, st.st_gid)
    except PermissionError:
        pass
    os.replace(t, raiz / f)
