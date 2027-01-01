#!/usr/bin/env python3
"""Arma la landing (ES y EN) de una empresa de la red con el marco vigente de blackringbusiness.com.

Uso: python3 construir.py caso_nye_staffing casos-es.html casos-en.html [carpeta-de-salida]
Secciones opcionales de la ficha: 'carta' (en CASO) y 'crecimiento' (en CASO y textos 'x_*').
(los HTML son copias de /casos-de-exito/ y /en/case-studies/, de donde se toman cabecera, pie y estilos)
"""
import html, importlib, json, re, sys
from pathlib import Path
from urllib.parse import quote

B = 'https://blackringbusiness.com'
_m = importlib.import_module(sys.argv[1])
C, T = _m.CASO, _m.T
N, SLUG, NOMBRE, FECHA = C['sitio'], C['slug'], C['nombre'], C['fecha']
U = {'es': f'/casos-de-exito/{SLUG}/', 'en': f'/en/case-studies/{SLUG}/'}
IMG = f'/assets/img/casos/{SLUG}'
SALIDA = Path(sys.argv[4]) if len(sys.argv) > 4 else Path(__file__).parent / 'sitio'

def sale(ruta, texto, lugar, clase=''):
    c = f' class="{clase}"' if clase else ''
    return f'<a{c} href="{N}{ruta}" data-red="{lugar}" target="_blank" rel="noopener">{texto}</a>'

def wa(l, tag, clase, texto):
    m = f"{T[l]['wa']} [origen:web-v2:{tag}]"
    return (f'<a class="{clase}" href="https://wa.me/5213322150456?text={quote(m)}" data-wa="{tag}" '
            f'data-wa-{l}="{html.escape(m)}" target="_blank" rel="noopener">{texto} <span class="arr" aria-hidden="true">→</span></a>')

ARR = ' <span class="arr" aria-hidden="true">→</span>'
EXT = ' <span class="arr" aria-hidden="true">↗</span>'

CSS = '''<style>
.caso-tabla{width:100%;border-collapse:collapse;margin-top:36px;font-size:16px}
.caso-tabla caption{text-align:left;font-weight:600;padding-bottom:14px}
.caso-tabla th,.caso-tabla td{text-align:left;vertical-align:top;padding:16px 20px 16px 0;border-top:1px solid rgba(12,33,64,.14)}
.caso-tabla thead th{font-size:14px;font-weight:500;color:var(--bone-3);border-top:0}
.caso-tabla tbody th{font-weight:600}
.caso-tabla td a{display:inline-block;margin-right:16px;padding:3px 0;text-underline-offset:3px}
.caso-carta{border:1px solid rgba(12,33,64,.14);border-radius:14px;overflow:hidden;background:#fff}
.caso-carta img{width:100%;height:auto}
.caso-captura img{width:100%;height:auto;border:1px solid rgba(12,33,64,.14);border-radius:14px}
.caso-captura figcaption{margin-top:12px;font-size:14px;color:var(--bone-3)}
.caso-captura figcaption strong{display:block;color:var(--bone);font-weight:600}
.caso-q{margin-top:20px!important;font-size:clamp(23px,2.3vw,32px);line-height:1.35;font-weight:600;letter-spacing:-.015em;margin:0}
.caso-logo{width:132px;height:auto}
.caso-vias{display:flex;flex-wrap:wrap;gap:20px 28px}
.caso-vias p{font-size:15px;color:var(--bone-2);margin-bottom:10px}
.caso-vias>div+div{padding-left:28px;border-left:1px solid rgba(12,33,64,.18)}
.caso-fotos{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:36px}
.caso-fotos img{width:100%;height:auto;border-radius:14px}
.caso-fotos figcaption{margin-top:10px;font-size:14px;color:var(--bone-3)}
.caso-dos{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:36px}
.caso-dos .btn{margin-top:20px}
@media(max-width:760px){.caso-vias{flex-direction:column}.caso-vias>div+div{padding:20px 0 0;border-left:0;border-top:1px solid rgba(12,33,64,.18)}
.caso-dos,.caso-fotos{grid-template-columns:1fr}.caso-dos{gap:44px}
.caso-tabla thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
.caso-tabla tr{display:block;padding:16px 0;border-top:1px solid rgba(12,33,64,.14)}
.caso-tabla tbody th,.caso-tabla td{display:block;border:0;padding:2px 0}
.caso-tabla td a{padding:9px 0}}
</style>'''

