# Z textů v src/ vyrobí skutečné soubory (DOCX, PDF, PPTX) tak, jak je dělají učitelé. python3 tools/deep/make.py <složka>
import sys,os,re,html,subprocess,tempfile,shutil
from docx import Document
from docx.shared import Pt,Cm
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from pptx import Presentation
H=os.path.dirname(os.path.abspath(__file__));S=H+'/src/';O=sys.argv[1].rstrip('/')+'/';os.makedirs(O,exist_ok=True)
def blocks(t):
    out=[];tab=None
    for l in t.split('\n'):
        l=l.rstrip()
        if l.startswith('|'):
            r=[c.strip() for c in l.strip('|').split('|')]
            if tab is None: tab=[];out.append(('tab',tab))
            tab.append(r);continue
        tab=None
        if not l: continue
        m=re.match(r'(#+) (.*)',l)
        if m: out.append(('h%d'%len(m[1]),m[2]));continue
        m=re.match(r'- (.*)',l)
        if m: out.append(('li',m[1]));continue
        m=re.match(r'\d+\. (.*)',l)
        if m: out.append(('ol',m[1]));continue
        out.append(('p',l))
    return out
# {c:…} barevně, {h:…} zvýrazňovačem, {u:…} podtrženě, řádek [box] … je v rámečku
runs=lambda t:[(x[2:-2],1) if x.startswith('**') else (x[3:-1],x[1]) if re.match(r'\{[chu]:',x) else (x,0) for x in re.split(r'(\*\*.+?\*\*|\{[chu]:.+?\})',t) if x]
def style(r,b):
    from docx.shared import RGBColor
    if b==1: r.bold=True
    if b=='c': r.font.color.rgb=RGBColor(0xC0,0,0)
    if b=='h': r.font.highlight_color=7
    if b=='u': r.underline=True
def frame(p):
    q=p._p.get_or_add_pPr();e=OxmlElement('w:pBdr')
    for n in('top','left','bottom','right'):
        x=OxmlElement('w:'+n);x.set(qn('w:val'),'single');x.set(qn('w:sz'),'8');x.set(qn('w:space'),'4');x.set(qn('w:color'),'auto');e.append(x)
    q.append(e)
