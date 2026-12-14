from pathlib import Path
import base64, mimetypes, re, zipfile
base=Path(__file__).resolve().parent
def read(name): return (base/name).read_text(encoding="utf-8-sig")
def uri(name):
    kind={".mp3":"audio/mpeg",".webp":"image/webp",".woff2":"font/woff2",".svg":"image/svg+xml"}[Path(name).suffix]
    return "data:"+kind+";base64,"+base64.b64encode((base/name).read_bytes()).decode()
text=read("index.html").replace("?v=traffic2", "")
def script(m):
    return '<script>\n'+read(m[1]).replace('</script','<\\/script')+'\n</script>'
text=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>\n'+read(m[1])+'\n</style>',text)
text=re.sub(r'<script src="([^"]+)"></script>',script,text)
text=re.sub(r'assets/[a-z0-9-]+\.(?:webp|woff2|svg|mp3)',lambda m:uri(m[0]),text)
licences='\n'.join(p.read_text(encoding='utf-8') for p in (base/'assets').glob('*LICENSE.txt'))
text=text.replace('</body>','<script type="text/plain" id="licenses">'+licences+'</script></body>')
target=base/'Тёмная гавань II.html'
target.write_text(text,encoding='utf-8')
with zipfile.ZipFile(base/'Dark-Harbor-II.zip','w',zipfile.ZIP_DEFLATED,compresslevel=8) as z:
    for p in sorted(base.iterdir()):
        if p.is_file() and (p.suffix in {'.cmd','.css','.md','.js'} or p.name in {'index.html','server.py','build.py','Dockerfile','geography.py'}):
            z.write(p,'Dark-Harbor-II/'+p.name)
    for p in sorted((base/'assets').iterdir()):
        if p.is_file(): z.write(p,'Dark-Harbor-II/assets/'+p.name)
    for p in sorted((base/'tests').glob('*.py')):
        z.write(p,'Dark-Harbor-II/tests/'+p.name)
with zipfile.ZipFile(base/'Dark-Harbor-II.zip') as z:
    assert z.testzip() is None
print('Portable HTML and ZIP generated and checked.')
