import {parseCMIF} from './cmif-parser.js';
import {mountEditionMap} from './edition-cube-map.js';

const byId = id => document.getElementById(id);
const placeItems = {'3076059':'Q1566967','3079273':'Q850676','2600996':'Q1692038','2778067':'Q250880'};
async function json(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error('Could not load ' + path);
    return response.json();
}
function personName(name) {
    return (name || '').split(', ').reverse().join(' ');
}
function partner(letter, authority, id) {
    return [letter.sender, letter.recipient, ...(letter.senders || []), ...(letter.recipients || [])]
        .some(person => person?.authority === authority && String(person.id) === id);
}
function makeLink(id, text, url) {
    const link = document.createElement('a');
    link.id = id;
    link.textContent = text;
    link.href = url;
    return link;
}
async function start() {
    const [hsa, nachlass, cache, land] = await Promise.all([
        json('data/hsa-letters.json'), parseCMIF('data/schoenbach.xml', null, {merge:false}),
        json('data/geonames_coordinates.json'), json('vendor/natural-earth/countries-110m.geo.json')
    ]);
    const records = [];
    for (const [dataset, edition, authority, identity] of [[hsa,'HSA','viaf','7520092'],[nachlass,'Nachlass','gnd','116859989']]) {
        for (const letter of dataset.letters.filter(item => partner(item,authority,identity))) {
            const place = letter.place_sent;
            const geo = place?.geonames_id;
            const coords = cache.coordinates[geo];
            const id = edition === 'Nachlass' ? new URL(letter.url).pathname.split('/').pop().replace(/\.html$/,'') : letter.id;
            records.push({id,edition,date:letter.date,year:letter.year,place:place?.name,geo,
                lon:coords?.lon,lat:coords?.lat, source:coords?.source || cache.meta.default_source,
                url:letter.url,from:personName(letter.sender?.name),to:personName(letter.recipient?.name)});
        }
    }
    records.sort((a,b) => String(a.date).localeCompare(String(b.date)) || a.id.localeCompare(b.id));
    const mapped = records.filter(r => Number.isFinite(r.lat) && Number.isFinite(r.lon) && Number.isFinite(r.year));
    const options = byId('records');
    for (const r of records) options.add(new Option(r.date + ' — ' + r.from + ' → ' + r.to,r.id));
    let scene;
    function choose(r, group = []) {
        options.value = r.id;
        byId('record-panel').hidden = false;
        byId('edition').textContent = r.edition === 'HSA' ? 'Hugo Schuchardt Archiv' : 'Nachlass Schönbach';
        byId('correspondents').textContent = r.from + ' → ' + r.to;
        byId('dateline').textContent = new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(r.date)) + '  /  ' + (r.geo ? r.place : 'Sending place unknown');
        const warning = byId('warning');
        warning.hidden = r.id !== 'schoenbach001';
        warning.textContent = warning.hidden ? '' : 'The letter says “Habrovan in Mähren”. The linked place is in Bohemia. Its position is disputed.';
        const provenance = byId('provenance');
        provenance.replaceChildren();
        if (r.geo && Number.isFinite(r.lat)) {
            const wikidata = r.source === 'wikidata';
            const url = placeItems[r.geo] && wikidata ? 'https://www.wikidata.org/wiki/'+placeItems[r.geo] : wikidata ? 'https://query.wikidata.org/#'+encodeURIComponent('SELECT ?place ?coordinate WHERE { ?place wdt:P1566 "'+r.geo+'" ; wdt:P625 ?coordinate. }') : 'https://sws.geonames.org/'+r.geo+'/about.rdf';
            provenance.append('CMIF place: ',makeLink('place-link',r.place,'https://www.geonames.org/'+r.geo),'; coordinates: ',makeLink('coord-source',wikidata ? 'Wikidata' : 'GeoNames',url));
        } else provenance.textContent = 'This record has no mapped sending place.';
        byId('edition-link').href = r.url;
        const siblings = byId('siblings');
        siblings.replaceChildren();
        if (group.length > 1) {
            const select = document.createElement('select');
            select.setAttribute('aria-label','Records at this mark');
            for (const other of group) select.add(new Option(other.date + ' — ' + other.id,other.id));
            select.value=r.id;
            select.onchange=()=>choose(group.find(item=>item.id===select.value),group);
            siblings.append(select);
        }
        scene?.select(r.id);
        const url = new URL(location.href);
        url.searchParams.set('record',r.id);
        history.replaceState(null,'',url);
    }
    scene = mountEditionMap(byId('map'), mapped.map(row => ({ ...row, series: row.edition })), land, group=>choose(group[0],group));
    const selectRecord = () => {
        const r = records.find(item=>item.id===options.value);
        if (r?.place === 'Kairo') scene.fit();
        if (r) choose(r);
    };
    options.onchange=selectRecord;
    for(const [id,fn] of [['turn-left',()=>scene.rotate(-0.18)],['turn-right',()=>scene.rotate(0.18)],['zoom-in',()=>scene.zoom(1.15)],['zoom-out',()=>scene.zoom(1/1.15)],['fit',()=>scene.fit()],['region',()=>scene.regional()]]) byId(id).onclick=fn;
    byId('count').textContent = mapped.length+' of '+records.length+' records have a year and mapped sending place. Fit all places to include Cairo.';
    const requested = new URL(location.href).searchParams.get('record');
    options.value= records.some(r=>r.id===requested)?requested:'schoenbach001';
    selectRecord();
}
start().catch(error=>{byId('count').textContent=error.message;});

