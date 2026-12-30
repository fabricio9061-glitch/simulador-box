import random,io,base64
from PIL import Image
def uri(im,k=3):
    im=im.resize((im.width*k,im.height*k),0);b=io.BytesIO();im.save(b,'PNG');return 'url(data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()+')'
def h(c):return tuple(int(c[i:i+2],16) for i in(1,3,5))
def noise(base,spots,w=32,ht=32,seed=3,n=40):
    r=random.Random(seed);im=Image.new('RGB',(w,ht),h(base))
    for _ in range(n):
        c=h(r.choice(spots));x,y,l=r.randrange(w),r.randrange(ht),r.choice([1,1,2,3,4])
        for i in range(l):im.putpixel(((x+i)%w,y),c)
    return im
def stone(base,lo,hi,spots,seed=5):
    im=noise(base,spots,36,24,seed,46)
    for row in range(2):
        y0=row*12
        for x in range(36):
            im.putpixel((x,y0+11),h(lo));im.putpixel((x,y0),h(hi))
        for k in range(2):
            x=(k*18+row*9)%36
            for y in range(11):im.putpixel((x,y0+y),h(lo));im.putpixel(((x+1)%36,y0+y),h(hi))
    return im
def css(n,v,extra):
    g=v
    s=":root{"+";".join(f"--{k}:{x}" for k,x in g['vars'].items())+"}\n"
    s+=f"""
.dk{{text-shadow:{g['tsh']};color:{g['tabink']}}}
.dk::after{{background:{g['tab']}}}
.dk[aria-selected=true]{{color:var(--acc-ink);--edge:{g['seledge']}}}
.dk[aria-selected=true]::after{{background:{g['tabsel']}}}
.dk img{{filter:{g['imgout']}}}
.toolbar:not(.open):not(.down) .base{{background:{g['foot']}}}
.grab i{{background:{g['grab']}}}
.names{{background:{g['cell']};box-shadow:none}}.names[aria-pressed=true]{{border-color:{g['seledge']}}}
.tile{{background:{g['cell']};box-shadow:{g['cellsh']}}}.tile:hover{{background:{g['cellhov']}}}
.tile[aria-pressed=true]{{background:{g['cellhov']};box-shadow:inset 0 0 0 2px {g['seledge']}}}
.tall .tile span,.sbox small{{color:var(--mute)}}.search{{background:{g['cell']}}}
.cbt button{{background:{g['glassbtn']}}}.cbt button:hover{{background:var(--w3)}}
.plate,.cback{{text-shadow:{g['tsh']};color:{g['tabink']}}}.panel .plate .psub,.plate .pen{{color:{g['platesub']}}}
.plate::before,.plate::after{{background:{g['nail']};box-shadow:none}}
.jar i{{background:{g['jar']}}}
.ccap.about,.cfeel{{background:{g['inset']}}}
.spd[aria-pressed=true]{{box-shadow:inset 0 -3px 0 {g['seledge']}}}
.sbox{{color:{g['tabink']}}}
"""+extra
    open(f'{n}.css','w').write(s)