def docx(src,dst,fake=False,foot=''):
    d=Document();st=d.styles['Normal'];st.font.name='Times New Roman';st.font.size=Pt(12);st.paragraph_format.line_spacing=1.5
    for s in d.sections:
        s.left_margin=s.right_margin=Cm(2.5)
        s.footer.paragraphs[0].text=foot
    for k,v in blocks(open(os.path.join(S,src)).read()):
        if k=='tab':
            t=d.add_table(len(v),max(map(len,v)));t.style='Table Grid'
            for i,r in enumerate(v):
                for j,c in enumerate(r):
                    p=t.cell(i,j).paragraphs[0]
                    for x,b in runs(c): p.add_run(x).bold=bool(b or not i)
            d.add_paragraph();continue
        if k[0]=='h':
            if fake: # nadpis jen tučně a větším písmem, bez stylu
                p=d.add_paragraph();r=p.add_run(v);r.bold=True;r.font.size=Pt(18-2*int(k[1]))
            else: d.add_heading(v,int(k[1]) if k!='h1' else 0)
            continue
        bx=v.startswith('[box] ');v=v[6:] if bx else v
        p=d.add_paragraph(style={'li':'List Bullet','ol':'List Number'}.get(k))
        for x,b in runs(v):
            # Word trhá text do kousků uprostřed slov
            q=max(1,len(x)//2)
            for y in (x[:q],x[q:]):
                if y: style(p.add_run(y),b)
        if bx: frame(p)
    d.save(O+dst)
def page(src,css='',num=False):
    h='';l=None
    for k,v in blocks(open(os.path.join(S,src)).read()):
        if l and k!=l: h+=f'</{l}>'.replace('li>','ul>');l=None
        if k=='tab': h+='<table>'+''.join('<tr>'+''.join(('<th>' if not i else '<td>')+html.escape(c) for c in r) for i,r in enumerate(v))+'</table>';continue
        bx=v.startswith('[box] ');v=v[6:] if bx else v
        b=''.join(f'<span class={y}>{html.escape(x)}</span>' if y in('c','h','u') else f'<b>{html.escape(x)}</b>' if y else html.escape(x) for x,y in runs(v))
        if k in('li','ol'):
            if l!=k: h+='<ul>' if k=='li' else '<ol>';l=k
            h+=f'<li>{b}</li>';continue
        h+=f'<{k}{" class=box" if bx else ""}>{b}</{k}>'
    lang='en' if ' the ' in open(S+src).read() else 'cs'
    return f'<!DOCTYPE html><html lang="{lang}"><meta charset="utf-8"><style>body{{font:11.5pt/1.5 "Liberation Serif",serif;margin:0}}h1{{font-size:21pt}}h2{{font-size:15pt}}h3{{font-size:12.5pt}}table{{border-collapse:collapse;margin:10px 0}}td,th{{border:1px solid #888;padding:4px 10px;text-align:left}}.c{{color:#c00}}.h{{background:#ff0}}.u{{text-decoration:underline}}.box{{border:1.5px solid #333;padding:8px}}{css}</style>{h}'
jobs=[]
def pdf(src,dst,css='',head='',foot='',size='A4'): jobs.append((page(src,css),dst,head,foot,size))
def pptx(src,dst):
    p=Presentation();s=None;tf=None
    for k,v in blocks(open(os.path.join(S,src)).read()):
        v=v if k=='tab' else v.replace('**','')
        if k=='h1': s=p.slides.add_slide(p.slide_layouts[0]);s.shapes.title.text=v;tf=s.placeholders[1].text_frame;f=True
        elif k in('h2','h3'): s=p.slides.add_slide(p.slide_layouts[1]);s.shapes.title.text=v;tf=s.placeholders[1].text_frame;f=True
        elif k=='tab':
            t=s.shapes.add_table(len(v),max(map(len,v)),0,3500000,8000000,1500000).table
            for i,r in enumerate(v):
                for j,c in enumerate(r): t.cell(i,j).text=c
        elif f: tf.text=v;f=False
        else: tf.add_paragraph().text=v
    p.save(O+dst)
SLIDE='h1,h2{break-before:page;font-size:30pt}body{font:20pt/1.45 "Liberation Sans",sans-serif}h1:first-of-type{break-before:auto}'
COL='body{column-count:2;column-gap:9mm;font-size:10.5pt;text-align:justify;hyphens:auto}h1{column-span:all}'
JUST='body{text-align:justify;hyphens:auto}'
ROUND=sys.argv[2] if len(sys.argv)>2 else '';LO=[]
exec(open(H+'/plan.py').read())
if jobs:
    import json
    f=tempfile.mktemp('.json');json.dump([[a,O+b,c,d,e] for a,b,c,d,e in jobs],open(f,'w'))
    subprocess.run(['node','-e','''
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();for(const [h,o,a,z,s] of JSON.parse(require('fs').readFileSync(process.argv[1]))){await p.setContent(h);const t=(x,n)=>`<div style="font-size:8pt;width:100%;padding:0 18mm;display:flex;justify-content:space-between"><span>${x}</span>${n?'<span><span class="pageNumber"></span>/<span class="totalPages"></span></span>':''}</div>`;
await p.pdf({printBackground:true,path:o,format:s=='A4'?'A4':undefined,width:s=='A4'?undefined:'254mm',height:s=='A4'?undefined:'143mm',margin:{top:'20mm',bottom:'20mm',left:'18mm',right:'18mm'},displayHeaderFooter:!!(a||z),headerTemplate:t(a,0),footerTemplate:t(z,1)})}await b.close()})()''',f],check=True)
def topdf(n): subprocess.run(['soffice','-env:UserInstallation=file://'+tempfile.gettempdir()+'/lo'+str(os.getpid()),'--headless','--convert-to','pdf','--outdir',O,O+n],check=True,capture_output=True)
for n in LO: topdf(n)
