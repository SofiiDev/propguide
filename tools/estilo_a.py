"""Aplica el estilo Nexia "A" (Bodoni Moda + Rubik, verde #1F3B33, bronce #6B5434)
a los informes de mercado y al mapa de valores. Idempotente: reemplaza el bloque si ya está.
Uso: python estilo_a.py archivo.html [archivo2.html ...]
Correrlo de nuevo después de regenerar cualquier informe con los build_*.py."""
import re, sys

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400;1,6..96,500'
         '&family=Rubik:wght@300;400;500;600&display=swap" rel="stylesheet">')

CSS = r"""
:root{--bg:#FAF9F6;--sf:#F2EFE8;--ink:#111;--mut:#5E5A54;--line:#E4E0D8;--br:#1F3B33;--brs:#E6ECE9;--gold:#6B5434;--gs:#F2ECE1;--sand:#CDBB97;--serif:'Bodoni Moda',Didot,Georgia,serif;--dk:#1F3B33}
body{background:var(--bg);font-family:Rubik,system-ui,sans-serif;font-weight:300;color:var(--ink)}
b,strong,th,h3,h4{font-weight:500}
h1,h2,.h2,.acc h2,.hero h1{font-family:var(--serif);font-weight:500;text-transform:uppercase;letter-spacing:.01em;color:var(--ink);font-optical-sizing:none;font-variation-settings:'opsz' 11;line-height:1.06}
h1{font-size:clamp(32px,4.4vw,54px)}
h2,.h2{font-size:clamp(24px,2.6vw,34px)}
.acc h2,.mvt h2{color:#fff}
.k,.mvt .k{font-weight:500;font-size:12px;letter-spacing:.16em;text-transform:uppercase}
.lead,.note,.sub{color:var(--mut)}
td.k,td .k,th.k{letter-spacing:normal;text-transform:none;font-size:inherit;font-weight:500}
a{color:var(--br)}
/* encabezado claro */
.top{background:#fff;color:var(--ink);border-bottom:1px solid var(--line)}
.top img{filter:invert(1);height:56px}
.sn a{color:var(--mut);font-weight:400}
.sn a:hover{color:var(--ink)}
.sn a[aria-current]{color:var(--ink);font-weight:500;border-color:var(--ink)}
.top .m{color:var(--mut);font-size:13px;letter-spacing:.04em}
.op{background:transparent;border:1px solid var(--line);border-radius:2px;padding:4px}
.op>a,.op>span{border-radius:2px;color:var(--ink)}
.op>a small,.op>span small{color:var(--mut)}
.op>a[aria-current]{background:var(--br);color:#fff;box-shadow:none}
.op>a[aria-current] small{color:#cfdcd6}
.op b{font-weight:500}
.ops .bz i,.bz i{color:var(--mut)}
.ops .bz a,.ops .bz span,.top .bz a{background:transparent;border:0;border-bottom:2px solid transparent;border-radius:0;color:var(--mut);font-weight:400;padding:6px 2px;min-height:36px;margin:0 8px}
.ops .bz a:hover,.top .bz a:hover{color:var(--ink)}
.ops .bz a[aria-current],.top .bz a[aria-current]{background:transparent;color:var(--ink);font-weight:500;border-color:var(--ink)}
.op a:focus-visible,.ops .bz a:focus-visible{outline-color:var(--br)}
/* botones */
.pdfb,a.pr,button.pr,.sc,.gsend{border-radius:2px;font-family:Rubik,sans-serif;font-weight:500;font-size:13px;letter-spacing:.12em;text-transform:uppercase}
.pdfb,.pdfb.dk{background:var(--br);color:#fff}
a.pr,button.pr{background:var(--br);color:#fff}a.pr:hover,button.pr:hover{background:#152A24}
.sc{border:1px solid var(--ink);color:var(--ink)}.sc:hover{border-color:var(--br);color:var(--br)}
.mvt a.pr,.mvt button.pr,.acc a.pr,.vid a.pr{background:#fff;color:var(--ink)}
.mvt .sc,.acc .sc{border:0;color:var(--sand);padding:0 6px;min-height:46px}.mvt .sc:hover{color:#fff}
.hero h1{font-size:clamp(34px,4vw,50px)}
/* bloques, tarjetas y campos */
.kp,.mapw,.med,.xc,.calc,.res,.tbox,.rk,.card,.wg div,.gb,.chk label,.gi label,.gb input[type=email]{border-radius:2px}
select,input[type=number],input[type=search]{border-radius:2px;font-family:Rubik,sans-serif;border-color:#CFC9BE}
.kp{background:var(--line)}
.kp div{background:#fff}
.kp b{font-family:var(--serif);font-weight:500;font-optical-sizing:none;font-variation-settings:'opsz' 11;letter-spacing:0}
.mapw,.xc,.res,.tbox{background:#fff}
.xc h3{background:var(--br);font-family:Rubik,sans-serif;font-weight:500;font-size:13px;letter-spacing:.14em;text-transform:uppercase}
.xc h3 span{color:#cfdcd6;letter-spacing:.04em;text-transform:none}
.xl h4{font-size:12px;letter-spacing:.14em;text-transform:uppercase}
.res .big{font-family:var(--serif);font-weight:500;font-optical-sizing:none;font-variation-settings:'opsz' 11;color:var(--gold)}
.chk label{background:#fff}
th{font-weight:500;letter-spacing:.06em;text-transform:uppercase;font-size:12px}
.wg h3,.ft h3{font-weight:500}
.ft i{font-family:var(--serif);font-weight:500;font-size:20px;color:var(--gold)}
.who{background:var(--sf)}
.foot{background:var(--sf);color:var(--mut)}.foot b{color:var(--ink)}
/* bloques oscuros en verde profundo */
.mvt,.vid,.acc,.contacto{background:var(--dk)}
.contacto,.mvt,.vid,.acc{color:#fff}
.acc .pz{background:rgba(255,255,255,.08);border-radius:2px}
.vid video,.mvt .th{border-radius:2px}
.cp .av{border-color:var(--sand)}
.band.foot{background:var(--sf);color:var(--mut)}
.band.foot b{color:var(--ink)}
.faq summary{font-weight:500}
.gb h3{font-family:var(--serif);font-weight:500;text-transform:uppercase;color:var(--ink);font-optical-sizing:none;font-variation-settings:'opsz' 11}
/* contraste (WCAG AA): bordes de campos y botones a 3:1, textos secundarios a 4.5:1, foco visible */
:root{--ctl:#8A847A}
select,input[type=number],input[type=search],input[type=email],input[type=text],textarea,.chk label,.gi label,.gb input[type=email]{border-color:var(--ctl)}
.c.na{color:var(--mut)}
::placeholder{color:#6F6A63;opacity:1}
a:focus-visible,button:focus-visible,select:focus-visible,input:focus-visible,summary:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--br);outline-offset:2px}
.contacto a:focus-visible,.contacto button:focus-visible,.mvt a:focus-visible,.mvt button:focus-visible{outline-color:#fff}
"""

def aplicar(path):
    s = open(path, encoding='utf-8').read()
    s = re.sub(r'<!--A-FONTS-->.*?<!--/A-FONTS-->', '', s, flags=re.S)
    s = re.sub(r'<style id="nexia-a">.*?</style>', '', s, flags=re.S)
    bloque = f'<!--A-FONTS-->{FONTS}<!--/A-FONTS--><style id="nexia-a">{CSS}</style>'
    i = s.index('</head>')
    s = s[:i] + bloque + s[i:]
    open(path, 'w', encoding='utf-8', newline='').write(s)
    print('ok', path)

if __name__ == '__main__':
    for p in sys.argv[1:]:
        aplicar(p)
