import { parseCMIF } from './cmif-parser.js';
import { NO_LANGUAGE } from './constants.js';
import { axisYear, buildIndices, csvCell, datedYearRange, letterRecipients, letterSenders, personKey, placeKey, safeUrl } from './utils.js';
import { CSV_BOM, LETTER_EXPORT_COLUMNS, datasetToJson, letterExportRow } from './export.js';

const TRIANGLE = [
    ['humboldt-gauss.xml', 'https://correspsearch.net/storage/avhumboldt/Gauss.xml', '118554700', '104234644'],
    ['humboldt-bessel.xml', 'https://correspsearch.net/storage/avhumboldt/Bessel.xml', '118554700', '118510215'],
    ['gauss-bessel.xml', 'https://tueditions.ulb.tu-darmstadt.de/g/pa000018-0019', '104234644', '118510215']
];
const HSA = 'https://gams.uni-graz.at/context:hsa/CMIF';
const EXTERNAL_COLUMNS = ['atlas_edition','atlas_source','atlas_letter_number','atlas_coordinate_source','atlas_map_status'];

async function loadJson(url) {
    const response = await fetch(url);
    if(!response.ok) throw new Error(`${url} konnte nicht geladen werden`);
    return response.json();
}

const name = person => person?.name?.split(', ').reverse().join(' ') || 'Unbekannt';
const briefNumber = letter => letter.sourceKey || '';
const pairHas = (group,id) => group.some(person => person.authority==='gnd' && String(person.id)===id);
function matchesPair(letter,a,b) {
    const senders=letterSenders(letter), recipients=letterRecipients(letter);
    return pairHas(senders,a)&&pairHas(recipients,b)||pairHas(senders,b)&&pairHas(recipients,a);
}

function rowsOf(dataset, source, fallback, grouping, cache) {
    const collection=dataset.meta?.title==='Untitled'?fallback:dataset.meta?.title||fallback;
    return dataset.letters.map((letter,index)=>{
        const sendingPlace=letter.place_sent;
        const geo=String(sendingPlace?.geonames_id||'');
        const location=cache.get(geo);
        const coordinate=location && Number.isFinite(location.lat) && Number.isFinite(location.lon) &&
            Math.abs(location.lat)<=90 && Math.abs(location.lon)<=180 ? location : null;
        const senders=letterSenders(letter), recipients=letterRecipients(letter);
        return {
            id:grouping===null?letter.id:grouping+':'+(briefNumber(letter)||letter.id)+'#'+index,
            series:grouping??letter.language?.code??NO_LANGUAGE,
            year:axisYear(letter),
            date:letter.datePrecision==='range'&&letter.dateTo?letter.date+'–'+letter.dateTo:letter.date,
            originalDate:letter.dateText, datePrecision:letter.datePrecision, dateCertainty:letter.dateCertainty,
            from:senders.length?senders.map(name).join(', '):'Unbekannt',to:recipients.length?recipients.map(name).join(', '):'Unbekannt',
            senders,recipients,
            mentions:letter.mentions?.persons||[], topics:letter.mentions?.subjects||[],
            geo, place:sendingPlace?.name, placeUncertain:Boolean(sendingPlace?.inferred||sendingPlace?.cert==='low'),
            url:safeUrl(letter.url)||null, source, bib:letter.sourceCitation||dataset.meta?.sourceReference||collection,
            key:briefNumber(letter),coordinate,collection,letter,
            cataloguePlace:placeKey(sendingPlace)
        };
    });
}

export async function openAtlasData() {
    const [hsa, table, extra, land, ...correspondences] = await Promise.all([
        loadJson('data/hsa-letters.json'),
        loadJson('data/geonames_coordinates.json'),
        loadJson('data/atlas/geonames.json'),
        loadJson('vendor/natural-earth/countries-110m.geo.json'),
        ...TRIANGLE.map(([file])=>parseCMIF('data/atlas/'+file,null,{merge:false,sourceReferences:true}))
    ]);
    const cache=new Map(Object.entries(table.coordinates).map(([id,entry])=>[
        id,{lat:entry.lat,lon:entry.lon,source:(entry.source||table.meta.default_source)==='geonames'?'GeoNames':'Wikidata'}
    ]));
    for(const [id,entry] of Object.entries(extra)) if(!cache.has(id))cache.set(id,entry);
    const triangle=correspondences.flatMap((data,i)=>{
        const [,source,a,b]=TRIANGLE[i];
        return rowsOf({...data,letters:data.letters.filter(l=>matchesPair(l,a,b))},source,'Korrespondenz',String(i),cache);
    });
    return { hsa:rowsOf(hsa,HSA,'Hugo Schuchardt Archiv',null,cache), triangle, cache, land };
}

export async function importAtlasFiles(files, cache, existing=[]) {
    const datasets=await Promise.all(files.map(file=>parseCMIF(file,null,{merge:false,sourceReferences:true})));
    const start=new Set(existing.map(r=>Number(r.series)));
    const offset=start.size?Math.max(...start)+1:0;
    return datasets.flatMap((dataset,i)=>rowsOf(dataset,safeUrl(dataset.meta?.cmifUrl)||null,files[i].name,String(offset+i),cache));
}

export function authorityOptions(rows, role) {
    const options=new Map();
    for(const row of rows) {
        for(const person of row[role]) {
            const key=personKey(person);
            if(key)options.set(key,name(person));
        }
    }
    return [...options].sort((a,b)=>a[1].localeCompare(b[1],'de'));
}

export function fitImportedData(rows) {
    const years=datedYearRange(rows.map(r=>r.letter));
    let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
    for(const {coordinate} of rows){
        if(!coordinate)continue;
        west=Math.min(west,coordinate.lon);
        east=Math.max(east,coordinate.lon);
        south=Math.min(south,coordinate.lat);
        north=Math.max(north,coordinate.lat);
    }
    const bounds=Number.isFinite(west)?[
        Math.max(-180,west-4),Math.min(180,east+4),
        Math.max(-90,south-3),Math.min(90,north+3)
    ]:[-13,31,35,58];
    const range=years?[years.min,Math.max(years.min+1,years.max)]:[1850,1950];
    return {bounds,years:range};
}

export function exportAtlasRows(rows,status,filters,type) {
    const provenance=row=>({
        atlas_edition:row.bib,atlas_source:row.source,atlas_letter_number:row.key,
        atlas_coordinate_source:row.coordinate?.source,atlas_map_status:status(row)
    });
    if(type==='csv'){
        const columns=[...LETTER_EXPORT_COLUMNS,...EXTERNAL_COLUMNS];
        const values=rows.map(row=>{
            const flat={...letterExportRow(row.letter),...provenance(row)};
            return columns.map(key=>csvCell(flat[key])).join(',');
        });
        return CSV_BOM+[columns.join(','),...values].join('\r\n');
    }
    const letters=rows.map(row=>({...row.letter,atlas:provenance(row)}));
    const result=JSON.parse(datasetToJson(letters,{indices:buildIndices(letters)}));
    result.atlasFilters=filters;
    return JSON.stringify(result,null,2);
}
