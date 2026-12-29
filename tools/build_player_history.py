"""Build the read-only in-game career and scouting index from audited exports."""
import csv, json, re, unicodedata
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]
EXPORT = BASE / 'data/history/export'
def rows(name):
    with (EXPORT / name).open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))
def key(name, dob):
    return re.sub('[^a-z0-9]', '', unicodedata.normalize('NFD', name).lower()) + '|' + dob
def minutes(x):
    if not x: return None
    try:
        a,b=x.split(':');return round(int(a)+int(b)/60,4)
    except (ValueError,AttributeError): return None

def num(x):
    if not x: return None
    try:
        v = float(x)
        return int(v) if v.is_integer() else v
    except ValueError: return None

# Compact rows; no missing statistic is replaced with a fabricated zero.
fields = ['season','league','team','type','status','gp','g','a','pts','pim','w','l','otl','sv','gaa','so','flags','source','observed','plusMinus','shots','ga','sa','toiMinutes']
people = {}
aliases = {}
def add(name,dob,row,nhl=None,legacy=None,cs=None):
    ident = key(name,dob)
    p = people.setdefault(ident, {'name':name,'dob':dob,'rows':[]})
    if nhl: p['nhlId']=str(nhl)
    if legacy: p['legacyId']=str(legacy)
    if cs: p['prospectId']=cs
    # Maintain identity evidence for rookies, but keep their real 2026–27 results out of the game.
    if int(row[0]) < 2026: p['rows'].append(row)

official = rows('nhl_official_player_seasons.csv')
for r in official:
    add(r['player_name'],r['birth_date'],[
        int(r['season'][:4]),r['leagueAbbrev'],r['teamName'],{'2':'Regular','3':'Playoffs'}.get(r['gameTypeId'],'Game type '+r['gameTypeId']),
        r['season_status'],*[num(r[f]) for f in ['gamesPlayed','goals','assists','points','pim','wins','losses','otLosses','savePctg','goalsAgainstAvg','shutouts']],
        r['quality_flags'],r['source_url'],'',num(r['plusMinus']),num(r['shots']),num(r['goalsAgainst']),num(r['shotsAgainst']),minutes(r['timeOnIce'])],nhl=r['nhl_id'])
for r in rows('legacy_to_moneypuck_identity_crosswalk.csv'):
    dest=key(r['moneypuck_name'],r['birth_date'])
    if dest in people:
        aliases[key(r['legacy_name'],r['birth_date'])]=dest
        people[dest].setdefault('legacyIds',[]).append(r['legacy_source_id'])

scouting=[]
for r in rows('nhl_2027_central_scouting_watchlist.csv'):
    scouting.append({
        'id':r['prospect_id'],'name':r['legacy_name'] or r['name'].title(),'dob':r['birth_date'],'pos':r['position'],
        'team':r['source_team'],'league':r['source_league'],'grade':r['known_grade'],'gradeDate':r['known_grade_date'],
        'source':r['source_url'],'gradeSource':r['grade_update_source'],'legacyId':r['legacy_source_id'] or None,
        'height':num(r['height_inches']),'weight':num(r['weight_lb']),'shoots':r['shoots_catches'],'college':r['college_commitment']
    })
for r in rows('prospect_history_observations.csv'):
    add(r['watchlist_name'],r['birth_date'],[
        int(r['season']),r['competition'],r['team'],r['game_type'].title(),r['season_status'],
        *[num(r[f]) for f in ['gp','goals','assists','points']],None,*[num(r[f]) for f in ['wins','losses','ot_losses','save_pct','gaa']],None,
        '; '.join(x for x in [r['quality_flag'],r['note']] if x),r['source_url'],r['source_observation_date']],cs=r['prospect_id'])
for r in rows('named_2028_2029_prospect_stats.csv'):
    add(r['name'],r['birth_date'],[
        int(r['season']),r['competition'],r['team'],r['game_type'].title(),r['season_status'],
        *[num(r[f]) for f in ['games_played','goals','assists','points']],None,None,None,None,None,None,None,
        r['note'],r['source_url'],r['source_observation_date']],legacy=r['legacy_source_id'])
named=[]
for r in rows('named_2028_2029_prospect_verification.csv'):
    named.append({'name':r['name'],'dob':r['birth_date'],'legacyId':r['legacy_source_id'],'draftYear':int(r['draft_class_indicative']),
        'pos':r['verified_position'],'team':r['source_current_club'],'source':r['source_url'],'note':r['note']})
# Official identity + name/DOB is the primary key; aliases are exact crosswalk evidence.
for p in people.values():
    p['rows'].sort(key=lambda r:-r[0])
    if 'legacyIds' in p:p['legacyIds']=sorted(set(p['legacyIds']))
# Team season splits are as reported by MoneyPuck. Only code spelling aliases
# are normalized; relocated franchises are not silently merged.
teams={}
for r in rows('moneypuck_teams_season_totals.csv'):
    if int(r['season'])>=2026:continue
    code={'L.A':'LAK','N.J':'NJD','S.J':'SJS','T.B':'TBL'}.get(r['team'],r['team'])
    teams.setdefault(code,[]).append([int(r['season']),r['team'],r['season_status'],
        *[num(r[f]) for f in ['games_played','goalsFor','goalsAgainst','xGoalsFor','xGoalsAgainst','shotsOnGoalFor','shotsOnGoalAgainst']],r['source_url']])
for entries in teams.values(): entries.sort(key=lambda r:-r[0])
# Official standings stay separate from MoneyPuck goal totals (different definitions).
standings={}
for r in rows('nhl_team_standings.csv'):
    if int(r['seasonId'][:4])>=2026:continue
    standings.setdefault(r['teamAbbrev'],[]).append([int(r['seasonId'][:4]),r['season_status'],
        *[num(r[f]) for f in ['gamesPlayed','wins','losses','otLosses','points','goalFor','goalAgainst','leagueSequence']],r['source_url']])
for entries in standings.values():entries.sort(key=lambda r:-r[0])
# Cross-check official profile draft year/pick with the official completed draft slot.
# The six unresolved evidence conflicts are retained only as reference.
nhl_drafts={}
for r in rows('official_profile_draft_audit.csv'):
    nhl_drafts[r['nhl_id']]={'year':int(r['year']),'overall':int(r['overall']),'team':r['profile_drafting_team'],
        'reportedDraftName':r['draft_result_name'],'reportedDraftTeam':r['draft_result_team'],
        'status':r['audit_status'],'profileSource':r['profile_source_url'],'draftSource':r['draft_source_url']}
# Keep the candidate pick inventory separate from the playable ledger.
picks=rows('future_pick_ownership_candidates.csv')
pick_fields=['pick_id','draft_year','round','original_club','source_last_reported_recipient','record_status','review_flags','verified_owner','available_for_trade','source_url']
data={'asOf':'2026-12-25','fields':fields,'players':people,'aliases':aliases,'scouting2027':scouting,'namedProspects':named,
      'teamSeasons':teams,'teamStandings':standings,'draftAudit':nhl_drafts,'pickFields':pick_fields,'pickCandidates':[[r[k] for k in pick_fields] for r in picks]}
out=BASE/'data/historical-player-index.json'
out.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print(f'{len(people)} profiles; {sum(len(p["rows"]) for p in people.values())} rows; {len(scouting)} prospects; {len(picks)} pick candidates; {out.stat().st_size:,} bytes')
