"""Refresh source-backed evidence export tables and exact local photo coverage."""
import csv,json,shutil
from pathlib import Path
root=Path(__file__).resolve().parents[1]; data=root/'data'; ex=data/'history/export'
def write(name,rows,columns=None):
    columns=columns or list(dict.fromkeys(k for r in rows for k in r))
    with (ex/name).open('w',encoding='utf-8',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=columns);writer.writeheader()
        for row in rows:writer.writerow({k:json.dumps(v,ensure_ascii=False) if isinstance(v,(dict,list)) else v for k,v in row.items()})
contract=json.loads((data/'official-contract-evidence.json').read_text())
write('official-contract-evidence.csv',[{'nhl_id':k,'snapshot_date':contract['asOf'],**v,'sourceType':v.get('sourceType','official-announcement')} for k,v in contract['contracts'].items()])
pick=json.loads((data/'pick-condition-evidence.json').read_text())
write('pick-condition-evidence.csv',[{'snapshot_date':pick['asOf'],**v} for v in pick['claims']])
audit=json.loads((data/'pick-ownership-audit.json').read_text())
write('pick_conditional_groups.csv',[{'snapshot_date':audit['asOf'],**g} for g in audit['conditionalGroups']])
for name in ['official-contract-evidence.json','pick-condition-evidence.json','game-contract-seed-audit.csv','top-contract-validation.csv','pick-audit-evidence.json','pick-ownership-audit.json','pick-ownership-audit.csv']:
    shutil.copyfile(data/name,ex/name)
rows=[]
def valid(path,ext):
    if not path.is_file() or path.stat().st_size<1000:return False
    with path.open('rb') as f:magic=f.read(12)
    return magic[:8]==b'\x89PNG\r\n\x1a\n' if ext=='png' else magic[:4]==b'RIFF' and magic[8:12]==b'WEBP'
for club,roster in json.loads((data/'nhl-rosters.json').read_text()).items():
    for pos in ('forwards','defensemen','goalies'):
        for p in roster[pos]:
            ident=p['id']; png=f'data/headshots/{ident}.png'; webp=f'data/headshots/{ident}.webp'; haspng=valid(root/png,'png');haswebp=valid(root/webp,'webp')
            assert not haswebp or haspng,ident
            rows.append(dict(nhl_id=ident,player_name=p['firstName']['default']+' '+p['lastName']['default'],snapshot_club=club,source_url=p['headshot'],status='cached_original_and_thumbnail' if haspng and haswebp else 'cached_original_only' if haspng else 'remote_only',local_original=png if haspng else '',local_thumbnail=webp if haswebp else ''))
assert len(rows)==len({r['nhl_id'] for r in rows})==799
write('headshot-coverage.csv',rows);shutil.copyfile(ex/'headshot-coverage.csv',data/'headshot-coverage.csv')
print('Portraits:',{s:sum(r['status']==s for r in rows) for s in {r['status'] for r in rows}})

# Current membership is a reference directory, not an independently verified player roster.
from collections import defaultdict
for name,table in [('official-chl-clubs.json','official_chl_clubs.csv'),('other-league-directory.json','official_other_league_clubs.csv')]:
    doc=json.loads((data/name).read_text())
    write(table,[{'snapshot_date':doc['asOf'],**c} for c in doc['clubs']])
    shutil.copyfile(data/name,ex/name)
# Coverage of the exact raw profile lines; these are not complete league archives.
by_league=defaultdict(list); by_season=defaultdict(list)
with (ex/'nhl_official_player_seasons.csv').open(encoding='utf-8-sig',newline='') as f:
    for row in csv.DictReader(f):
        if row['leagueAbbrev']!='NHL':
            by_league[row['leagueAbbrev']].append(row)
            by_season[(row['leagueAbbrev'],row['season'])].append(row)
def coverage(rows):
    return {'profile_rows':len(rows),'distinct_players':len({r['nhl_id'] for r in rows}),
            'distinct_teams':len({r['teamName'] for r in rows if r['teamName']}),
            'partial_snapshot_rows':sum(r['season_status']=='partial_snapshot' for r in rows),
            'scope':'NHL-linked player career lines only; incomplete league-wide coverage'}
write('non_nhl_player_history_coverage.csv',[{'league':league,**coverage(r),'seasons':len({x['season'] for x in r}),'first_season':min(x['season'] for x in r),'latest_season':max(x['season'] for x in r)} for league,r in sorted(by_league.items())])
write('non_nhl_league_season_coverage.csv',[{'league':league,'season':season,**coverage(r)} for (league,season),r in sorted(by_season.items())])
assert sum(len(r) for r in by_league.values())==25861
print('Non-NHL profile lines:',sum(len(r) for r in by_league.values()),'league labels:',len(by_league))
