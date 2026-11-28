import { openAtlasData, importAtlasFiles, authorityOptions, fitImportedData, exportAtlasRows } from './atlas-data.js';
import { drawAtlas, drawAtlasMotion, prepareAtlasMotion } from './atlas-renderer.js';
import { downloadFile, personKey, safeUrl } from './utils.js';
import { NO_LANGUAGE, computeLanguageColors, languageLabel, registerLanguageLabels } from './constants.js';

const $ = id => document.getElementById(id);
const svg = $('map');
const popover = $('records');
const params = new URLSearchParams(location.search);
const datasets = {
    triangle: {
        bounds: [-1.8, 24, 44, 57], years: [1804, 1854], type: 'Briefwechsel',
        series: [['0','Humboldt–Gauß','#25668c'],['1','Humboldt–Bessel','#9b4635'],['2','Gauß–Bessel','#247561']],
        labels: ['Paris','Berlin','Göttingen','Königsberg','Bremen'],
        point: {geo:'554234',year:1835}
    },
    hsa: {
        bounds: [-13, 31, 35, 58], years: [1859, 1927], type: 'Briefsprachen',
        series: [['de','Deutsch','#0876a8'],['fr','Französisch','#a46e00'],['it','Italienisch','#188264'],['es','Spanisch','#a8598a'],['other','Weitere oder unbekannt','#737063']],
        labels: ['Paris','Berlin','Graz','Madrid','London','Wien','Budapest','Neapel','Lissabon','Prag'],
        point: {geo:'2778067',year:1913}
    }
};
const short = new Map(Object.entries({
    'Alexander von Humboldt':'Humboldt','Carl Friedrich Gauss':'Gauß','Gauss, Carl Friedrich':'Gauß',
    'Friedrich Wilhelm Bessel':'Bessel','Bessel, Friedrich Wilhelm':'Bessel'
}));
const text = (id,value) => {$(id).textContent = value;};
const fold = s => String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const num = n => new Intl.NumberFormat('de-DE').format(n);
const exactDate = /^\d{4}-\d{2}-\d{2}$/;
function dateLabel(r) {
    if (exactDate.test(r.date??'')) return r.date.split('-').reverse().join('.');
    return r.date || r.originalDate || (r.year ? String(r.year) : 'Ohne Datum');
}
function direction(r) {
    return (short.get(r.from)||r.from) + ' → ' + (short.get(r.to)||r.to);
}
function element(name, attrs, caption) {
    const node=document.createElement(name);
    Object.assign(node,attrs);
    if (caption!==undefined) node.textContent=caption;
    return node;
}
let data, land, coordinateCache, dataset, config, series, from, to, place;
let selectedRows=[], dataGroups={}, excluded=null, qualityLimit=40;
let point, rowsAtPoint = [], selectedLetter, hovered, focusKey;
let camera = {yaw:-.39,pitch:.47,zoom:1,dx:0,dy:0,top:false};
let groups = [], scenePoints=new Map(), totals = {};
let shapeFrame, floorRings, knownPlaces;
let drag=null, moved=false, scheduled=0, settle=0;
let viewport={width:1080,height:650,ratio:1};
let motion;