out=lambda c:f"drop-shadow(1px 0 {c}) drop-shadow(-1px 0 {c}) drop-shadow(0 1px {c}) drop-shadow(0 -1px {c})"
open('madera.css','w').write('/* */')
# 1 Noche: liso, borde fino dorado, redondeado
R='inset(0 round 9px)'
css('noche',dict(vars={'glass':'#14161f','glass-solid':'#14161f','line':'rgba(226,190,120,.24)','ink':'#f4efe2','mute':'#a9a798','acc':'#e6bd6a','acc-ink':'#1d1606','acc-soft':'rgba(230,189,106,.2)','soft':'rgba(255,255,255,.06)','soft2':'rgba(255,255,255,.13)','r':'12px','w1':'#c79a4c','w2':'#3a3d4c','w3':'#2a2d3b','w4':'#c79a4c','w5':'#e6bd6a','cream':'#f4efe2','plank':'#1b1e2a','frame':'0 6px 18px rgba(0,0,0,.45)','nick':R,'sign':'inset(0 round 11px)'},
 tsh='none',tabink='#f4efe2',tab='#14161f',tabsel='linear-gradient(#f1cf86,#dba94e)',seledge='#fbe3ac',imgout=out('#07080c'),foot='transparent',grab='#e6bd6a',cell='#232635',cellsh='none',cellhov='#343849',glassbtn='rgba(20,22,31,.86)',platesub='#c9c4b2',nail='transparent',jar='#0b0c12',inset='rgba(255,255,255,.05)'),"""
.glass,.tip{border-width:1.5px}.dk::after{inset:1.5px;clip-path:inset(0 round 9.5px)}.dock{gap:6px}
.base{border-top:1.5px solid var(--w4);box-shadow:none}.toolbar:not(.open):not(.down) .base{border:0}.grab i{box-shadow:none;border-radius:3px}
.tile,.names,.shut{border:0;border-radius:9px}.tile[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--acc);border-radius:9px}
.ends,.pack+.pack{border-color:#3a3d4c}
.sbox{border:1.5px solid var(--w4);border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.45)}
.speed,.speeds{border-radius:8px}.spd{border-radius:7px}.spd[aria-pressed=true]{box-shadow:none}
.tip{border-radius:12px}.panel.scened{border-radius:12px}.cscene{border-bottom-width:1.5px}
.plate{box-shadow:none;background:linear-gradient(#262a39,#1b1e2a)}.bub{border-radius:9px}.cbt button,.st,.cdoors button,.ccap.about{border-radius:8px!important}.st{border-width:1.5px}.jar i{border-radius:8px}
""")
# 2 Pergamino
pap=uri(noise('#ecdcb6',['#e4d1a5','#f3e6c6','#e0cb9c'],n=60));pap2=uri(noise('#dcc593',['#d1b880','#e6d3a6','#cdb278'],seed=8,n=60))
css('pergamino',dict(vars={'glass':pap,'glass-solid':pap,'line':'rgba(92,58,24,.38)','ink':'#36220f','mute':'#6d5030','acc':'#9c3a22','acc-ink':'#fff3da','acc-soft':'rgba(156,58,34,.18)','soft':'rgba(110,70,25,.12)','soft2':'rgba(110,70,25,.24)','w1':'#5b3a1c','w2':'#a98755','w3':'#cbb07b','w4':'#b08a4f','w5':'#fbf1d6','cream':'#fbf3dc','plank':pap2,'frame':'0 0 0 3px #5b3a1c,inset 0 0 0 1px #8d6a3a,0 5px 0 rgba(0,0,0,.28)'},
 tsh='none',tabink='#36220f',tab=f'linear-gradient(#fbf1d6 0 3px,transparent 3px),linear-gradient(transparent calc(100% - 3px),#b99a63 0),{pap}',tabsel='linear-gradient(#cf6a4a 0 3px,transparent 3px),linear-gradient(transparent calc(100% - 3px),#6f2413 0),#9c3a22',seledge='#5a1a0c',imgout=out('#4a2e14'),foot='#b99a63',grab='#7a5228',cell='#c9ae78',cellsh='inset 0 3px 0 #b0935c',cellhov='#e0c891',glassbtn='rgba(244,231,197,.94)',platesub='#5f4324',nail='#8d6a3a',jar='#8a6b40',inset='rgba(110,70,25,.13)'),"""
.panel .act,.act{color:#9c3a22}#fps b{color:#3f7a24!important}.jar.warn b,.jar.warn small{color:#a3410f}.jar.warn i{border-color:#c4511a}
.names img,.cdoors .pix,.st img,.ccap .pix,.wx .pix{filter:drop-shadow(1px 0 #4a2e14) drop-shadow(-1px 0 #4a2e14) drop-shadow(0 1px #4a2e14) drop-shadow(0 -1px #4a2e14)}
.panel .bub{background:#fffaf0}.sarr,.grab{text-shadow:none;color:#36220f}
.fchip{color:#36220f}.fchip[aria-selected=true]{color:#fff3da}:root{color-scheme:light}
""")
# 3 Piedra
st=uri(stone('#565c66','#3b4049','#6b727d',['#4e545e','#616873','#4a5059']))
stsel=uri(stone('#3f8f86','#2a6660','#63b8ac',['#398379','#4a9d93']))
css('piedra',dict(vars={'glass':'#2a2e36','glass-solid':'#2a2e36','line':'rgba(200,214,232,.2)','ink':'#eef2f6','mute':'#aab3bf','acc':'#6fd6c6','acc-ink':'#06201d','acc-soft':'rgba(111,214,198,.2)','soft':'rgba(210,225,245,.08)','soft2':'rgba(210,225,245,.17)','w1':'#1b1e24','w2':'#3b4049','w3':'#565c66','w4':'#6b727d','w5':'#8b939f','cream':'#eef2f6','plank':st,'frame':'0 0 0 3px #1b1e24,inset 0 0 0 2px #1b1e24,0 5px 0 rgba(0,0,0,.3)'},
 tsh='0 1px 0 #15171c,0 0 3px #15171c',tabink='#f4f7fa',tab=f'linear-gradient(#8b939f 0 3px,transparent 3px),linear-gradient(transparent calc(100% - 3px),#33383f 0),{st}',tabsel='linear-gradient(#b5f3e8 0 3px,transparent 3px),linear-gradient(transparent calc(100% - 3px),#3b9d8f 0),#6fd6c6',seledge='#1d5a52',imgout=out('#15171c'),foot='#3b4049',grab='#aab3bf',cell='#383d47',cellsh='inset 0 3px 0 #22262d',cellhov='#4a515d',glassbtn='rgba(42,46,54,.88)',platesub='#dfe5ec',nail='#aab3bf',jar='#14161b',inset='rgba(0,0,0,.26)'),".plate{background:linear-gradient(#8b939f 0 3px,transparent 3px),linear-gradient(transparent calc(100% - 3px),#33383f 0),#4e545e}")
