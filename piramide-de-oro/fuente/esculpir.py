"""Esculpe los dos colosos sentados (faraón y reina) con campos de distancia → malla. Uso: python3 esculpir.py ../sitio
Unidades: metros sobre una figura de ~10 m. Requiere numpy, scikit-image y fast-simplification."""
import sys, numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
P = 0.045
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def figura(reina):
    X = np.arange(-2.3, 0.0001 + P, P); Y = np.arange(-.15, 11.6, P); Z = np.arange(-2.5, 3.3, P)
    x, y, z = np.meshgrid(X, Y, Z, indexing='ij', sparse=True); x = np.abs(x)
    def L(*v): return np.sqrt(sum(a * a for a in v))
    def eli(c, r):
        a = [(x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]]; k = L(*a); return (k - 1) * min(r)
    def caja(c, h, r=.05):
        q = [np.abs(x - c[0]) - h[0] + r, np.abs(y - c[1]) - h[1] + r, np.abs(z - c[2]) - h[2] + r]
        return L(*[np.maximum(a, 0) for a in q]) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
    def cono(a, b, r1, r2, sx=1, sz=1):
        a, b = np.array(a, float), np.array(b, float); d = b - a
        px, py, pz = x - a[0], y - a[1], z - a[2]; t = np.clip((px * d[0] + py * d[1] + pz * d[2]) / d.dot(d), 0, 1)
        return (L((px - t * d[0]) / sx, py - t * d[1], (pz - t * d[2]) / sz) - (r1 + (r2 - r1) * t)) * min(sx, sz, 1)
    f = .86 if reina else 1.
    # piernas, rodillas y pies
    c = cono((.48, .35, 1.5), (.52, 2.75, 1.42), .26, .40 * (.92 if reina else 1)); c = smin(c, eli((.5, 1.85, 1.26), (.36, .75, .38)), .2)
    c = smin(c, cono((.48, .22, 1.35), (.52, .16, 2.35), .24, .17, 1.15), .12)
    for i in range(5): c = smin(c, eli((.33 + i * .088, .13, 2.45 - i * .05), (.05, .07, .13)), .03)
    c = smin(c, cono((.5, 2.95, 1.35), (.5, 3.1, -.55), .46, .6), .2)
    # torso
    t = eli((0, 3.35, -.6), (1.0, .7, .75)); t = smin(t, cono((0, 3.3, -.62), (0, 4.6, -.66), .72 * f, .66 * f, 1.12, .82), .3)
    t = smin(t, eli((0, 5.5, -.68), (1.12 * f, 1.05, .66)), .35); t = smin(t, eli((.45, 5.65, -.22), (.46, .36, .3 if not reina else .24)), .2)
    if reina: t = smin(t, eli((.42, 5.42, -.12), (.32, .34, .36)), .14)
    t = smin(t, cono((0, 6.25, -.7), (1.12 * f, 6.02, -.7), .34, .36), .25)
    # brazos: manos sobre los muslos
    a = cono((1.3 * f, 5.95, -.7), (1.36 * f, 4.35, -.55), .36 * f, .28 * f); a = smin(a, eli((1.33 * f, 5.95, -.7), (.42 * f, .44, .42)), .15)
    a = smin(a, cono((1.36 * f, 4.3, -.55), (.72, 3.68, .75), .28 * f, .19 * f), .12); a = smin(a, eli((.62, 3.62, 1.05), (.25, .12, .4)), .1)
    for i in range(4): a = smin(a, cono((.46 + i * .105, 3.6, 1.25), (.45 + i * .105, 3.5, 1.68 - abs(i - 1.4) * .05), .058, .048), .025)
    c = smin(c, smin(t, a, .1), .12)
    # faldellín plisado / vestido
    k = smax(caja((0, 2.95, .35), (1.02, .62, 1.15), .4), -(y - 2.35), .05)
    if reina: k = np.minimum(k, smax(cono((0, .75, 1.38), (0, 2.85, 1.3), .72, .86, 1.15, .72), .62 - y, .04) + .012 * np.cos(x * 34))
    else:
        k = smax(k, .0 - 0 * y - 9, .1) + .016 * np.cos((x + z * .15) * 38); k = np.minimum(k, caja((0, 2.6, 1.62), (.24, .72, .12), .06) + .012 * np.cos(y * 22))
    c = smin(c, k, .05); c = smin(c, smax(cono((0, 3.95, -.62), (0, 4.12, -.62), .8 * f, .8 * f, 1.16, .88), np.abs(y - 4.02) - .1, .03), .03)
    # collar usej con bandas
    r = L(x, (y - 6.55) * .95, (z + .62) * .5); col = np.maximum(smin(t, a, .1) - .055 - .018 * np.cos(r * 34), r - .98); c = smin(c, col, .02)
    # cabeza
    H = 7.45; c = smin(c, cono((0, 6.2, -.66), (0, 7.0, -.55), .36 * f, .33 * f), .14)
    q = eli((0, H + .16, -.52), (.60, .72, .68)); q = smin(q, eli((0, H - .3, -.3), (.44, .42, .45)), .25); q = smin(q, eli((0, H - .58, -.02), (.17, .13, .14)), .14)
    q = smin(q, eli((.3, H - .1, -.05), (.19, .16, .14)), .16)                                       # pómulos
    q = smin(q, cono((0, H + .16, .09), (0, H - .14, .26), .055, .085), .07); q = smin(q, eli((.075, H - .165, .19), (.06, .05, .07)), .04)  # nariz
    q = smax(q, -eli((.235, H + .1, .2), (.17, .105, .14)), .07); q = smin(q, eli((.235, H + .085, .055), (.125, .07, .075)), .015)       # ojos
    q = smin(q, cono((.115, H + .13, .115), (.25, H + .165, .1), .02, .022), .015); q = smin(q, cono((.25, H + .165, .1), (.47, H + .1, -.08), .022, .016), .015)
    q = smin(q, cono((.1, H + .26, .125), (.42, H + .27, -.0), .028, .022), .03)                      # cejas
    q = smin(q, eli((.06, H - .325, .13), (.12, .038, .07)), .025); q = smin(q, eli((0, H - .4, .12), (.12, .046, .07)), .025); q = smax(q, -eli((0, H - .36, .21), (.19, .012, .08)), .015)
    q = smin(q, eli((.6, H + .03, -.4), (.055, .17, .11)), .03)                                      # orejas
    c = smin(c, q, .06)
    if reina:
        pel = smax(eli((0, H + .1, -.68), (.86, .95, .74)), -eli((0, H - .12, .12), (.53, .74, .62)), .06)
        pel = smin(pel, cono((.68, H, -.52), (.6, 5.75, -.2), .25, .22, 1, .9), .1); pel = smin(pel, cono((0, H, -1.0), (0, 5.4, -1.12), .6, .55, 1.1, .5), .15)
        pel = pel + .017 * np.cos(y * 40) * (y < H + .5) + .008 * np.cos(np.arctan2(z + .6, x) * 40)
        c = np.minimum(c, pel); c = np.minimum(c, smax(eli((0, H + .1, -.66), (.9, .99, .80)), np.abs(y - H - .52 - .1 * (-.6 - z)) - .06, .02))
        co = smax(L(x, z + .68) - .5 - .03 * (y - 8.4), np.abs(y - 8.55) - .24, .04); c = np.minimum(c, co)
        c = np.minimum(c, smax(L(x, y - 9.5) - .62, np.abs(z + .62) - .12, .06))                      # disco
        pl = smax(L((x - .30) / .36, (y - 9.85) / 1.45) - 1, -1. - 0 * y, .1) * .33; c = np.minimum(c, smax(pl + .012 * np.cos((y - x * .8) * 34), np.abs(z + .82) - .1, .03))
        cu = np.abs(L((x - .0) / 1.02, (y - 9.45) / 1.05) - 1) * .95 - .1 * np.clip((10.4 - y) / 1.2, .25, 1); c = np.minimum(c, smax(cu, np.maximum(np.abs(z + .66) - .1, y - 10.3), .04)) # cuernos
    else:
        # nemes con rayas
        n = eli((0, H + .24, -.62), (.80, .78, .80)); al = smax(cono((.62, H + .1, -.66), (.98, 6.55, -.62), .28, .36, 1, .62), 6.42 - y, .05); n = smin(n, al, .2)
        n = smin(n, smax(cono((.56, 6.7, -.35), (.5, 5.75, -.08), .27, .22, 1, .5), 5.62 - y, .03), .1); n = smin(n, cono((0, H, -1.1), (0, 5.7, -1.25), .5, .22), .2)
        n = smax(n, -eli((0, H - .22, .15), (.555, .72, .64)), .04); n = n + .02 * np.cos((y + x * .55) * 30)
        c = np.minimum(c, n); c = np.minimum(c, smax(eli((0, H + .24, -.62), (.84, .82, .85)), np.abs(y - H - .47 - .12 * (-.6 - z)) - .06, .02))
        c = smin(c, cono((0, H - .68, .0), (0, H - 1.42, .14), .1, .15), .03)                            # barba
        co = cono((0, 8.2, -.66), (0, 9.2, -.72), .62, .74); co = smax(co, y - 9.15, .04); c = np.minimum(c, co)
        c = np.minimum(c, smin(cono((0, 8.8, -.7), (0, 10.4, -.86), .56, .3), eli((0, 10.72, -.88), (.25, .3, .25)), .2)); c = np.minimum(c, smax(caja((0, 9.5, -1.35), (.24, 1.0, .1), .05), -9 - 0 * y, .1))
    # ureo
    u = cono((0, 8.02, .06), (0, 8.36, .22), .07, .1); u = smin(u, cono((0, 8.36, .22), (0, 8.5, .3), .1, .06), .04); c = np.minimum(c, u)
    # trono, respaldo y base
    tr = caja((0, 1.32, -.75), (1.42, 1.33, 1.42), .05); tr = np.maximum(tr, -(caja((1.45, 1.3, -.75), (.06, 1.05, 1.15), .01)))
    tr = np.minimum(tr, caja((1.42, 1.3, -.75), (.03, .82, .9), .02) + .03 * (np.cos(y * 12) > .55)); tr = np.minimum(tr, caja((0, 3.6, -1.95), (1.42, 1.25, .2), .06))
    tr = np.minimum(tr, caja((0, 4.6, -1.72), (.46, 3.6 if not reina else 3.2, .3), .05)); tr = np.minimum(tr, caja((0, -.0, .2), (1.72, .16, 2.75), .03))
    c = smin(np.broadcast_to(c, np.broadcast_shapes(x.shape, y.shape, z.shape)), tr, .03).astype(np.float32)
    full = np.concatenate([c, c[-3::-1]], 0)  # espejo: el último plano muestreado es x=+P
    v, t_, _, _ = marching_cubes(full, 0, spacing=(P, P, P)); v += [-2.3, -.15, -2.5]; v[:, 0] -= (v[:, 0].min() + v[:, 0].max()) / 2
    v, t_ = fs.simplify(v.astype(np.float32), t_[:, ::-1].astype(np.int32), target_count=46000, agg=3)
    # oclusión: cuánto espacio libre hay frente a cada vértice
    n = np.zeros_like(v); fn = np.cross(v[t_[:, 1]] - v[t_[:, 0]], v[t_[:, 2]] - v[t_[:, 0]])
    for i in range(3): np.add.at(n, t_[:, i], fn)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    def campo(p):
        i = np.round((np.stack([-np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - [-2.3, -.15, -2.5]) / P).astype(int)
        return c[tuple(np.clip(i, 0, np.array(c.shape) - 1).T)]
    if (campo(v + n * .15)).mean() < 0: n = -n
    oc = sum(np.clip(d - campo(v + n * d), 0, d) / d * w for d, w in ((.08, .3), (.18, .35), (.4, .3), (.9, .25)))
    return v, t_, (np.clip(1 - oc, .08, 1) * 255).astype('u1')
for nom, r in (('faraon', 0), ('reina', 1)):
    v, t, oc = figura(r); vol = np.einsum('ij,ij->i', v[t[:, 0]], np.cross(v[t[:, 1]], v[t[:, 2]])).sum()
    if vol < 0: t = t[:, ::-1]
    lo, hi = v.min(0), v.max(0); q = np.round((v - lo) / (hi - lo) * 65535).astype('<u2')
    assert len(v) < 65536
    with open(f'{sys.argv[1]}/{nom}.bin', 'wb') as f:
        f.write(np.array([len(v), t.size], '<u4').tobytes() + np.concatenate([lo, hi - lo]).astype('<f4').tobytes() + q.tobytes() + t.astype('<u2').tobytes() + oc.tobytes())
    print(nom, len(v), len(t), lo, hi)
