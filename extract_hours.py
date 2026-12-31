"""Optional offline import. Keep only hours/floor data for exact existing OSM shop IDs."""
import json,sys
from pathlib import Path

def extract(cache,root):
    shops=json.loads((root/'meals.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
    matched={s['ref'] for row in shops.values() for s in row}
    found={}
    for path in sorted([*cache.glob('food-*.json'),*cache.glob('dining-*.json')]):
        data=json.loads(path.read_text('utf8'))
        stamp=data['osm3s']['timestamp_osm_base'][:10]
        for x in data['elements']:
            key=f"{x['type']}/{x['id']}"
            if key not in matched:continue
            tags=x.get('tags',{})
            hours=tags.get('opening_hours','')
            if hours and stamp>=found.get(key,['',''])[1]:
                found[key]=[hours,stamp]
    if not found:raise ValueError('No matching OSM opening hours')
    (root/'meal-hours.js').write_bytes(('// © OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright\nwindow.mealHours='+json.dumps(found,ensure_ascii=False,separators=(',',':'),sort_keys=True)+';\n').encode())
    print(len(found),'distinct restaurants with hours;',sum(s['ref'] in found for row in shops.values() for s in row),'routes')
if __name__=='__main__':extract(Path(sys.argv[1]),Path(__file__).resolve().parent/'docs')
