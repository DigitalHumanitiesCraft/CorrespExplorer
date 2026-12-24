import json,datetime,sys
d=json.load(open('docs/data/hsa-letters.json',encoding='utf8'));out=[]
def t(l):
    x=l.get('date')
    if not x or not l.get('year'):return None
    y=int(x[:4]);m=int(x[5:7]) if len(x)>=7 else 7;dd=int(x[8:10]) if len(x)>=10 else 15
    return round(y+(datetime.date(y,m,dd)-datetime.date(y,1,1)).days/365.25,3)
for l in d['letters']:
    s=l['sender']['name'];o=l['sender'].get('id')=='261931943';p=[l['recipient']['name']] if o else [s]
    pl=l.get('place_sent') or {}
    out.append([p[0],1 if o else 0,t(l),l['datePrecision'],pl.get('name'),pl.get('lat'),pl.get('lon'),(l.get('language') or {}).get('label'),[z['label'] for z in (l['mentions'].get('subjects') or [])]])
json.dump(out,open(sys.argv[1],'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(len(out))