const roles = ['sender','recipient','mention','topic'];
const letterFilters = () => ({
    sender:$('sender').value,recipient:$('recipient').value,mention:$('mention').value,topic:$('topic').value
});
const keyFor = topic => topic.id||topic.uri||topic.label||topic.name||'';
function topicOptions(rows) {
    const values=new Map();
    for(const r of rows)for(const t of r.topics){const key=keyFor(t);if(key)values.set(key,t.label||t.name||key);}
    return [...values].sort((a,b)=>a[1].localeCompare(b[1],'de'));
}
function fillOptionField(id,options){
    $(id).replaceChildren(new Option('Alle',''),...options.map(([key,label])=>new Option(label,key)));
}
function loadDataset(id, selected, restore=false) {
    dataset=id;
    config=datasets[id];
    $('dataset').value=id;
    const choices=config.series.map(([key,label,color])=>{
        const input=element('input',{type:'checkbox',value:key,checked:true});
        const swatch=element('span',{className:'swatch'});
        swatch.style.setProperty('--swatch',color);
        const row=element('label',{});
        row.append(input,swatch,label);
        return row;
    });
    if(id==='hsa'&&choices.length>7){
        const additional=element('details',{});
        const known=choices.filter(label=>label.querySelector('input').value!==NO_LANGUAGE);
        const missing=choices.filter(label=>label.querySelector('input').value===NO_LANGUAGE);
        additional.append(element('summary',{},'Weitere Sprachen'),...known.slice(6));
        $('series').replaceChildren(...known.slice(0,6),additional,...missing);
    }else $('series').replaceChildren(...choices);
    text('filter-title',config.type);
    from=config.years[0];to=config.years[1];place='';
    fillOptionField('sender',authorityOptions(data[id],'senders'));
    fillOptionField('recipient',authorityOptions(data[id],'recipients'));
    const mentions=authorityOptions(data[id],'mentions'),topics=topicOptions(data[id]);
    $('mention-filter').hidden=!mentions.length;
    $('topic-filter').hidden=!topics.length;
    fillOptionField('mention',mentions);
    fillOptionField('topic',topics);
    $('share').disabled=id==='imported';
    $('csv').disabled=false;
    $('json').disabled=false;
    $('from').value=from;$('to').value=to;
    for (const id of ['from','to']) {
        $(id).min=from;$(id).max=to;$(id).step=1;
    }
    const [west,east,south,north]=config.bounds;
    knownPlaces=new Map();
    for(const row of data[id]) {
        if(!row.year||!row.coordinate)continue;
        const {lon,lat}=row.coordinate;
        if(lon>=west&&lon<=east&&lat>=south&&lat<=north)knownPlaces.set(row.geo,{name:row.place,lat,lon});
    }
    $('place').replaceChildren(new Option('Alle Orte',''),...[...knownPlaces].sort((a,b)=>a[1].name.localeCompare(b[1].name,'de')).map(([geo,site])=>new Option(site.name,geo)));
    floorRings=land.features.flatMap(f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)
        .filter(polys=>polys[0].some(([x,y])=>x>west-15&&x<east+15&&y>south-15&&y<north+15)).map(p=>p[0]);
    point = selected && config.point ? {...config.point} : null;
    if(restore){
        const keys=params.get('series')?.split(',');
        if(keys)for(const input of $('series').querySelectorAll('input'))input.checked=keys.includes(input.value);
        for(const name of ['from','to','place',...roles]){
            const value=params.get(name);
            if(value!==null)$(name).value=value;
        }
        if(params.has('geo'))point={geo:params.get('geo'),year:params.get('year')?Number(params.get('year')):null};
    }
    selectedLetter=null;
    $('search').value='';
    resetCamera(false);
    filter();
}
function filter() {
    series=new Set([...$('series').querySelectorAll('input:checked')].map(c=>c.value));
    from=Number($('from').value || config.years[0]);
    to=Number($('to').value || config.years[1]);
    if (to<from) [from,to]=[to,from];
    place=$('place').value;
    const buckets=new Map();
    const bySite=new Map();
    totals={eligible:0,mapped:0};
    selectedRows=[];
    dataGroups={year:[],coordinates:[],outside:[],mapped:[]};
    const requested=letterFilters();
    const contains=(group,key)=>!key||group.some(person=>personKey(person)===key);
    const limitedYears=from!==config.years[0]||to!==config.years[1];
    for (const r of data[dataset]) {
        if (!series.has(r.series)||(place&&r.geo!==place))continue;
        if (!contains(r.senders,requested.sender)||!contains(r.recipients,requested.recipient)||!contains(r.mentions,requested.mention))continue;
        if(requested.topic&&!r.topics.some(t=>keyFor(t)===requested.topic))continue;
        if (limitedYears && (!r.year || r.year<from || r.year>to))continue;
        totals.eligible++;
        selectedRows.push(r);
        const status=statusFor(r);
        dataGroups[status].push(r);
        if(status!=='mapped')continue;
        totals.mapped++;
        const key=r.geo+'|'+r.year;
        if (!buckets.has(key))buckets.set(key,{geo:r.geo,year:r.year,rows:[]});
        buckets.get(key).rows.push(r);
        if (!bySite.has(r.geo))bySite.set(r.geo,[]);
        bySite.get(r.geo).push(r);
    }
    groups=[...buckets.values()];
    shapeFrame={buckets,bySite};
    prepareMotion();
    if(point && !pointRows().length) {
        point=null;
        selectedLetter=null;
    }
    if(selectedLetter && !pointRows().some(r=>r.id===selectedLetter.id)) selectedLetter=null;
    refresh();
}
function statusFor(row){
    if(!row.year)return 'year';
    if(!row.coordinate)return 'coordinates';
    return knownPlaces.has(row.geo)?'mapped':'outside';
}
function pointRows() {
    if(!point)return [];
    return point.year===null ? shapeFrame.bySite.get(point.geo)||[] : shapeFrame.buckets.get(point.geo+'|'+point.year)?.rows||[];
}
function resetCamera(top=camera.top) {
    camera={yaw:top?0:-.39,pitch:top?Math.PI/2:.47,zoom:1,dx:0,dy:0,top};
}
function draw() {
    scenePoints=drawAtlas(svg,{
        camera,viewport,config,dataset,floorRings,knownPlaces,point,
        bySite:shapeFrame.bySite,groups,pointRows:pointRows()
    });
}
function pin(node,anchor) {
    if(!anchor||node.hidden)return;
    const stage=$('stage').getBoundingClientRect(),m=anchor.getBoundingClientRect();
    let x=m.right-stage.left+12;
    if (x+node.offsetWidth>stage.width-8) x=m.left-stage.left-node.offsetWidth-12;
    const y=m.top-stage.top-20;
    node.style.left=Math.max(8,Math.min(stage.width-node.offsetWidth-8,x))+'px';
    node.style.top=Math.max(8,Math.min(stage.height-node.offsetHeight-8,y))+'px';
}
function anchor() { return point&&scenePoints.get(point.geo+'|'+point.year); }
function renderList() {
    const term=fold($('search').value.trim());
    const hits=rowsAtPoint.filter(r=>!term||fold(direction(r)+' '+r.date+' '+dateLabel(r)).includes(term));
    text('list-count',term?num(hits.length)+' von '+num(rowsAtPoint.length)+' Nachweisen':num(rowsAtPoint.length)+(rowsAtPoint.length===1?' Nachweis':' Nachweise'));
    const colors=new Map(config.series.map(([id,,color])=>[id,color]));
    const entries=hits.map(r=>{
        const li=element('li',{});
        const button=element('button',{type:'button'});
        button.dataset.record=r.id;
        const swatch=element('span',{className:'swatch'});
        swatch.style.setProperty('--swatch',colors.get(r.series));
        button.append(swatch,element('time',{},dateLabel(r)),element('span',{className:'people'},direction(r)));
        li.append(button);
        return li;
    });
    $('record-list').replaceChildren(...entries);
    pin(popover,anchor());
}
function paintPopover() {
    popover.hidden=!point;
    if (!point)return;
    const site=knownPlaces.get(point.geo);
    text('point-title',site.name+(point.year===null?'':', '+point.year));
    rowsAtPoint=pointRows().slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))||a.id.localeCompare(b.id));
    $('list-view').hidden=Boolean(selectedLetter);
    $('detail').hidden=!selectedLetter;
    $('search-label').hidden=rowsAtPoint.length<=6;
    if(selectedLetter){
        const r=selectedLetter;
        text('letter-title',direction(r));
        text('letter-date',dateLabel(r)+' | '+r.place);
        text('letter-bib',r.bib+(r.key?' | Brief Nr. '+r.key:''));
        const uncertain=r.placeUncertain?'Absendeort erschlossen oder unsicher. ':'';
        const dateNotes={year:'Datierung nur auf das Jahr',month:'Datierung nur auf den Monat',range:'Datumsintervall',unknown:'Kein genaues Versanddatum'};
        text('precision',[uncertain,dateNotes[r.datePrecision],r.dateCertainty==='low'?'Datierung unsicher':''].filter(Boolean).join(' '));
        $('precision').hidden=!$('precision').textContent;
        const coordinateLink=r.geo?'https://www.geonames.org/'+encodeURIComponent(r.geo):null;
        const coord=$('coord');
        coord.replaceChildren(document.createTextNode(r.coordinate?'Koordinaten: '+r.coordinate.source+' über ':''));
        if(coordinateLink&&r.coordinate){
            const link=element('a',{href:coordinateLink},'GeoNames '+r.geo);
            coord.append(link);
        }
        coord.hidden=!r.coordinate;
        const link=$('source');
        const url=safeUrl(r.url)||safeUrl(r.source);
        link.hidden=!url;
        if(url)link.href=url;
        link.textContent=r.url?'Brief in der Edition öffnen ↗':'CMIF-Quelle öffnen ↗';
    } else renderList();
    pin(popover,anchor());
}
function refresh() {
    endMotion();
    $('hover').hidden=true;
    hovered=null;
    draw();
    paintPopover();
    const focusedYear=camera.top&&point?.year;
    text('reading',camera.top?'Absendeorte '+(focusedYear||from+'–'+to)+' | Größter Kreis: '+num(Number(svg.dataset.maxCount))+' Nachweise':'Höhe: Versandjahr | Breitere Marken: mehr Nachweise');
    text('coverage',focusedYear?num(Number(svg.dataset.plotted))+' in der Jahresansicht | Datenlage ▴':num(totals.mapped)+' von '+num(totals.eligible)+' auf der Karte ▴');
    $('csv').disabled=!selectedRows.length;
    $('json').disabled=!selectedRows.length;
    $('top').setAttribute('aria-pressed',camera.top);
    $('oblique').setAttribute('aria-pressed',!camera.top);
}
function choose(mark) {
    const geo=mark.dataset.geo;
    let year=mark.dataset.year?Number(mark.dataset.year):null;
    if(camera.top&&point?.geo===geo&&point.year!==null)year=point.year;
    if(camera.top&&from===to)year=from;
    point={geo,year};
    selectedLetter=null;
    $('search').value='';
    refresh();
    $('close').focus({preventScroll:true});
}
function closePanel() {
    const key=point?.geo+'|'+(camera.top?null:point?.year);
    point=null;
    selectedLetter=null;
    refresh();
    const mark=scenePoints.get(key);
    (mark||svg).focus({preventScroll:true});
}
function prepareMotion() {
    motion=prepareAtlasMotion({config,groups,knownPlaces,bySite:shapeFrame.bySite,dataset});
}
function renderMotion() {
    drawAtlasMotion($('motion'),{config,camera,viewport,floorRings,point,dataset,motion});
}
function endMotion() {
    clearTimeout(settle);
    if(scheduled){cancelAnimationFrame(scheduled);scheduled=0;}
    $('stage').classList.remove('moving');
}
function finishMotion() {
    if(!$('stage').classList.contains('moving'))return;
    endMotion();
    draw();
    pin(popover,anchor());
}
function queueDraw() {
    clearTimeout(settle);
    if(!drag)settle=setTimeout(finishMotion,130);
    if(!scheduled)scheduled=requestAnimationFrame(()=>{
        scheduled=0;
        renderMotion();
        $('stage').classList.add('moving');
    });
}
function zoomBy(factor) {
    camera.zoom=Math.min(3.5,Math.max(.65,camera.zoom*factor));
    queueDraw();
}
function toggleSidebar(open) {
    $('sidebar').hidden=!open;
    $('toggle').setAttribute('aria-expanded',open);
    fitViewport();
}
function hoverMark(mark) {
    if(mark===hovered)return;
    hovered=mark;
    $('hover').hidden=!mark||mark===anchor();
    if(!$('hover').hidden) {
        text('hover',mark.getAttribute('aria-label'));
        pin($('hover'),mark);
    }
}
svg.addEventListener('click',e=>{
    const mark=e.target.closest('.mark');
    if(mark&&!moved)choose(mark);
});
svg.addEventListener('pointerover',e=>{if(!drag)hoverMark(e.target.closest('.mark'));});
svg.addEventListener('pointerleave',()=>hoverMark(null));
svg.addEventListener('focusin',e=>hoverMark(e.target.closest('.mark')));
svg.addEventListener('focusout',()=>hoverMark(null));
svg.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    moved=false;
    drag={x:e.clientX,y:e.clientY,dx:camera.dx,dy:camera.dy,yaw:camera.yaw,pitch:camera.pitch};
});
svg.addEventListener('pointermove',e=>{
    if(!drag||!e.buttons)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!moved&&Math.hypot(dx,dy)<4)return;
    moved=true;
    hoverMark(null);
    if(!svg.hasPointerCapture(e.pointerId))svg.setPointerCapture(e.pointerId);
    if(camera.top||e.shiftKey) {
        const scale=svg.getScreenCTM().a || 1;
        camera.dx=drag.dx+dx/scale;camera.dy=drag.dy+dy/scale;
    } else {
        camera.yaw=drag.yaw+dx*.007;camera.pitch=Math.min(1.48,Math.max(.12,drag.pitch+dy*.006));
    }
    queueDraw();
});
svg.addEventListener('pointerup',()=>{drag=null;if(scheduled||$('stage').classList.contains('moving')){clearTimeout(settle);settle=setTimeout(finishMotion,35);}setTimeout(()=>{moved=false;},0);});
svg.addEventListener('pointercancel',()=>{drag=null;moved=false;finishMotion();});
svg.addEventListener('wheel',e=>{e.preventDefault();zoomBy(e.deltaY<0?1.12:1/1.12);},{passive:false});
svg.addEventListener('keydown',e=>{
    const mark=e.target.closest('.mark');
    if(mark&&['Enter',' '].includes(e.key)){e.preventDefault();choose(mark);return;}
    const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(['+','-'].includes(e.key)){e.preventDefault();zoomBy(e.key==='+'?1.15:1/1.15);}
    if(moves[e.key]){
        e.preventDefault();
        const [dx,dy]=moves[e.key];
        if(camera.top||e.shiftKey){camera.dx+=dx*23;camera.dy+=dy*23;}
        else{camera.yaw+=dx*.15;camera.pitch=Math.max(.12,Math.min(1.48,camera.pitch-dy*.10));}
        queueDraw();
    }
});
$('oblique').onclick=()=>{
    resetCamera(false);refresh();
};
$('top').onclick=()=>{resetCamera(true);refresh();};
$('reset-camera').onclick=()=>{resetCamera();refresh();};
$('close').onclick=closePanel;
$('records').addEventListener('keydown',e=>{if(e.key==='Escape')closePanel();});
$('record-list').onclick=e=>{
    const id=e.target.closest('button')?.dataset.record;
    if(!id)return;
    focusKey=id;
    selectedLetter=rowsAtPoint.find(r=>r.id===id);
    paintPopover();
    $('back').focus({preventScroll:true});
};
$('back').onclick=()=>{
    selectedLetter=null;
    paintPopover();
    const button=$('record-list').querySelector('button[data-record="'+CSS.escape(focusKey)+'"]');
    button?.focus({preventScroll:true});
};
$('search').oninput=renderList;
$('series').onchange=filter;
for(const id of ['from','to','place',...roles])$(id).onchange=filter;
$('reset').onclick=()=>{
    for(const c of $('series').querySelectorAll('input'))c.checked=true;
    $('from').value=config.years[0];$('to').value=config.years[1];$('place').value='';
    for(const id of roles)$(id).value='';
    filter();
};
$('dataset').onchange=()=>loadDataset($('dataset').value,false);
$('toggle').onclick=()=>toggleSidebar($('sidebar').hidden);
$('collapse').onclick=()=>{toggleSidebar(false);$('toggle').focus();};
function fitViewport() {
    const width=svg.clientWidth,height=svg.clientHeight;
    if(!width||!height||(width===viewport.width&&height===viewport.height))return;
    const ratio=Math.min(devicePixelRatio,2);
    viewport={width,height,ratio};
    svg.setAttribute('viewBox','0 0 '+width+' '+height);
    const canvas=$('motion');
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    if(config)refresh();
}
window.addEventListener('resize',fitViewport);
fitViewport();
const reasonLabel={
    year:'Ohne zugewiesenes Versandjahr',
    coordinates:'Ohne kartierbaren Absendeort',
    outside:'Außerhalb des geografischen Ausschnitts'
};
function renderQuality() {
    const term=fold($('quality-search').value.trim());
    const rows=(dataGroups[excluded]||[]).filter(r=>!term||fold(direction(r)+' '+dateLabel(r)+' '+r.place).includes(term));
    text('quality-count',num(rows.length)+' Nachweise');
    $('quality-more').hidden=rows.length<=qualityLimit;
    $('quality-results').replaceChildren(...rows.slice(0,qualityLimit).map(r=>{
        const item=element('li',{});
        item.append(element('strong',{},direction(r)),document.createTextNode(' | '+dateLabel(r)+(r.place?' | '+r.place:'')+' | '+r.bib+(r.key?' | Brief Nr. '+r.key:'')));
        const url=safeUrl(r.url)||safeUrl(r.source);
        if(url)item.append(' ',element('a',{href:url},r.url?'Editionsbeleg':'CMIF-Quelle'));
        return item;
    }));
}
$('coverage').onclick=()=>{
    $('quality-items').replaceChildren(...Object.entries(reasonLabel).map(([id,label])=>{
        const item=element('li',{}), button=element('button',{type:'button'},label+' ('+num(dataGroups[id]?.length||0)+')');
        button.onclick=()=>{
            excluded=id;
            qualityLimit=40;
            $('quality-selection').hidden=false;
            $('quality-search').value='';
            renderQuality();
            $('quality-search').focus();
        };
        item.append(button);
        return item;
    }));
    $('quality-selection').hidden=true;
    $('quality').showModal();
};
$('dismiss-quality').onclick=()=>$('quality').close();
$('quality-search').oninput=()=>{qualityLimit=40;renderQuality();};
$('quality-more').onclick=()=>{qualityLimit+=40;renderQuality();};
function snapshot() {
    return {dataset,from,to,place,series:[...series],...letterFilters(),point,camera:camera.top?'top':'oblique'};
}
for(const type of ['csv','json'])$(type).onclick=()=>{
    const currentRows=point?pointRows():selectedRows;
    downloadFile(exportAtlasRows(currentRows,statusFor,snapshot(),type),'correspexplorer-auswahl.'+type,
        type==='csv'?'text/csv;charset=utf-8':'application/json');
};
$('share').onclick=async()=>{
    const url=new URL(location.href);
    const state=snapshot();
    url.search='';
    for(const key of ['dataset','from','to','place','sender','recipient','mention','topic','camera']){
        if(state[key])url.searchParams.set(key,state[key]);
    }
    url.searchParams.set('series',state.series.join(','));
    if(point){
        url.searchParams.set('geo',point.geo);
        if(point.year!==null)url.searchParams.set('year',point.year);
    }
    if(selectedLetter)url.searchParams.set('record',selectedLetter.id);
    try{
        await navigator.clipboard.writeText(url.href);
        text('message','Link zur Auswahl kopiert.');
    }catch{
        const link=element('a',{href:url.href},'Link zur Auswahl öffnen');
        const menu=$('export-menu').querySelector('div');
        menu.querySelector('a')?.remove();
        menu.append(link);
        link.focus();
    }
};
$('cmif').onchange=async()=>{
    const control=$('cmif');
    const files=[...control.files];
    if(!files.length)return;
    control.disabled=true;
    $('message').className='sr';
    try{
        const existing=data.imported||[];
        const rows=await importAtlasFiles(files,coordinateCache,existing);
        data.imported=[...existing,...rows];
        const palette=['#25668c','#9b4635','#247561','#705aa2','#92630e'];
        const seen=new Map();
        for(const r of data.imported)seen.set(r.series,r.collection);
        datasets.imported={
            ...fitImportedData(data.imported),
            type:'Importierte Bestände',
            series:[...seen].map(([key,label],i)=>[key,label,palette[i%palette.length]]),
            labels:[...new Set(data.imported.filter(r=>r.coordinate).map(r=>r.place))].slice(0,14)
        };
        if(!$('dataset').querySelector('option[value="imported"]'))$('dataset').add(new Option('Eigene CMIF-Dateien','imported'));
        loadDataset('imported',false);
        text('message',files.length+' CMIF-Dateien geöffnet.');
    }catch(error){
        text('message',error.message);
        const message=$('message');
        message.classList.remove('sr');
        message.classList.add('error');
    }finally{
        control.disabled=false;
        control.value='';
        control.focus();
    }
};
openAtlasData().then(loaded=>{
    data=loaded;
    land=loaded.land;
    coordinateCache=loaded.cache;
    const counts=new Map();
    for(const row of data.hsa)counts.set(row.series,(counts.get(row.series)||0)+1);
    const letters=data.hsa.map(row=>row.letter);
    registerLanguageLabels(letters);
    const languageColors=computeLanguageColors(letters);
    const codes=[...counts].sort((a,b)=>b[1]-a[1]).map(([code])=>code);
    datasets.hsa.series=codes.map(code=>[code,languageLabel(code),languageColors[code]||languageColors.other]);
    datasets.triangle.years=fitImportedData(data.triangle).years;
    const requested=params.get('dataset')==='triangle'?'triangle':'hsa';
    loadDataset(requested,params.get('open')==='1',true);
    if(params.get('camera')==='top')$('top').click();
    if(matchMedia('(max-width:750px)').matches)toggleSidebar(false);
    if(point){
        const record=params.get('record')||(params.get('detail')==='1'?'o:hsa.letter.5744':null);
        selectedLetter=rowsAtPoint.find(r=>r.id===record);
        paintPopover();
    }
}).catch(error=>{
    text('coverage','Daten konnten nicht geladen werden');
    text('message',error.message);
    $('message').classList.remove('sr');
});
