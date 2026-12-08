import numpy as np, sys, json, math
from PIL import Image
def hash3(i, seed):
    d = i[...,0]*127.1 + i[...,1]*311.7 + i[...,2]*74.7 + seed*17.13
    return np.modf(np.abs(np.sin(d)*43758.5453))[0]
def vnoise(p, seed=0):
    i = np.floor(p); f = p - i; u = f*f*(3-2*f)
    acc = 0
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1):
                o = np.array([dx,dy,dz],float)
                w = (u[...,0] if dx else 1-u[...,0])*(u[...,1] if dy else 1-u[...,1])*(u[...,2] if dz else 1-u[...,2])
                acc = acc + w*hash3(i+o, seed)
    return acc
def fbm(p, oct=6, seed=0, lac=2.03, gain=0.5):
    a, s, tot = 0.5, 0, 0
    for k in range(oct):
        s = s + a*vnoise(p, seed+k*7.7); tot += a; p = p*lac + 13.7; a *= gain
    return s/tot
def ridged(p, oct=5, seed=0):
    a, s, tot = 0.5, 0, 0
    for k in range(oct):
        n = 1-np.abs(2*vnoise(p, seed+k*3.3)-1); s = s + a*n*n; tot += a; p = p*2.1+5.1; a *= 0.5
    return s/tot
def warp(p, amt, seed):
    q = np.stack([fbm(p+0.0,4,seed+1), fbm(p+5.2,4,seed+2), fbm(p+9.1,4,seed+3)],-1)
    return p + amt*(q-0.5)*2
def smooth(a,b,x):
    t = np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def col(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)/255
def ramp(t, stops):
    t = np.clip(t,0,1); out = np.zeros(t.shape+(3,))
    xs = [s[0] for s in stops]; cs = [col(s[1]) for s in stops]
    for c in range(3): out[...,c] = np.interp(t, xs, [cc[c] for cc in cs])
    return out
def rot(v, tilt, spin):
    ct, st = math.cos(tilt), math.sin(tilt); cs, ss = math.cos(spin), math.sin(spin)
    x,y,z = v[...,0], v[...,1], v[...,2]
    x1 = x*ct - y*st; y1 = x*st + y*ct; z1 = z
    x2 = x1*cs + z1*ss; z2 = -x1*ss + z1*cs
    return np.stack([x2,y1,z2],-1)

