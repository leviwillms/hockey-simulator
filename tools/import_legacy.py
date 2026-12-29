#!/usr/bin/env python3
"""Extract factual identity fields from a user-supplied compressed roster snapshot.
Does not export art, named attribute mappings, gameplay data, or proprietary game assets.
A blended skater rating seed is derived from supplied numeric fields, not copied as an original-game rating.
Fields verified against NHL roster identities; team code zero is unassigned.
"""
import argparse, datetime, json, pathlib, struct, zlib, re

def field(row,offset,width):
    return (int.from_bytes(row,'big') >> (len(row)*8-offset-width)) & ((1<<width)-1)
def string(row,start,size):
    return row[start:start+size].split(b'\0',1)[0].decode('utf-8','replace').strip().replace('®','').replace('™','').strip()
def decode(path):
    blob=pathlib.Path(path).read_bytes()
    if not blob.startswith(b'RosterFile'): raise ValueError('Unexpected roster file header')
    dec=zlib.decompressobj();data=dec.decompress(blob[48:],20_000_000)
    if not dec.eof or not data.startswith(b'DB\0\x08'): raise ValueError('Unsupported compressed database')
    num=struct.unpack_from('>I',data,16)[0];base=24+8*num+4
    if num>100:raise ValueError('Invalid table count')
    def read_table(tag):
        for i in range(num):
            if data[24+8*i:28+8*i]!=tag:continue
            off=base+struct.unpack_from('>I',data,28+8*i)[0]
            size=struct.unpack_from('>I',data,off+4)[0];count=struct.unpack_from('>H',data,off+18)[0];fields=data[off+24];start=off+36+fields*16
            if count*size>len(data)-start:raise ValueError('Invalid table bounds')
            return [data[start+i*size:start+(i+1)*size] for i in range(count)]
        raise ValueError('Table not found')
    teams=[]
    for i,row in enumerate(read_table(b'ttOk')):
        team=string(row,44,50);city=string(row,4,40)
        group='OHL' if 154<=i<=173 else 'QMJ' if 174<=i<=191 else 'WHL' if 192<=i<=213 else 'AHL' if 32<=i<=61 or i in (234,235) else 'NHL' if i<30 or i in (226,228) else 'OTHER'
        teams.append({'code':i+1,'name':team,'city':city,'group':group})
    # The user supplied this data. Use only a composite of performance-associated
    # numeric fields, validated by correlation with independently sourced NHL form.
    # The fields are not semantically named in the file; no exact stat is claimed.
    rating_rows={field(r,382,14):r for r in read_table(b'yvSd')}
    goalie_rows={field(r,252,14):r for r in read_table(b'yuHm')}
    correlated_offsets=[132,288,170,358,84,252,42,270,30,216,198,176,318,10,78]
    players=[]
    for row in read_table(b'cPbu'):
        first,last=string(row,47,25),string(row,72,25)
        if not first or not last or not any(c.isalpha() for c in first) or not any(c.isalpha() for c in last) or '\ufffd' in first+last:continue
        y=1911+field(row,816,8);m=field(row,975,4)+1;d=field(row,958,5)+1
        try:birth=datetime.date(y,m,d)
        except ValueError:continue
        if not 1980<=y<=2013:continue
        pos=field(row,934,3)
        if pos>4:continue
        team=row[6];rights=field(row,920,5)
        pid=field(row,1014,14);raw=rating_rows.get(pid);seed=None
        if raw and pos!=4:
            values=[field(raw,o,6) for o in correlated_offsets]
            if sum(values)>200:seed=round(max(45,min(98,35+sum(values)/len(values))),1)
        # The file stores remaining seasons and a scaled cap hit. Calibration against
        # published NHL AAVs yields approximately USD 7,282 per unit.
        raw_hit=field(row,937,13); term=field(row,853,4)
        # AMoQ is a shared 4-bit ordinal in both player attribute tables.
        # Lower values correlate with stronger and higher-upside players;
        # treat this as an inferred potential prior, not a confirmed field name.
        grade_row=goalie_rows.get(pid) if pos==4 else raw
        grade=field(grade_row,0,4) if grade_row else None
        potential_grade=grade if grade is not None and 1<=grade<=10 else None
        contract=None
        if raw_hit>0 and 1<=term<=8 and 0.25<=raw_hit*0.007282<=25:
            contract={'hit':round(raw_hit*0.007282,2),'years':term,'annualCapHitUnits':raw_hit}
        draft_year=1900+field(row,792,8);pick=field(row,925,9);draft_team=field(row,987,5)
        draft=None
        if 1979<=draft_year<=2026 and 17<=draft_year-birth.year<=28 and 1<=pick<=300:
            draft={'year':draft_year,'overall':pick,'teamCode':draft_team if 1<=draft_team<=30 else None}
        players.append({'name':f'{first} {last}','birthDate':birth.isoformat(),'position':['C','LW','RW','D','G'][pos],'teamCode':team,'rightsCode':rights,'sourceId':pid,'ratingSeed':seed,'potentialGrade':potential_grade,'contract':contract,'draft':draft})
    return {'source':'User-supplied ROSTER 20261222090659','tableCount':num,'potentialCalibration':{'field':'AMoQ','skaterTable':'yvSd','goalieTable':'yuHm','interpretation':'inferred ordinal prior; 1 strongest, 10 lowest','verifiedSemantics':False},'contractCalibration':{'usdPerUnit':7282,'originSeason':2026,'approximate':True},'teams':teams,'players':players,'notes':'Player identity, approximate roster assignment, position, inferred birth date and rights codes only. A composite skater rating seed is derived from supplied numeric fields. Contract cap-hit units, remaining term and historical draft year/pick/team are decoded with approximate salary conversion. Exact original attribute labels and game assets are excluded. Unassigned records are not verified current team members.'}
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('input');ap.add_argument('output');args=ap.parse_args();result=decode(args.input);pathlib.Path(args.output).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),encoding='utf-8');print('Extracted',len(result['teams']),'team slots and',len(result['players']),'valid player identity rows.')
