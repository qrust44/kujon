# Verze sedí všude a offline kopie obsahuje existující soubory.
import json,re,os,sys
r=lambda p:open(p,encoding='utf-8').read(); v=json.loads(r('version.json'))['version']; bad=[]
if f"VERSION = '{v}'" not in r('js/ui.js'): bad.append('verze v js/ui.js')
sw=r('sw.js')
if f"'kujon-{v}'" not in sw: bad.append('verze v sw.js')
core=re.findall(r"'([^']+)'",re.search(r'CORE = \[(.*?)\]',sw,re.S)[1])
bad+=[f'chybí {f}' for f in core if f!='./' and not os.path.exists(f)]
bad+=[f'{f} není v sw.js' for f in ('js/'+x for x in os.listdir('js')) if f not in core]
print('CHYBY: '+', '.join(bad) if bad else 'OK '+v); sys.exit(bool(bad))
