"""Cache official CHL directory logo URLs for offline display.
Use public image URLs only; stop on HTTP 403/429 without bypass."""
from pathlib import Path
import base64,concurrent.futures,json,subprocess,threading,time,urllib.parse,io
from PIL import Image
root=Path(__file__).resolve().parents[1]; data=root/'data'
doc=json.loads((data/'official-chl-clubs.json').read_text()); logos=json.loads((data/'logos.json').read_text())
stop=threading.Event(); cache=data/'chl-logo-originals';cache.mkdir(exist_ok=True)
def download(t):
    key=f"{t['city']} {t['nickname']}";url=t['logo_url'];p=urllib.parse.urlparse(url)
    if stop.is_set():return key,None,'skipped'
    if p.scheme!='https' or p.netloc!='assets.leaguestat.com' or not p.path.endswith(('.png','.jpg','.jpeg')):return key,None,'invalid_url'
    f=cache/(t['league']+'-'+t['source_id']+Path(p.path).suffix)
    if not f.exists():
        o=f.with_suffix('.part')
        res=subprocess.run(['curl','--fail','--silent','--show-error','--max-time','20','--output',str(o),url],capture_output=True)
        if res.returncode:
            if b'403' in res.stderr or b'429' in res.stderr:stop.set()
            print('Unavailable',key,res.stderr.decode(errors='replace')[:150],flush=True);o.unlink(missing_ok=True);return key,None,'unavailable'
        try:
            with Image.open(o) as im:im.verify()
            o.replace(f)
        except Exception:
            o.unlink(missing_ok=True);return key,None,'invalid_image'
        finally:time.sleep(.75)
    try:
        with Image.open(f) as im:
            im=im.convert('RGBA');im.thumbnail((180,180),Image.Resampling.LANCZOS);b=io.BytesIO();im.save(b,format='PNG',optimize=True)
        value='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
        print('Cached',key,flush=True);return key,value,'cached'
    except Exception:return key,None,'invalid_image'
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    results=list(pool.map(download,doc['clubs']))
for t,(key,value,status) in zip(doc['clubs'],results):
    t['logo_status']=status;t['game_logo_key']=key
    if value:logos[key]=value
(data/'official-chl-clubs.json').write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n')
(data/'logos.json').write_text(json.dumps(logos,ensure_ascii=False,separators=(',',':')))
print('Cached',sum(r[2]=='cached' for r in results),'of',len(results),'logos.')
