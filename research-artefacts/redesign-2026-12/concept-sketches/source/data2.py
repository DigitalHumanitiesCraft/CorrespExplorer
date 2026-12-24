# Reduces the published HSA file to what the revised sketch draws; letters keep their real ids.
import json,sys
S='261931943'
L=json.load(open('docs/data/hsa-letters.json',encoding='utf8'))['letters']; out=[]
for l in L:
    o=l['sender'].get('id')==S; p=l['recipient'] if o else l['sender']; pl=l.get('place_sent') or {}
    out.append(dict(i=l['id'].split('.')[-1],k=p.get('id') or p['name'],n=p['name'],o=int(o),d=l['date'] if l['year'] else None,y=l['year'],p=l['datePrecision'],pl=pl.get('name'),pi=pl.get('geonames_id'),la=pl.get('lat'),lo=pl.get('lon'),g=(l.get('language') or {}).get('label'),
      s=[z['label'] for z in l['mentions'].get('subjects') or []],m=[z['name'] for z in l['mentions'].get('persons') or []]))
json.dump(out,open(sys.argv[1],'w',encoding='utf8'),ensure_ascii=False,separators=(',',':')); print(len(out))
