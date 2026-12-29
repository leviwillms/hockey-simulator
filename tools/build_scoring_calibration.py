"""Build NHL calibration benchmarks from the archived, regular-season totals.
2016-17 through 2025-26 are completed seasons; 2026-27 is a separate snapshot.
MoneyPuck.com source files and NHL standings are preserved in the history archive.
No network calls, no per-player simulated results are forced by this fit.
"""
import csv,json,math,statistics as st
from pathlib import Path
from collections import defaultdict
ROOT=Path(__file__).resolve().parents[1]
H=ROOT/'data/history/export'
def read(n):
    with (H/n).open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
def f(x,k):return float(x[k])
def sf(a,k):return sum(f(x,k) for x in a)
def r(x,n=4):return round(x,n)
def pct(a,p):
    a=sorted(a);i=(len(a)-1)*p;j=math.floor(i);return a[j]+(a[min(j+1,len(a)-1)]-a[j])*(i-j)
T=read('moneypuck_teams_season_totals.csv');S=read('moneypuck_skaters_season_totals.csv');G=read('moneypuck_goalies_season_totals.csv');O=read('nhl_team_standings.csv')
def yr(a,y):return [x for x in a if int(x['season'])==y and x['situation']=='all']
seasons=[]
for y in range(2016,2027):
    t,s,g,o=yr(T,y),yr(S,y),yr(G,y),[x for x in O if int(x['seasonId'][:4])==y]
    assert len(t)==len(o) and len(set(x['playerId'] for x in s))==len(s) and len(set(x['playerId'] for x in g))==len(g)
    gp=sf(t,'games_played');go=sf(t,'goalsFor');shots=sf(t,'shotsOnGoalFor');gg=sf(g,'goals');gs=sf(g,'ongoal')
    gf=[f(x,'goalsFor')/f(x,'games_played') for x in t];ga=[f(x,'goalsAgainst')/f(x,'games_played') for x in t]
    sh=[f(x,'shotsOnGoalFor')/f(x,'games_played') for x in t];full=max(f(x,'games_played') for x in t);qualified=[1-f(x,'goals')/f(x,'ongoal') for x in g if f(x,'ongoal')>=500]
    effort=lambda k,n:sum(f(x,k)*84/full>=n for x in s)
    goal_leader=max(s,key=lambda x:f(x,'I_F_goals'));point_leader=max(s,key=lambda x:f(x,'I_F_points'))
    seasons.append(dict(season=y,status='partial' if y==2026 else 'complete',teams=len(t),team_games=int(gp),max_team_games=int(full),skaters=len(s),goalies=len(g),
        goals_per_team_game=r(go/gp),shots_per_team_game=r(shots/gp),team_sh_pct=r(go/shots*100,3),goalie_sv_pct=r((1-gg/gs)*100,3),goalie_goals_per_team_game=r(gg/gp),goalie_shots_per_team_game=r(gs/gp),empty_net_goal_proxy_per_team_game=r((go-gg)/gp),non_goalie_shot_proxy_per_team_game=r((shots-gs)/gp),
        gf84_min=r(min(gf)*84,1),gf84_max=r(max(gf)*84,1),gf84_p10=r(pct(gf,.1)*84,1),gf84_p90=r(pct(gf,.9)*84,1),gf_sd_per_game=r(st.pstdev(gf)),ga84_min=r(min(ga)*84,1),ga84_max=r(max(ga)*84,1),ga_sd_per_game=r(st.pstdev(ga)),shot_sd_per_game=r(st.pstdev(sh)),
        goalie_sv_p10=r(pct(qualified,.1)*100,2) if qualified else None,goalie_sv_p90=r(pct(qualified,.9)*100,2) if qualified else None,
        assists_per_goal=r((sf(s,'I_F_points')-sf(s,'I_F_goals'))/sf(s,'I_F_goals')),max_goals=int(f(goal_leader,'I_F_goals')),goal_leader=goal_leader['name'],max_points=int(f(point_leader,'I_F_points')),point_leader=point_leader['name'],max_shots=int(max(f(x,'I_F_shotsOnGoal') for x in s)),
        actual_70g=sum(f(x,'I_F_goals')>=70 for x in s),actual_100p=sum(f(x,'I_F_points')>=100 for x in s),
        **{f'pace84_{n}g':effort('I_F_goals',n) for n in [40,50,60,70]},**{f'pace84_{n}p':effort('I_F_points',n) for n in [80,100,120,140]},
        shootout_game_share=r(sf(o,'shootoutWins')/(gp/2)),ot_game_share=r(sf(o,'otLosses')/(gp/2)),
        nhl_standings_goals_minus_shootout_minus_mp=int(sf(o,'goalFor')-sf(o,'shootoutWins')-go)))
