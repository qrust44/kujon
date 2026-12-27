if not ROUND or '1' in ROUND:
    pdf('a-syl.md','a-syl.pdf',head='PSY105 – sylabus',foot='IS MU')
    docx('a-mat.md','a-mat.docx',foot='Obecná psychologie I – studijní text')
    docx('b-syl.md','b-syl.docx')
    pdf('b-mat.md','b-mat.pdf',COL,head='BIOL 201 Cell Biology',foot='Fall 2026')
    shutil.copy(S+'c-syl.txt',O+'c-syl.txt')
    pptx('c-mat.md','c-mat.pptx'); docx('c-mat.md','c-mat2.docx',fake=True)
    pdf('d-syl.md','d-syl.pdf',JUST)
    pdf('d-mat.md','d-mat.pdf',SLIDE,foot='ECON 1010',size='slide')
    LO.append('a-mat.docx')
if not ROUND or '2' in ROUND:
    docx('e-syl.md','e-syl.docx',fake=True); LO.append('e-syl.docx')
    docx('e-mat.md','e-mat.docx',fake=True,foot='Ústavní právo I'); pdf('e-mat.md','e-mat2.pdf',JUST,head='Ústavní právo I',foot='Právnická fakulta')
    pdf('f-syl.md','f-syl.pdf',head='CS 230',foot='Fall 2026')
    pdf('f-mat.md','f-mat.pdf',JUST,foot='Study guide'); docx('f-mat.md','f-mat2.docx')
    shutil.copy(S+'g-syl.txt',O+'g-syl.txt')
    pptx('g-mat.md','g-mat.pptx'); docx('g-mat.md','g-mat2.docx'); LO.append('g-mat2.docx'); LO.append('g-mat.pptx')
    pdf('h-syl.md','h-syl.pdf',COL); docx('h-syl.md','h-syl2.docx')
    pdf('h-mat.md','h-mat.pdf',COL,head='HIST 112',foot='Reader'); docx('h-mat.md','h-mat2.docx',fake=True)
if not ROUND or '3' in ROUND:
    shutil.copy(S+'i-syl.txt',O+'i-syl.txt'); docx('i-mat.md','i-mat.docx'); pdf('i-mat.md','i-mat2.pdf'); LO.append('i-mat.docx')
    pdf('j-syl.md','j-syl.pdf'); docx('j-syl.md','j-syl2.docx'); pdf('j-mat.md','j-mat.pdf',foot='NURS 1100'); docx('j-mat.md','j-mat2.docx')
    docx('k-syl.md','k-syl.docx'); shutil.copy(S+'k-mat.md',O+'k-mat.txt'); docx('k-mat.md','k-mat2.docx')
    pdf('l-syl.md','l-syl.pdf',JUST); pdf('l-mat.md','l-mat.pdf',COL,head='PHIL-210')
    subprocess.run(['soffice','-env:UserInstallation=file://'+tempfile.gettempdir()+'/lo'+str(os.getpid()),'--headless','--convert-to','odt','--outdir',O,O+'j-mat2.docx'],check=True,capture_output=True)
if not ROUND or '4' in ROUND:
    docx('m-syl.md','m-syl.docx',fake=True); pdf('m-syl.md','m-syl2.pdf',head='VŠE',foot='sylabus'); docx('m-mat.md','m-mat.docx',foot='Makroekonomie 1'); pdf('m-mat.md','m-mat2.pdf',COL,head='Makroekonomie 1',foot='skripta'); LO.append('m-mat.docx')
    docx('n-syl.md','n-syl.docx'); pdf('n-syl.md','n-syl2.pdf'); shutil.copy(S+'n-mat.md',O+'n-mat.md'); pdf('n-mat.md','n-mat2.pdf',JUST); docx('n-mat.md','n-mat3.docx',fake=True)

# Dlouhý Word: tři učební texty za sebou, přes deset stran.
if not ROUND or '5' in ROUND:
    open(O+'o-src.tmp','w').write('\n\n'.join(open(S+x+'-mat.md').read() for x in 'mae')); docx(os.path.abspath(O+'o-src.tmp'),'o-mat.docx',foot='Skripta'); os.remove(O+'o-src.tmp'); LO.append('o-mat.docx')
