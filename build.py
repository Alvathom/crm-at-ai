"""CRM A.T AI · monta o site de um cliente.
Uso: python3 build.py keg-melo   (gera a pasta keg-melo/ na raiz, pronta para o GitHub Pages)"""
import sys,shutil,os
c=sys.argv[1];src='clients/'+c;dst=c
os.makedirs(dst,exist_ok=True)
for f in ['index.html','supa.js','whatsapp.js']:shutil.copy('template/'+f,dst+'/'+f)
shutil.copy(src+'/config.js',dst+'/config.js')
if os.path.isdir(src+'/assets'):shutil.copytree(src+'/assets',dst,dirs_exist_ok=True)
print('pronto:',dst)