def render(spec, N, L, out, W=None):
    W = W or N; R = 0.86            # disk radius as fraction of half-height
    ys, xs = np.mgrid[0:N, 0:W]
    x = (xs - W/2 + 0.5)/(N/2)/R; y = -(ys - N/2 + 0.5)/(N/2)/R
    r2 = x*x + y*y; inside = r2 < 1.0
    z = np.sqrt(np.clip(1-r2,0,1)); n = np.stack([x,y,z],-1)
    L = np.array(L,float); L /= np.linalg.norm(L)
    b = rot(n, spec.get('tilt',0.3), spec.get('spin',0.0))
    kind = spec['kind']; sd = spec.get('seed',1)
    rgb = np.zeros(n.shape); h = np.zeros(x.shape); spec_mask = np.zeros(x.shape); clouds = np.zeros(x.shape)
    m = inside
    bm = b[m]
    if kind == 'rock':
        hh = fbm(bm*3.2, 7, sd)*0.9
        rng = np.random.default_rng(sd)
        for k in range(int(spec.get('craters',40))):
            c = rng.normal(size=3); c /= np.linalg.norm(c); rk = rng.uniform(0.04,0.22)*(0.5 if k>12 else 1)
            d = np.arccos(np.clip(bm@c,-1,1))
            bowl = np.where(d<rk, -(1-(d/rk)**2)*0.6, 0); rim = 0.35*np.exp(-((d-rk)/(0.22*rk))**2)
            hh = hh + (bowl+rim)*rk*2.2
        h[m] = hh
        t = fbm(bm*1.6, 4, sd+40)*0.6 + hh*0.8
        rgb[m] = ramp(t, spec['ramp'])
    elif kind == 'mars':
        wq = warp(bm*2.6, 0.7, sd)
        alb = fbm(wq, 8, sd+5)
        alb = np.clip((alb-0.5)*1.6+0.5 + 0.12*(fbm(bm*14,5,sd+30)-0.5),0,1)
        rgb[m] = ramp(alb, spec['ramp'])
        cap = smooth(0.80, 0.9, np.abs(bm[:,1]) + 0.06*(fbm(bm*6,3,sd+9)-0.5))
        rgb[m] = rgb[m]*(1-cap[:,None]) + col('#f4ebe2')*cap[:,None]
        hh = fbm(bm*7, 7, sd+11)*0.5 + 0.25*(1-alb)
        rng = np.random.default_rng(sd)
        for k in range(30):
            c = rng.normal(size=3); c /= np.linalg.norm(c); rk = rng.uniform(0.02,0.09)
            d = np.arccos(np.clip(bm@c,-1,1))
            hh = hh + (np.where(d<rk, -(1-(d/rk)**2)*0.6, 0) + 0.35*np.exp(-((d-rk)/(0.22*rk))**2))*rk*2
        h[m] = hh
    elif kind == 'gas':
        wq = warp(bm*np.array([1.4,1.0,1.4]), 0.35, sd)
        lat = bm[:,1]
        turb = fbm(wq*np.array([2.5,9,2.5]), 6, sd+3)
        t = 0.5 + 0.5*np.sin(lat*spec.get('bands',11) + (turb-0.5)*4.2)
        t = t*0.75 + 0.25*fbm(bm*np.array([3,22,3]), 5, sd+8)
        rgb[m] = ramp(t, spec['ramp'])
        if spec.get('storm'):
            sc = np.array(spec['storm']); sc /= np.linalg.norm(sc)
            d = bm - sc; e = np.sqrt((d[:,0]/0.22)**2 + (d[:,1]/0.11)**2 + (d[:,2]/0.22)**2)
            sw = np.exp(-e**2*1.6)*(0.7+0.3*np.sin(e*9 + turb*6))
            rgb[m] = rgb[m]*(1-sw[:,None]*0.85) + col(spec['stormc'])*sw[:,None]*0.85
    elif kind == 'ocean':
        wq = warp(bm*1.7, 0.55, sd)
        land = fbm(wq, 7, sd+2)
        lm = smooth(0.53, 0.56, land)
        ocean = ramp(smooth(0.2,0.55,land), [(0,'#06283a'),(1,'#0f5a6e')])
        ground = ramp((land-0.53)*4 + 0.15*fbm(bm*8,4,sd+6), spec['land'])
        rgb[m] = ocean*(1-lm[:,None]) + ground*lm[:,None]
        ice = smooth(0.84,0.95,np.abs(bm[:,1]) + 0.08*(fbm(bm*5,4,sd+12)-0.5))
        rgb[m] = rgb[m]*(1-ice[:,None]) + col('#eef4f6')*ice[:,None]
        spec_mask[m] = (1-lm)*(1-ice)
        cq = warp(rot(bm,0.0,0.7)*np.array([2.2,3.2,2.2]), 0.9, sd+20)
        clouds[m] = smooth(0.44, 0.74, fbm(cq, 7, sd+21))*0.9
        h[m] = smooth(0.53,0.7,land)*fbm(bm*9,5,sd+7)*0.35
    elif kind == 'ice':
        cr = ridged(bm*3.0, 6, sd)
        base = fbm(bm*2.0, 5, sd+4)
        rgb[m] = ramp(base, spec['ramp'])
        lines = smooth(0.62, 0.86, cr)
        rgb[m] = rgb[m]*(1-lines[:,None]*0.6) + col('#7a4a3a')*lines[:,None]*0.6
        h[m] = cr*0.25
    # bump-mapped normal
    gy, gx = np.gradient(h)
    k = spec.get('bump', 6.0)
    nb = n.copy(); nb[...,0] -= gx*k; nb[...,1] += gy*k
    nb /= np.linalg.norm(nb,axis=-1,keepdims=True)
    ndl = (nb*L).sum(-1); ndl0 = (n*L).sum(-1)
    term = smooth(-0.12, 0.28, ndl0)
    diff = np.clip(ndl,0,1)**0.95 * term
    lit = 0.025 + 0.975*diff
    color = rgb*lit[...,None]
    # ocean specular
    if spec_mask.any():
        Rv = 2*ndl0[...,None]*n - L; sp = np.clip(Rv[...,2],0,1)**40 * term
        color += (sp*spec_mask*0.55)[...,None]*col('#fff2dc')
    # clouds with their own lighting
    if clouds.any():
        cl = np.clip(ndl0,0,1)**0.9*term
        color = color*(1-clouds[...,None]) + (col('#f6f1ea')*(0.03+0.97*cl)[...,None])*clouds[...,None]
    # atmosphere rim (inside the disk)
    atm = col(spec.get('atm','#ffb38a'))
    rim = (1-z)**2.6 * smooth(-0.35, 0.55, ndl0)
    color += (rim*spec.get('atmk',0.55))[...,None]*atm
    # outer halo
    rr = np.sqrt(r2); halo = np.exp(-np.clip(rr-1,0,None)*spec.get('halo',22)) * (rr>=1)
    lit_side = smooth(-0.4, 0.6, (np.stack([x/np.maximum(rr,1e-6), y/np.maximum(rr,1e-6), np.zeros_like(x)],-1)*L).sum(-1))
    halo_a = halo*lit_side*spec.get('halok',0.55)
    edge = np.clip((1-rr)*N*R/2+0.5,0,1)
    a = np.clip(edge + halo_a*(1-edge),0,1)
    cfinal = np.where(inside[...,None], color, atm[None,None,:]*np.ones_like(color)*lit_side[...,None])
    img = np.dstack([np.clip(cfinal,0,1)**(1/1.05), a])
    if spec.get('ring'):
        img = add_ring(img, spec, N, W, R, x, y, z, inside, L)
    Image.fromarray((img*255).astype(np.uint8)).save(out, optimize=True)