# Recent completed seasons plus a conservative 15% weight for observed current-season rates.
weights={2023:.17,2024:.255,2025:.425,2026:.15}
target={k:r(sum(x[k]*weights.get(x['season'],0) for x in seasons)) for k in ['goals_per_team_game','shots_per_team_game','goalie_sv_pct','empty_net_goal_proxy_per_team_game','goalie_goals_per_team_game','goalie_shots_per_team_game','gf_sd_per_game','ga_sd_per_game','shot_sd_per_game','assists_per_goal','shootout_game_share','ot_game_share']}
# Per-player tendencies. Recent stats (including partial current season) are exposures, not final season targets.
# Group by NHL player ID; profile only from same verified ID in game. Current snapshot receives less per-game weight than latest full year.
w={2021:.26,2022:.42,2023:.64,2024:.82,2025:1.0,2026:.78}
sk=defaultdict(lambda:[0.,0.,0.,0.,0.,0.]); goal=defaultdict(lambda:[0.,0.,0.])
for x in S:
    y=int(x['season']);q=w.get(y,0)
    if not q or x['situation']!='all':continue
    gp=f(x,'games_played');m=f(x,'icetime')/60;shots=f(x,'I_F_shotsOnGoal');go=f(x,'I_F_goals');a=f(x,'I_F_points')-go
    if gp<=0 or m<=0 or min(shots,go,a)<0 or go>shots:continue
    z=sk[x['playerId']];z[0]+=q*m;z[1]+=q*shots;z[2]+=q*go;z[3]+=q*a;z[4]+=q*gp;z[5]=1 if x['position']=='D' else 0
for x in G:
    q=w.get(int(x['season']),0)
    if not q or x['situation']!='all':continue
    sa=f(x,'ongoal');ga=f(x,'goals');xg=f(x,'xGoals')
    if sa<=0 or ga>sa:continue
    z=goal[x['playerId']];z[0]+=q*sa;z[1]+=q*ga;z[2]+=q*xg
# League position baselines from same historical exposures.
base={}
for pos,d in [('F',0),('D',1)]:
    a=[z for z in sk.values() if z[5]==d];m=sum(z[0] for z in a);sh=sum(z[1] for z in a)
    base[pos]=dict(shots60=r(sh/m*60),finish=r(sum(z[2] for z in a)/sh),assists60=r(sum(z[3] for z in a)/m*60))
profiles={}
for id,(m,shots,g,a,gp,d) in sk.items():
    pos='D' if d else 'F';b=base[pos]
    # Express rate as relative to position average and shrink lower samples.
    rate=(shots+b['shots60']*300/60)/(m+300)*60
    sh=(g+b['finish']*120)/(shots+120)
    ar=(a+b['assists60']*300/60)/(m+300)*60
    profiles[id]=dict(shotRate=r(rate/b['shots60']),finishRate=r(sh/b['finish']),assistRate=r(ar/b['assists60']),gp=r(gp,1),shots=r(shots,1))
goalies={id:dict(gsaPerShot=r(max(-.05,min(.05,(xg-ga)/(sa+900)))),shots=r(sa,1)) for id,(sa,ga,xg) in goal.items()}
doc=dict(asOf='2026-12-25',sources=['MoneyPuck.com — https://www.moneypuck.com/data.htm (cached regular-season team/skater/goalie totals)','NHL official standings — https://api-web.nhle.com/v1/standings/ (cached date-specific records)'],method='Team totals exclude shootout goals in MoneyPuck. Official standings include the deciding shootout tally. Team 84-game rates use actual GP; player pace figures use the longest team schedule that year, not each player GP. Partial 2026–27 contributes 15% to observed league rate targets; no extrapolated season totals are fitted. Player tendencies also use weighted partial-season exposure. Real 2026–27 results are not franchise history. Empty-net proxy is team goals/shots minus goalie goals/shots, which includes source reconciliation differences. 2019–20 has a 13-goal discrepancy; both source totals preserved.',weights=weights,baseline=target,positionBaseline=base,seasons=seasons,profiles=profiles,goalies=goalies)
(ROOT/'data/scoring-calibration.json').write_text(json.dumps(doc,separators=(',',':')))
with (ROOT/'data/scoring-historical-benchmarks.csv').open('w',newline='') as f:
    out=csv.DictWriter(f,fieldnames=seasons[0].keys());out.writeheader();out.writerows(seasons)
print('baseline',target,'positions',base,'skater profiles',len(profiles),'goalie profiles',len(goalies))
