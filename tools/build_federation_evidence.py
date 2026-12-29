#!/usr/bin/env python3
"""Extract explicit historical national-team representation from career index.
Usage: python build_federation_evidence.py historical-player-index.json OUT.json
Historical participation is not a verified current citizenship/eligibility ruling.
"""
import json,re,sys,collections,unicodedata
from pathlib import Path
src=Path(sys.argv[1]); dest=Path(sys.argv[2]); d=json.loads(src.read_text())
# Only a whitelist of event labels and exact normalized national team names.
EVENTS={'WJC-20','WJC-18','WJC-A','WJC-B','WJC-20 D1A','WJC-18 D1A','WJC-18 D1B','WJC-18 D1','WC','WC-A','OG','4 Nations','WJ18-A','WCH','WC-B','WHC-17','Hlinka Gretzky Cup'}
ALIASES={
 'CAN':['Canada'],'USA':['USA','United States','United States of America'],
 'SWE':['Sweden'],'FIN':['Finland'],'CZE':['Czechia','Czech Republic'],
 'SVK':['Slovakia'],'RUS':['Russia','Russian Federation'],
 'BLR':['Belarus'],'SUI':['Switzerland'],'LVA':['Latvia'],'GER':['Germany'],
 'DEN':['Denmark'],'NOR':['Norway'],'AUT':['Austria'],'FRA':['France'],
 'KAZ':['Kazakhstan'],'SLO':['Slovenia'],'HUN':['Hungary'],'ITA':['Italy'],
 'GBR':['Great Britain'],'POL':['Poland'],'UKR':['Ukraine'],'JPN':['Japan'],
 'KOR':['South Korea','Korea'],'EST':['Estonia'],'LTU':['Lithuania'],
 'NED':['Netherlands'],'CHN':['China'],'ROU':['Romania'],'CRO':['Croatia'],
 'SRB':['Serbia'],'BEL':['Belgium'],'ISL':['Iceland'],'ESP':['Spain'],
 'AUS':['Australia'],'NZL':['New Zealand'],'ISR':['Israel'],'TUR':['Turkey','Türkiye'],
}
def norm(n):
 n=unicodedata.normalize('NFKC',n).casefold().strip()
 n=re.sub(r'\s+',' ',n)
 n=re.sub(r'\s+(u(?:17|18|20)|olympics|junior|juniors)$','',n)
 return n
lookup={norm(n):k for k,ns in ALIASES.items() for n in ns}
identities={};unmapped=collections.Counter();counts=collections.Counter();nrows=0
for key,p in d['players'].items():
 mapped=[]
 for r in p['rows']:
  if r[1] not in EVENTS or not isinstance(r[5],(int,float)) or r[5]<=0 or r[0]>=2026:continue
  fed=lookup.get(norm(r[2]))
  if not fed:unmapped[(r[1],r[2])]+=1;continue
  mapped.append({'federation':fed,'season':r[0],'competition':r[1],'team':r[2],'gp':r[5],'source':r[17]})
  counts[fed]+=1;nrows+=1
 if not mapped:continue
 feds=sorted({r['federation'] for r in mapped})
 identities[key]={'name':p['name'],'dob':p['dob'],'nhlId':p.get('nhlId'),'legacyIds':p.get('legacyIds',[]),'status':'prior-representation' if len(feds)==1 else 'conflicting-representation-review','federations':feds,'evidence':mapped}
result={'version':1,'source':src.name,'historicalCutoffExclusive':2026,'scope':'Explicit national-team representation only; does not establish current citizenship or eligibility. Unmapped multi-national, provincial or ambiguous team labels retained for review.','identities':identities,'summary':{'identities':len(identities),'positiveGpRows':nrows,'conflictingIdentities':sum(x['status']=='conflicting-representation-review' for x in identities.values()),'rowsByFederation':dict(sorted(counts.items())),'unmappedLabels':[{'competition':a,'team':b,'rows':n} for (a,b),n in unmapped.most_common()]}}
dest.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
print(json.dumps(result['summary'],ensure_ascii=False))