def add_ring(img, spec, N, W, R, x, y, z, inside, L):
    tilt = spec['ring']['tilt']; nr = np.array([0, math.cos(tilt), math.sin(tilt)])
    rot2 = spec['ring'].get('roll', -0.28); cr, sr = math.cos(rot2), math.sin(rot2)
    nr = np.array([nr[0]*cr - nr[1]*sr, nr[0]*sr + nr[1]*cr, nr[2]])
    zr = -(nr[0]*x + nr[1]*y)/nr[2]
    P = np.stack([x,y,zr],-1); rad = np.linalg.norm(P,axis=-1)
    r0, r1 = spec['ring']['r']
    t = (rad-r0)/(r1-r0); on = (t>0)&(t<1)
    rng = np.random.default_rng(3)
    prof = np.interp(t, np.linspace(0,1,64), np.clip(rng.uniform(0.2,1,64)*np.r_[np.linspace(0.3,1,20),np.ones(30),np.linspace(1,0.2,14)],0,1))
    gap = (np.abs(t-0.62)<0.035)
    dens = prof*(~gap)*0.85
    rc = ramp(t, [(0,'#7a5a3c'),(0.4,'#e8cfa4'),(0.7,'#d9b384'),(1,'#8a6a4a')])
    # planet shadow on ring: ray from P toward L hits unit sphere?
    tc = (P*L).sum(-1); d2 = (P*P).sum(-1) - tc**2
    shadow = (tc<0)&(d2<1)
    light = 0.35 + 0.65*np.abs((nr*L).sum())
    rcol = rc*np.where(shadow,0.08,light)[...,None]
    front = on & (~inside | (zr > z))
    behind = on & inside & (zr <= z)
    ra = dens*front
    base = img.copy()
    out = base.copy()
    out[...,:3] = base[...,:3]*(1-ra[...,None]) + rcol*ra[...,None]
    out[...,3] = np.clip(base[...,3] + ra*(1-base[...,3]),0,1)
    return out

if __name__ == '__main__':
    specs = json.load(open('specs.json'))
    want = sys.argv[1:] or list(specs)
    for k in want:
        s = specs[k]
        render(s, s.get('N',512), s['L'], f'{k}.png', s.get('W'))
        print('done', k, flush=True)
