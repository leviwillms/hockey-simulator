"""Build Rink Office's original scoreboard font from its approved 5×7 glyphs.
The distributed TTF is included; regenerating it is optional and needs fonttools.
"""
import re, unicodedata
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
root=Path(__file__).resolve().parent.parent
source=(root/'tools/rink-bitmap.cjs').read_text()
bitmap={a or b:c.split('/') for a,b,c in re.findall(r"(?:([A-Z])|'([^']+)')\s*:\s*'([01/]+)'",source)}
assert set("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789") <= set(bitmap), len(bitmap)
bitmap.update({"'":['1','1','0','0','0','0','0'],"’":['1','1','0','0','0','0','0'],"(":['01','10','10','10','10','10','01'],")":['10','01','01','01','01','01','10'],"!":['11','11','11','11','11','00','11'],"?":['01110','11011','00011','00110','00100','00000','00100'],"—":['00000','00000','00000','11111','00000','00000','00000'],"·":['00','00','00','11','00','00','00'],"#":['01010','01010','11111','01010','11111','01010','01010']})
grid=100; cmap={}; gly={}; metrics={}
# pixel rectangles use exact coordinates in the em; accents and lowercase aliases
# are included without rendering any body text in the pixel font.
def make_glyph(rows,accent=None):
 pen=TTGlyphPen(None);w=len(rows[0])
 def cell(x,y):
  pen.moveTo((x,y));pen.lineTo((x,y+grid));pen.lineTo((x+grid,y+grid));pen.lineTo((x+grid,y));pen.closePath()
 for i,row in enumerate(rows):
  for j,on in enumerate(row):
   if on=='1':cell(j*grid,(6-i)*grid)
 if accent:
  mid=(w//2)*grid
  if accent in ('\u0301','\u0300'):cell(mid,800);cell(mid+(grid if accent=='\u0301' else -grid),900)
  elif accent=='\u0308':cell(max(0,mid-grid),800);cell(min((w-1)*grid,mid+grid),800)
  elif accent=='\u030a':cell(mid,800);cell(mid,900)
  elif accent=='\u030c':cell(mid,800);cell(max(0,mid-grid),900);cell(min((w-1)*grid,mid+grid),900)
  elif accent=='\u0302':cell(mid,900);cell(max(0,mid-grid),800);cell(min((w-1)*grid,mid+grid),800)
  elif accent=='\u0303':cell(mid,900);cell(max(0,mid-grid),800);cell(min((w-1)*grid,mid+grid),800)
  elif accent=='\u0327':cell(mid,-100);cell(max(0,mid-grid),-200)
  elif accent=='\u0304':cell(max(0,mid-grid),800);cell(mid,800);cell(min((w-1)*grid,mid+grid),800)
 return pen.glyph(),(w+1)*grid
pen=TTGlyphPen(None);gly['.notdef']=pen.glyph();metrics['.notdef']=(600,0)
for c,rows in bitmap.items():
 name='uni%04X'%ord(c);g,adv=make_glyph(rows);gly[name]=g;metrics[name]=(adv,0);cmap[ord(c)]=name
 if c.isascii() and c.isalpha():cmap[ord(c.lower())]=name
for i in range(0xC0,0x180):
 c=chr(i);n=unicodedata.normalize('NFD',c.upper())
 if len(n)==2 and n[0] in bitmap and n[1] in ['\u0300','\u0301','\u0302','\u0303','\u0304','\u0308','\u030a','\u030c','\u0327']:
  name='uni%04X'%i;g,adv=make_glyph(bitmap[n[0]],n[1]);gly[name]=g;metrics[name]=(adv,0);cmap[i]=name
fb=FontBuilder(1000,isTTF=True);fb.setupGlyphOrder(list(gly));fb.setupCharacterMap(cmap);fb.setupGlyf(gly);fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=1000,descent=-200);fb.setupNameTable({'familyName':'Rink Office Pixel','styleName':'Regular','uniqueFontIdentifier':'RinkOfficePixel-Regular-1','fullName':'Rink Office Pixel Regular','psName':'RinkOfficePixel-Regular','version':'Version 1.0'})
fb.setupOS2(sTypoAscender=1000,sTypoDescender=-200,usWinAscent=1000,usWinDescent=200,sxHeight=700,sCapHeight=700)
fb.setupPost();fb.setupMaxp();fb.save(root/'assets/fonts/RinkOfficePixel-Regular.ttf')
print('Built original Rink Office Pixel:',len(gly),'glyphs;',len(cmap),'mapped characters')