# 4 Azul clasico
bl='linear-gradient(#3a5fc4,#22368c)'
css('azul',dict(vars={'glass':'linear-gradient(#2c4bab,#17225f)','glass-solid':'linear-gradient(#2c4bab,#17225f)','line':'rgba(200,220,255,.32)','ink':'#ffffff','mute':'#bccdf5','acc':'#ffd94a','acc-ink':'#2a2205','acc-soft':'rgba(255,217,74,.22)','soft':'rgba(190,215,255,.13)','soft2':'rgba(190,215,255,.26)','w1':'#0d143c','w2':'#6f8fe0','w3':'#3a5fc4','w4':'#eef4ff','w5':'#a9c1ff','cream':'#ffffff','plank':bl,'frame':'0 0 0 3px #0d143c,inset 0 0 0 2px #0d143c,0 5px 0 rgba(0,0,0,.28)'},
 tsh='0 1px 0 #0d143c',tabink='#ffffff',tab='linear-gradient(#17225f,#17225f) 2px 2px/calc(100% - 4px) calc(100% - 4px) no-repeat,#eef4ff',tabsel='linear-gradient(#fff2a8 0 3px,transparent 3px),linear-gradient(transparent calc(100% - 3px),#c99a16 0),#ffd94a',seledge='#7a5c08',imgout=out('#0a0f30'),foot='#17225f',grab='#eef4ff',cell='#1a2768',cellsh='inset 0 3px 0 #101a4c',cellhov='#3553ad',glassbtn='rgba(23,34,95,.88)',platesub='#dbe6ff',nail='transparent',jar='#0b1136',inset='rgba(8,13,48,.38)'),"""
.dk:not([aria-selected=true])::after{background:linear-gradient(#3a5fc4,#22368c) 2px 2px/calc(100% - 4px) calc(100% - 4px) no-repeat,#eef4ff}
.plate{box-shadow:inset 0 0 0 2px #eef4ff}.base{border-top:3px solid #0d143c;box-shadow:inset 0 2px 0 #eef4ff}.sbox{box-shadow:inset 0 0 0 2px #eef4ff,0 4px 0 rgba(0,0,0,.28)}
""")