JS = '''<script>
/* Clics hacia la empresa -> GA4: red_outbound_click {empresa, ubicacion, destino} */
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-red]');if(!a)return;
try{gtag('event','red_outbound_click',{empresa:a.hostname,ubicacion:a.getAttribute('data-red'),destino:a.pathname,transport_type:'beacon'})}catch(x){}});
</script>'''

CSS_X = '''<style>
.crx-num{font-size:clamp(84px,11vw,150px);line-height:.95;font-weight:700;letter-spacing:-.05em;color:#fff;margin:22px 0 6px;font-variant-numeric:tabular-nums}
.crx{margin:0}
.crx-graf{display:flex;align-items:flex-end;gap:clamp(28px,6vw,72px);padding:0 8px;min-height:400px}
.crx-col{flex:1 1 0;max-width:190px}
.crx-pila{display:flex;flex-direction:column-reverse;gap:2px;border-bottom:1px solid rgba(255,255,255,.35)}
.crx-pila i{display:block;height:32px;background:#8fa9ff}
.crx-pila i:last-child{border-radius:4px 4px 0 0}
.crx-col p{margin:14px 0 0}
.crx-col b{display:block;font-size:24px;line-height:1.2;color:#fff}
.crx-col span{font-size:15px;color:#c3cad8}
.crx figcaption{margin-top:22px;font-size:14px;color:#a3acbd}
.crx-rep{display:block;margin-top:4px;padding:10px 0;border:0;background:none;color:#fff;font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.crx.espera i{opacity:0;transform:translateY(-18px)}
.crx.anda i{animation:crx .5s cubic-bezier(.2,.8,.3,1) both;animation-delay:calc(.25s + var(--n)*.17s)}
@keyframes crx{from{opacity:0;transform:translateY(-18px)}to{opacity:1;transform:none}}
@media(max-width:760px){.crx-graf{min-height:340px}.crx-pila i{height:27px}}
@media(prefers-reduced-motion:reduce){.crx i{animation:none!important;opacity:1!important;transform:none!important}}
</style>'''

JS_X = '''<script>
/* Gráfica de crecimiento: sin JavaScript o con movimiento reducido se ve completa. */
(function(){var f=document.querySelector('[data-crx]');if(!f||!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var n=document.querySelector('[data-crx-num]'),v=+n.getAttribute('data-crx-num'),b=f.querySelector('.crx-rep'),id=0;
function anda(){clearInterval(id);f.classList.remove('espera','anda');void f.offsetWidth;f.classList.add('anda');var k=1;n.textContent=k;
id=setInterval(function(){k++;n.textContent=k;if(k>=v)clearInterval(id)},190)}
f.classList.add('espera');b.hidden=false;b.addEventListener('click',anda);
var o=new IntersectionObserver(function(e){if(e[0].isIntersecting){o.disconnect();anda()}},{threshold:.35});o.observe(f)})();
</script>'''

def cabeza(eb, h, l):
    return (f'<div class="sec-head"><div><p class="eyebrow">{eb}</p><h2 data-split="words">{h}</h2></div>'
            f'<p class="lead" data-reveal>{l}</p></div>')

def carta(l):
    t = T[l]
    return f'''<!-- 4. LA CARTA -->
<section class="sec" id="carta"><div class="wrap split">
  <a class="caso-carta" href="{C['carta']}.jpg" target="_blank" rel="noopener"><img src="{C['carta']}.webp" width="1600" height="2071" alt="{t['l_alt']}" loading="lazy" decoding="async"></a>
  <div class="stack">
    <p class="eyebrow">{t['l_eb']}</p>
    <h2 data-split="words">{t['l_h']}</h2>
    <blockquote class="caso-q">“{t['l_q']}”</blockquote>
    {f'<p class="small">{t["l_o"]}</p>' if t['l_o'] else ''}
    <p>{t['l_f']}</p>
    <div class="row"><a class="btn btn-gold" href="{C['carta']}.jpg" target="_blank" rel="noopener">{t['l_b']}{EXT}</a>
    <a class="btn btn-line" href="/recomendaciones/">{t['l_b2']}{ARR}</a></div>
  </div>
</div></section>

'''

