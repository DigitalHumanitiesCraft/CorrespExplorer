import {openAtlasExample, openAtlasData} from './js/atlas-data.js';
import {atlasExchangePairs} from './js/atlas-exchanges.js';
import {renderAtlasLetterEvidence} from './js/atlas-records.js';

const mode = location.pathname.split('/')[1];
const titles = {zeit:'Briefnachweise nach Versandjahr', paare:'Briefwechsel erkunden', belege:'Briefnachweise lesen'};
const names = {hsa:'Hugo Schuchardt Archiv', triangle:'Humboldt, Gauß und Bessel', schoenbach:'Fünf Briefe aus dem Nachlass Schönbach'};
const fmt = new Intl.NumberFormat('de');
function el(tag, text) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    return item;
}
function link(text, dataset, fields) {
    const a = el('a',text);
    a.href = 'atlas.html?' + new URLSearchParams({dataset,...fields});
    return a;
}
function years(box, id, data) {
    const track = el('div');
    track.className = 'year-track';
    const select = el('select');
    select.setAttribute('aria-label', 'Versandjahr öffnen, '+names[id]);
    select.add(new Option('Jahr auswählen',''));
    const first = data.years[0][0], last = data.years.at(-1)[0];
    track.style.gridTemplateColumns = 'repeat('+(last-first+1)+',1fr)';
    const max = Math.max(...data.years.map(([,n])=>n));
    for (const [year,n] of data.years) {
        const label = year+' ('+fmt.format(n)+' '+(n===1?'Nachweis':'Nachweise')+')';
        const mark = link('',id,{view:'time',from:year,to:year});
        mark.setAttribute('aria-label',label);
        mark.title = label;
        mark.tabIndex = -1;
        mark.style.gridColumn = year-first+1;
        mark.style.setProperty('--height',n/max*100+'%');
        track.append(mark);
        select.add(new Option(label,mark.href));
    }
    select.onchange = () => {if(select.value) location.assign(select.value);};
    const axis=el('div');axis.className='axis';
    axis.append(el('span',String(first)),el('span',String(last)));
    const alternatives = el('details');
    alternatives.append(el('summary','Versandjahr auswählen'));
    const options=el('ul');
    for(const [year,n] of data.years) {
        const item=el('li');
        item.append(link(year+' ('+fmt.format(n)+')',id,{view:'time',from:year,to:year}));
        options.append(item);
    }
    alternatives.append(options);
    const picker = data.years.length<=5 ? alternatives : select;
    const caption = 'Höchster Balken: '+fmt.format(max)+(max===1?' Nachweis':' Nachweise')+'.';
    const coverage = data.undated ? ' Ohne eindeutiges Jahr: '+fmt.format(data.undated)+'.' : '';
    box.append(el('p',caption+coverage),track,axis,picker);
}
function pairs(box,id,rows) {
    const all = atlasExchangePairs(rows);
    const list = el('ul');
    for (const pair of all.slice(0,3)) {
        const li=el('li');
        li.append(link(pair.label+' ('+fmt.format(pair.count)+')',id,{view:'exchanges',pair:pair.key}));
        list.append(li);
    }
    box.append(el('p','Häufigste belegte Briefwechsel'),list,link('Alle Briefwechsel',id,{view:'exchanges'}));
}
const dialog = document.querySelector('#record');
dialog.querySelector('button').onclick = () => dialog.close();
function register(box,id,rows) {
    const ordered=[...rows].sort((a,b)=>(a.date || 'z').localeCompare(b.date || 'z') || a.id.localeCompare(b.id));
    const details=el('details');
    details.append(el('summary',fmt.format(rows.length)+' Nachweise durchsehen'));
    const list=el('ol');
    const more=el('button','Weitere Nachweise');
    let offset=0;
    function appendPage() {
        for (const row of ordered.slice(offset,offset+12)) {
            const button=el('button',(row.date || 'Ohne Datum')+'  '+row.from+' → '+row.to);
            button.className='record-button';
            button.onclick=()=>{
                const article=dialog.querySelector('article');
                article.innerHTML=renderAtlasLetterEvidence(row);
                const title=el('h2',row.from+' → '+row.to);
                title.id='study-record-title';
                article.prepend(title);
                dialog.setAttribute('aria-labelledby',title.id);
                dialog.showModal();
            };
            const li=el('li');li.append(button);list.append(li);
        }
        offset+=12;
        more.hidden=offset>=ordered.length;
    }
    more.onclick=appendPage;
    appendPage();
    details.append(list,more);
    if (rows.length<=12) details.open=true;
    if (!details.open && ordered.length) {
        const first=ordered[0];
        box.append(el('p','Erster Eintrag: '+(first.date || 'Ohne Datum')+', '+first.from+' → '+first.to));
    }
    box.append(details,link('Auswahl in der Jahresgrafik eingrenzen',id,{view:'time'}));
}
const headline=document.querySelector('#title');
headline.textContent=titles[mode];
document.title=headline.textContent+' | CorrespExplorer';
const profileResponse=await fetch('data/atlas/example-profiles.json');
const profiles=await profileResponse.json();
const resources=mode==='zeit'?null:openAtlasData();
await Promise.all(Object.entries(names).map(async ([id,name])=>{
    const group=el('section'), heading=el('h2'), body=el('div');
    const view=mode==='paare'?'exchanges':'time';
    heading.append(link(name,id,{view}));
    const profile=profiles[id], total=profile.undated+profile.years.reduce((sum,[,n])=>sum+n,0);
    group.append(heading);
    if(mode!=='belege') group.append(el('p',fmt.format(total)+' Briefnachweise'));
    group.append(body);
    document.querySelector('#holdings').append(group);
    if(mode==='zeit') {years(body,id,profile);return;}
    body.setAttribute('aria-busy','true');
    try {
        const rows=await openAtlasExample(id,(await resources).cache);
        if(mode==='paare') pairs(body,id,rows);
        else register(body,id,rows);
    } catch {body.append(el('p','Nachweise konnten nicht geladen werden. Der Bestand ist über seinen Titel erreichbar.'));}
    finally {body.removeAttribute('aria-busy');}
}));
