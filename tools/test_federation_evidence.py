import json, tempfile, subprocess, sys
from pathlib import Path
root=Path(__file__).resolve().parent
def row(year,league,team,gp):return [year,league,team,'Regular','historical',gp,*[None]*11,'fixture source']
def player(name,rs):return {'name':name,'dob':'2007-01-01','rows':rs}
fixture={'players':{
 'a':player('Fixture A',[row(2025,'WJC-20','Canada U20',5),row(2025,'WC','Canada',1),row(2026,'WJC-20','Canada U20',3),row(2025,'NHL','Canada',5)]),
 'b':player('Fixture B',[row(2024,'WJC-18','Russia U18',4),row(2025,'WJC-20','Belarus U20',6)]),
 'c':player('Fixture C',[row(2025,'WHC-17','Canada Red U17',4)]),
 'd':player('Fixture D',[row(2025,'WJC-20','USA U20',0)]),
 'e':player('Fixture E',[row(2025,'OG','Czech Republic Olympics',6)])
}}
with tempfile.TemporaryDirectory() as wd:
 src=Path(wd)/'input.json';out=Path(wd)/'output.json';src.write_text(json.dumps(fixture))
 subprocess.run([sys.executable,str(root/'build_federation_evidence.py'),str(src),str(out)],check=True,capture_output=True)
 first=out.read_bytes();d=json.loads(first)
 assert set(d['identities'])=={'a','b','e'}
 assert d['identities']['a']['federations']==['CAN'] and len(d['identities']['a']['evidence'])==2
 assert all(r['source']=='fixture source' for r in d['identities']['a']['evidence'])
 assert d['identities']['b']['federations']==['BLR','RUS'] and d['identities']['b']['status']=='conflicting-representation-review'
 assert d['identities']['e']['federations']==['CZE']
 assert d['summary']['unmappedLabels']==[{'competition':'WHC-17','team':'Canada Red U17','rows':1}]
 subprocess.run([sys.executable,str(root/'build_federation_evidence.py'),str(src),str(out)],check=True,capture_output=True)
 assert out.read_bytes()==first
print('PASS: exact aliases, source retention, prior representation, data cutoff, conflict review, ambiguous subnational teams and deterministic evidence output.')