def crecimiento(l):
    """Gráfica animada de dos extremos (inicio y hoy). No dibuja años intermedios porque no hay datos publicados."""
    t = T[l]; v = C['crecimiento']
    col = lambda n, a, b: (f'<div class="crx-col"><div class="crx-pila">' + ''.join(f'<i style="--n:{k}"></i>' for k in range(n)) +
                           f'</div><p><b>{a}</b><span>{b}</span></p></div>')
    return f'''<!-- CRECIMIENTO -->
<section class="sec navy" id="crecimiento"><div class="wrap split">
  <div class="stack">
    <p class="eyebrow">{t['x_eb']}</p>
    <h2 data-split="words">{t['x_h']}</h2>
    <p class="crx-num"><span data-crx-num="{v}">{v}</span>x</p>
    <p class="lead">{t['x_l']}</p>
    <p class="small">{t['x_n']}</p>
  </div>
  <figure class="crx" data-crx>
    <div class="crx-graf" role="img" aria-label="{t['x_alt']}">{col(1, '1x', t['x_a'])}{col(v, f'{v}x', t['x_b'])}</div>
    <figcaption>{t['x_cap']} <button type="button" class="crx-rep" hidden>{t['x_rep']}</button></figcaption>
  </figure>
</div></section>

'''

def cuerpo(l):
    t = T[l]
    filas = ''.join(f'<tr><th scope="row">{a}</th><td>{b}</td><td>' + ''.join(sale(r, x, 'tabla') for r, x in ls) + '</td></tr>' for a, b, ls in t['t'])
    img = IMG + '-sitio'
    return f'''<main id="main">

<!-- 1. HERO -->
<section class="page-hero" data-spot>
  <div class="bg" aria-hidden="true"><img src="{IMG}-principal.webp" srcset="{IMG}-principal-sm.webp 900w, {IMG}-principal.webp 1620w" sizes="100vw" alt="" loading="eager" fetchpriority="high" decoding="async" data-parallax="0.22"></div>
  <div class="spot" aria-hidden="true"></div>
  <div class="wrap">
    <nav aria-label="Breadcrumb" data-hero-fade><ol class="crumbs">
      <li><a href="{t['home']}">{t['inicio']}</a></li><li><a href="{t['casos_url']}">{t['casos']}</a></li><li><span aria-current="page">{NOMBRE}</span></li>
    </ol></nav>
    <img class="caso-logo mt-3"{f' style="width:{C["logo_ancho"]}px"' if 'logo_ancho' in C else ''} src="{IMG}-logo.webp" width="{C['logo'][0]}" height="{C['logo'][1]}" alt="{NOMBRE}" data-hero-fade>
    <p class="eyebrow mt-3" data-hero-fade>{t['eyebrow']}</p>
    <h1 class="h1" data-split="words">{t['h1']}</h1>
    <p class="lead" data-hero-fade>{t['lead'].replace('{sitio}', sale('/', NOMBRE, 'hero-texto'))}</p>
    <div class="caso-vias mt-3" data-hero-fade>
      <div><p>{t['para1']}</p>{sale('/', t['cta1'] + EXT, 'hero-boton', 'btn btn-gold')}</div>
      <div><p>{t['para2']}</p>{wa(l, SLUG + '-hero', 'btn btn-line', t['cta2'])}</div>
    </div>
    <p class="mt-2" data-hero-fade><a class="link" href="#{t.get('cta3_a', 'carta')}">{t['cta3']}</a></p>
    <div class="hero-meta" data-hero-fade>{''.join(f'<div><b>{a}</b>{b}</div>' for a, b in t['meta'])}</div>
  </div>
</section>

{crecimiento(l) if C.get('crecimiento') else ''}<!-- 2. QUIÉN ES -->
<section class="sec" id="empresa"><div class="wrap">
  {cabeza(t['q_eb'], t['q_h'], t['q_l'])}
  <div class="caso-fotos">{''.join(f'<figure><img src="{IMG}-{a}.webp" width="960" height="720" alt="{c}" loading="lazy" decoding="async"><figcaption>{b}</figcaption></figure>' for a, b, c in t['fotos'])}</div>
  <table class="caso-tabla"><caption>{t['t_cap']}</caption>
  <thead><tr>{''.join(f'<th scope="col">{x}</th>' for x in t['t_h'])}</tr></thead><tbody>{filas}</tbody></table>
  <p class="small mt-2">{t['t_n']} {t['f_n']}</p>
</div></section>

<!-- 3. EL CASO -->
<section class="sec alt" id="caso"><div class="wrap">
  {cabeza(t['c_eb'], t['c_h'], t['c_l'])}
  <div class="split top">
    <ol class="list" data-stagger>{''.join(f'<li><span class="k">{i:02d}</span><strong>{b}</strong><span>{c} <b class="small">{a}.</b></span></li>' for i, (a, b, c) in enumerate(t['c'], 1))}</ol>
    <figure class="caso-captura" data-reveal><img src="{img}-720.webp" srcset="{img}-720.webp 720w, {img}.webp 1440w" sizes="(max-width: 900px) 100vw, 50vw" width="1440" height="900" alt="{t['s_alt']}" loading="lazy" decoding="async">
      <figcaption><strong>{t['s_cap'][0]}</strong>{t['s_cap'][1]}</figcaption></figure>
  </div>
</div></section>

{carta(l) if C.get('carta') else ''}<!-- 5. GUÍA PARA PEDIR PERSONAL -->
<section class="sec navy" id="guia"><div class="wrap">
  {cabeza(t['g_eb'], t['g_h'], t['g_l'])}
  <div class="grid-3" data-stagger>{''.join(f'<article class="card"><h3>{a}</h3><p>{b}</p></article>' for a, b in t['g'])}</div>
  <div class="row mt-4" data-reveal>{sale(C['cotizar'], t['g_b'] + EXT, 'guia', 'btn btn-gold')}
  {sale(C['herramienta'], t['g_b2'] + EXT, 'guia', 'btn btn-line')}</div>
</div></section>

<!-- 6. PREGUNTAS -->
<section class="sec alt" id="preguntas"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow">{t['f_eb']}</p><h2 data-split="words">{t['f_h']}</h2></div></div>
  <div class="faq" data-stagger>{''.join(f'<div><h3>{a}</h3><p>{b}</p></div>' for a, b in t['f'])}</div>
</div></section>

<!-- 7. CIERRE -->
<section class="cta" data-spot>
  <div class="bg" aria-hidden="true"><img src="/assets/img/bg/boardroom-sm.webp" srcset="/assets/img/bg/boardroom-sm.webp 1200w, /assets/img/bg/boardroom.webp 2400w" sizes="100vw" alt="" loading="lazy" decoding="async" data-parallax="0.25"></div>
  <div class="spot" aria-hidden="true"></div>
  <div class="wrap">
    <p class="eyebrow">{t['z_eb']}</p><h2 class="mt-2" data-split="words">{t['z_h']}</h2>
    <div class="caso-dos">
      <div><h3>{t['z1'][0]}</h3><p class="lead">{t['z1'][1]}</p>{sale(C['cotizar'], t['z1'][2] + EXT, 'cierre', 'btn btn-gold')}</div>
      <div><h3>{t['z2'][0]}</h3><p class="lead">{t['z2'][1]}</p>{wa(l, SLUG + '-cierre', 'btn btn-line', t['z2'][2])}</div>
    </div>
    <p class="lead mt-4">{t['z_l']}</p>
  </div>
</section>

</main>'''

