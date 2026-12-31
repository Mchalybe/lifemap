"""Rebuild OSM accommodation links from a local cache. Never publish raw tags."""
from pathlib import Path
import sys
import json,re,urllib.parse
s=json.loads(Path("docs/stays.js").read_text("utf8").split("=",1)[1].strip().rstrip(";"))
refs={h[6] for h in s}
l={}
for p in Path(sys.argv[1]).glob('hotels-*.json'):
 for x in json.loads(p.read_text('utf8'))['elements']:
  ref=x['type']+'/'+str(x['id'])
  if ref in refs:l[ref]=x['tags']
domains=set("""www.toyoko-inn.com www.apahotel.com www.gardenhotels.co.jp www.daiwaroynet.jp dormy-hotels.com www.hilton.com smile-hotels.com www.choice-hotels.jp koko-hotels.com www.superhotel.co.jp www.hotel-livemax.com www.route-inn.co.jp www.hotelmonterey.co.jp www.mystays.com www.tokyustay.co.jp www.viainn.com www.candeohotels.com www.tokyuhotels.co.jp richmondhotel.jp www.discoverasr.com ninehours.co.jp www.marriott.com www.hankyu-hotel.com mimaruhotels.com www.royalparkhotels.co.jp www.ihg.com sotetsu-hotels.com www.theb-hotels.com www.hotel-prezio.co.jp www.hotelforza.jp hoshinoresorts.com www.thesharehotels.com www.jrk-hotels.co.jp www.hotelmets.jp iconia.co.jp www.solarehotels.com www.jr-inn.jp www.hotelkeihan.co.jp""".split())
out={}
for ref,tags in l.items():
 raw=tags.get('website') or tags.get('contact:website','')
 if not re.fullmatch(r'https://[a-z0-9.-]+/[a-zA-Z0-9._/-]*(?:[?#].*)?',raw):continue
 url=urllib.parse.urlsplit(raw)
 if url.hostname not in domains or '..' in url.path or url.path.startswith('//'):continue
 out[ref]='https://'+url.hostname+url.path
assert out
Path('docs/hotel-sites.js').write_bytes(('// © OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright\nwindow.hotelSites='+json.dumps(out,sort_keys=True,indent=1)+';\n').encode())
print(len(out),'accommodation links')
