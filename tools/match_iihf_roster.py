#!/usr/bin/env python3
"""Record exact identity source matches; never equate a similar name with a player."""
import json,re,sys,unicodedata,collections
from pathlib import Path
root=Path(sys.argv[1]); src=Path(sys.argv[2]); dest=Path(sys.argv[3])
d=json.loads(src.read_text());hist=json.loads((root/'historical-player-index.json').read_text());legacy=json.loads((root/'legacy-roster-facts.json').read_text())
def key(n,b):
 return (re.sub('[^a-z0-9]','',unicodedata.normalize('NFKD',n.casefold()).encode('ascii','ignore').decode()),b)
idx=collections.defaultdict(set)
for p in hist['players'].values():idx[key(p['name'],p['dob'])].add('historical')
for p in hist['scouting2027']:idx[key(p['name'],p['dob'])].add('scouting')
for p in hist['namedProspects']:idx[key(p['name'],p['dob'])].add('namedProspect')
for p in legacy['players']:idx[key(p['name'],p['birthDate'])].add('legacy')
matched=collections.Counter()
for t in d['teams']:
 for p in t['players']:
  m=sorted(idx[key(p['name'],p['dob'])]);p['exactIdentitySources']=m;matched['matched' if m else 'unmatched']+=1
d['identityMatchSummary']=dict(matched)
dest.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
print(dict(matched))