def datos(l, base):
    """Conserva Organization y Person del sitio; agrega página, artículo, empresa y migas."""
    t = T[l]; url = B + U[l]
    g = [x for x in base['@graph'] if x['@type'] in ('ProfessionalService', 'Person')]
    pid = N + '/#organization'
    g += [
      {'@type': 'WebPage', '@id': url, 'url': url, 'name': t['title'], 'description': t['desc'], 'inLanguage': {'es': 'es-MX', 'en': 'en'}[l],
       'about': {'@id': pid}, 'publisher': {'@id': B + '/#organization'}, 'breadcrumb': {'@id': url + '#migas'}, 'mainEntity': {'@id': url + '#article'}},
      {'@type': 'Article', '@id': url + '#article', 'headline': re.sub('<[^>]+>', '', t['h1']), 'description': t['desc'], 'image': f'{B}/assets/img/og/{SLUG}.jpg',
       'datePublished': FECHA, 'dateModified': FECHA, 'author': {'@id': B + '/#ramon'}, 'publisher': {'@id': B + '/#organization'},
       'about': {'@id': pid}, 'mainEntityOfPage': {'@id': url}, 'inLanguage': {'es': 'es-MX', 'en': 'en'}[l]},
      {'@type': 'Organization', '@id': pid, 'url': N + '/', 'logo': B + IMG + '-logo.webp', **C['organizacion']},
      {'@type': 'BreadcrumbList', '@id': url + '#migas', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': t['inicio'], 'item': B + t['home']},
        {'@type': 'ListItem', 'position': 2, 'name': t['casos'], 'item': B + t['casos_url']},
        {'@type': 'ListItem', 'position': 3, 'name': NOMBRE, 'item': url}]}]
    return json.dumps({'@context': 'https://schema.org', '@graph': g}, ensure_ascii=False, separators=(',', ':'))

def uno(s, patron, nuevo):
    s, n = re.subn(patron, lambda m: nuevo, s, flags=re.S)
    assert n == 1, (patron, n)
    return s

def construir(l, plantilla):
    t = T[l]; s = Path(plantilla).read_text(encoding='utf-8'); url = B + U[l]
    s = uno(s, r'<title>.*?</title>', f'<title>{t["title"]}</title>')
    s = uno(s, r'<meta name="description"[^>]*>', f'<meta name="description" content="{t["desc"]}">')
    s = uno(s, r'<link rel="canonical"[^>]*>', f'<link rel="canonical" href="{url}">')
    for h, d in (('es-MX', 'es'), ('en', 'en'), ('x-default', 'es')):
        s = uno(s, rf'<link rel="alternate" hreflang="{h}"[^>]*>', f'<link rel="alternate" hreflang="{h}" href="{B + U[d]}">')
    for p, v in (('type', 'article'), ('title', t['title'].split(' | ')[0]), ('description', t['desc']), ('url', url)):
        s = uno(s, rf'<meta property="og:{p}"[^>]*>', f'<meta property="og:{p}" content="{v}">')
    s = uno(s, r'<meta property="og:image"[^>]*>', f'<meta property="og:image" content="{B}/assets/img/og/{SLUG}.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">')
    base = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', s, re.S).group(1))
    s = uno(s, r'<script type="application/ld\+json">.*?</script>', f'<script type="application/ld+json">{datos(l, base)}</script>')
    if l == 'es':  # página de un solo idioma: fija español aunque la visita anterior haya sido en inglés
        s = uno(s, r"var q=new URLSearchParams\(location\.search\)\.get\('lang'\);l=.*?\}catch\(e\)\{\}", "l='es';localStorage.setItem('brb-lang','es')}catch(e){}")
    s = uno(s, r'<body [^>]*>', f'<body data-page="casos" data-title-{l}="{t["title"]}">')
    s = uno(s, r'<main id="main">.*?</main>', cuerpo(l))
    s = s.replace('</head>', CSS + (CSS_X if C.get('crecimiento') else '') + '\n</head>', 1).replace('</body>', JS + (JS_X if C.get('crecimiento') else '') + '\n</body>', 1)
    f = SALIDA / U[l].strip('/') / 'index.html'
    f.parent.mkdir(parents=True, exist_ok=True); f.write_text(s, encoding='utf-8')
    print(f, len(s))

if __name__ == '__main__':
    construir('es', sys.argv[2]); construir('en', sys.argv[3])
