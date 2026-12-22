import { saveDataset } from './session-dataset.js';
import { mountFilterSidebar, readFilterYears } from './filter-sidebar.js';
import { initDisclosureMenus } from './atlas-menus.js';
import { atlasSelection, openAtlasData, openAtlasExample, openSchoenbachComparison, applyAtlasDateReading, importAtlasSources, authorityOptions, fitImportedData, exportAtlasRows, atlasViewProfile, atlasMonth, describeAtlasSource } from './atlas-data.js';
import { countryRings, drawAtlasMotion, drawSpacetimeScene, groundProjection, groupSpaceTimeRows, prepareAtlasMotion } from './spacetime-renderer.js';
import { downloadFile, placeKey, safeUrl } from './utils.js';
import { formatDateWithPrecision, formatSingleDate } from './formatters.js';
import { matchesLetterFilters, normalizePlaceKey } from './letter-filters.js';
import { renderAtlasTime, renderAtlasMonths, renderAtlasChronology } from './atlas-timeline.js';
import { mountAtlasCatalog } from './atlas-catalog.js';
import { compareRecordDates, mountAtlasRecords, renderAtlasLetterEvidence } from './atlas-records.js';
import { mountAtlasMap } from './atlas-map.js';
import { mountPersonNetwork } from './atlas-person-network.js';
import { mountAtlasTopicPicker } from './atlas-topic-picker.js';
import { hasAtlasExchanges, mountAtlasExchanges } from './atlas-exchanges.js';
import { atlasContextCapabilities, coverageDetails, mountAtlasContexts } from './atlas-contexts.js';
import { mountAtlasPeople } from './atlas-people.js';
import { NO_LANGUAGE, computeLanguageColors, languageLabel, registerLanguageLabels } from './constants.js';

const $ = id => document.getElementById(id);
const inlineReading = document.body.classList.contains('project-site');
const svg = $('map');
const popover = $('records');
const mapColor = getComputedStyle(svg).getPropertyValue('--color-data').trim();
const params = new URLSearchParams(location.search);
const viewButtons = {
    time: 'view-time', map: 'view-space', spacetime: 'view-spacetime',
    exchanges: 'view-exchanges', collections: 'view-collections', overlap: 'view-overlap', connections: 'view-connections'
};
const isSpatial = mode => mode === 'map' || mode === 'spacetime';
const collectionColors = ['#25668c','#9b4635','#247561','#705aa2','#92630e'];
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
const percent = new Intl.NumberFormat('de', { style: 'percent', maximumFractionDigits: 1 });
const exactDate = /^\d{4}-\d{2}-\d{2}$/;
const monthLabel = new Intl.DateTimeFormat('de', { month: 'long', year: 'numeric', timeZone: 'UTC' });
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
const data = Object.create(null);
let incompleteImports = [], importReports = [], importedSource = null;
const importedWorkspaces = new Map();
let importVersion = null;
let baseResources;
function getBaseResources() {
    baseResources ??= openAtlasData().then(resources => {
        land = resources.land;
        return resources;
    });
    return baseResources;
}
let land, dataset, config, series, from, to, place, comparePlace;
let sceneConfig, placeSites, comparisonKey;
let emphasizedSites = new Set();
let spatialView = 'spacetime';
let perspectiveCameras = {};
let cameraTouched = false;
let view = 'time', profile, currentFilterView, hasExchanges, contextCapabilities;
let exchangeState = {}, collectionYear = null, overlapPair = [];
let dateReading, datedConflict;
let activeDay = '', activeMonth = '', timeRows = [], baseTimeRows = [], profileBase = [], undatedRows = [], importTask, loadingExample = 0;
let selectedRows=[], dataGroups={}, excluded=null, qualityLimit=40;
let pointOpener;
let usePlaceNetwork = false;
let networkRows;
const showingPlaceNetwork = () => usePlaceNetwork && view === 'map' && Boolean(comparePlace);
let point, rowsAtPoint = [], selectedLetter, renderedPointRecord, hovered, focusKey;
let camera = {yaw:0,pitch:Math.PI/2,zoom:1,dx:0,dy:0,top:true};
let groups = [], scenePoints=new Map();
let shapeFrame, cubeBySite, floorRings, worldRings, knownPlaces, cubePlaces;
let mapAvailable = false;
let mapPlaces;
let mapCounts = [];
let mapCountFrame = 0;
const atlasMap = mountAtlasMap($('atlas-map'), {
    onPlace: geo => choosePlace(geo),
    onMove: movedByUser => {
        if (view !== 'map' || !mapAvailable) return;
        cameraTouched ||= movedByUser;
        pinToMap();
        updateMapCounts();
    },
    onAvailability: available => {
        mapAvailable = available;
        if (view === 'map' && config) refresh();
    },
    onBasemap: (mode, failed) => {
        $('atlas-basemap').setAttribute('aria-pressed', mode === 'detail');
        if (view !== 'map') return;
        const notice = 'Die detaillierte Grundkarte ist gerade nicht verfügbar. Die Übersicht bleibt geöffnet.';
        if (failed) report(notice);
        else if (mode === 'detail' && $('message').textContent === notice) report();
    }
});
let drag=null, moved=false, scheduled=0, settle=0;
let viewport={width:1080,height:650,ratio:1};
let motion;

const roles = ['sender','recipient','mention','topic','receiving','language'];
let letterFilters = {};
const keyFor = topic => topic.id||topic.uri||topic.label||topic.name||'';
function topicOptions(rows) {
    const values=new Map();
    for(const r of rows)for(const t of r.topics){const key=keyFor(t);if(key)values.set(key,t.label||t.name||key);}
    return [...values].sort((a,b)=>a[1].localeCompare(b[1],'de'));
}
function fillOptionField(id,options){
    $(id).replaceChildren(new Option('Alle',''),...options.map(([key,label])=>new Option(label,key)));
}
function requestedView(query) {
    const mode = query?.get('view');
    if (Object.hasOwn(viewButtons, mode)) return mode;
    if (query?.get('camera') === 'oblique') return 'spacetime';
    if (query?.get('camera') === 'top' || mode === 'space') return 'map';
    if (query?.get('open') === '1') return 'spacetime';
    if (query?.has('geo')) return 'map';
    return null;
}

function availableView(mode) {
    if (mode === 'exchanges') return hasExchanges ? mode : 'time';
    if (mode === 'collections' || mode === 'overlap') return contextCapabilities.collections ? mode : 'time';
    if (mode === 'connections') return contextCapabilities.mentions || contextCapabilities.places ? mode : 'time';
    if (mode === 'spacetime') return profile.spacetime ? mode : profile.map ? 'map' : 'time';
    if (mode === 'map') return profile.map ? mode : 'time';
    return mode || (profile.time === 'records' && profile.map ? 'map' : 'time');
}

function loadDataset(id, query = null) {
    dataset=id;
    config=datasets[id];
    $('dataset').value = id;
    text('atlas-collection-label', $('dataset').selectedOptions[0]?.text || 'Bestand laden');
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
    $('series-filter').hidden = choices.length < 2;
    text('filter-title',config.type);
    from=config.years[0];to=config.years[1];place='';
    fillOptionField('sender',authorityOptions(data[id],'senders'));
    fillOptionField('recipient',authorityOptions(data[id],'recipients'));
    const mentions=authorityOptions(data[id],'mentions'),topics=topicOptions(data[id]);
    $('mention-filter').hidden=!mentions.length;
    $('topic-filter').hidden = !topics.length;
    fillOptionField('mention',mentions);
    fillOptionField('topic',topics);
    const receiving = new Map(data[id].flatMap(row => (row.letter.places_received || [])
        .filter(location => placeKey(location)).map(location => [placeKey(location), location.name || placeKey(location)])));
    const languages = new Map(data[id].filter(row => row.letter.language?.code)
        .map(row => [row.letter.language.code, row.letter.language.label || languageLabel(row.letter.language.code)]));
    fillOptionField('receiving', [...receiving].sort((a,b) => a[1].localeCompare(b[1], 'de')));
    fillOptionField('language', [...languages].sort((a,b) => a[1].localeCompare(b[1], 'de')));
    $('receiving-filter').hidden = receiving.size === 0;
    $('language-filter').hidden = config.type === 'Briefsprachen' || languages.size === 0;
    activeDay = $('atlas-day').value = '';
    activeMonth = '';
    $('atlas-day').min = config.years[0] + '-01-01';
    $('atlas-day').max = config.years[1] + '-12-31';
    $('share').disabled = id === 'imported' && !importedSource;
    $('csv').disabled=false;
    $('json').disabled=false;
    $('from').value=from;$('to').value=to;
    for (const id of ['from','to']) {
        $(id).min=from;$(id).max=to;$(id).step=1;
    }
    const [west, east, south, north] = config.bounds;
    const keysByName = new Map();
    for (const row of data[id]) {
        if (!row.cataloguePlace || !row.place) continue;
        if (!keysByName.has(row.place)) keysByName.set(row.place, new Set());
        keysByName.get(row.place).add(row.cataloguePlace);
    }
    const labelsByKey = new Map();
    knownPlaces = new Map();
    cubePlaces = new Map();
    for (const row of data[id]) {
        if (!row.coordinate) continue;
        const { lon, lat } = row.coordinate;
        let name = row.place || 'Unbenannter Absendeort';
        if (keysByName.get(row.place)?.size > 1) {
            const authorityLabel = row.coordinate.label;
            if (authorityLabel && fold(authorityLabel) !== fold(name)) name += ' (' + authorityLabel + ')';
            else if (!authorityLabel) name += ' (GeoNames ' + row.geo + ')';
        }
        if (row.cataloguePlace) labelsByKey.set(row.cataloguePlace, name);
        const site = { name, lat, lon };
        knownPlaces.set(row.geo, site);
        if (lon >= west && lon <= east && lat >= south && lat <= north) cubePlaces.set(row.geo, site);
    }
    const places = new Map(data[id].filter(row => row.cataloguePlace && row.place)
        .map(row => [row.cataloguePlace, labelsByKey.get(row.cataloguePlace) || row.place]));
    const placeOptions = [...places].sort((a, b) => a[1].localeCompare(b[1], 'de'));
    placeSites = new Map();
    for (const row of data[id]) {
        if (row.cataloguePlace && cubePlaces.has(row.geo)) placeSites.set(row.cataloguePlace, row.geo);
    }
    fillOptionField('place', placeOptions);
    fillOptionField('compare-place', placeOptions.filter(([key]) => placeSites.has(key)));
    $('compare-place').options[0].text = 'Ohne Vergleich';
    $('place-filter').hidden = !places.size;
    comparisonKey = undefined;
    sceneConfig = config;
    worldRings ||= countryRings(land.features, [-180, 180, -90, 90]);
    profile = atlasViewProfile(data[id], knownPlaces, cubePlaces);
    hasExchanges = hasAtlasExchanges(data[id]);
    contextCapabilities = atlasContextCapabilities(data[id]);
    view = availableView(requestedView(query) || (config.comparison ? 'collections' : null));
    usePlaceNetwork = query?.get('network') === 'places';
    spatialView = isSpatial(view) ? view : profile.spacetime ? 'spacetime' : 'map';
    resetCamera(spatialView !== 'spacetime');
    const firstLoad = !$('atlas-entry').hidden;
    $('atlas-entry').hidden = true;
    if (firstLoad) sidebar.revealToggle();
    for (const control of ['atlas-views', 'open-evidence', 'coverage', 'export-menu', 'csv', 'json', 'share']) $(control).hidden = false;
    $('view-space').hidden = !profile.map || profile.spacetime;
    $('view-spacetime').hidden = !profile.spacetime;
    $('view-exchanges').hidden = !hasExchanges;
    $('view-overlap').hidden = $('view-collections').hidden = !contextCapabilities.collections;
    $('view-connections').hidden = !contextCapabilities.mentions && !contextCapabilities.places;
    text('view-time', profile.time === 'records' ? 'Briefe' : 'Zeit');
    text('view-connections', contextCapabilities.mentions && contextCapabilities.places
        ? 'Zusammenhänge' : contextCapabilities.mentions ? 'Erwähnungen' : 'Ortsverbindungen');
    for (const option of $('atlas-view-select').options) {
        if (option.value === 'overview') continue;
        option.hidden = $(viewButtons[option.value]).hidden;
        option.disabled = option.hidden;
        option.textContent = option.value === 'overlap' ? 'Rollen' : $(viewButtons[option.value]).textContent;
    }
    $('year-filter').hidden = config.years[0] === config.years[1] || profile.time === 'records';
    restoreSelection(query);
    if (inlineReading && id === 'imported' && ['chronology', 'records'].includes(profile.time) && !query?.get('record')) openReading(false);
}
function restoreSelection(query) {
    const target = availableView(requestedView(query) || (config.comparison ? 'collections' : null));
    const perspective = isSpatial(target) ? target : query?.get('camera') === 'top' && profile.map ? 'map'
        : query?.get('camera') === 'oblique' && profile.spacetime ? 'spacetime' : null;
    if (perspective) changePerspective(perspective);
    view = target;
    usePlaceNetwork = query?.get('network') === 'places';
    exchangeState = exchangeFrom(query);
    overlapPair = query?.getAll('overlapSource') || [];
    const requestedYear = query?.get('collectionYear') || '';
    collectionYear = /^\d{4}$/.test(requestedYear) ? Number(requestedYear) : null;
    dateReading = query?.get('dateReading');

    const keys = query?.get('series')?.split(',');
    for (const input of $('series').querySelectorAll('input')) input.checked = !keys || keys.includes(input.value);
    const period = config.comparison?.period ?? config.years;
    $('from').value = query?.get('from') || period[0];
    $('to').value = query?.get('to') || period[1];
    $('place').value = normalizePlaceKey(query?.get('place')) || '';
    for (const key of roles) $(key).value = query?.get(key) || '';
    $('compare-place').value = normalizePlaceKey(query?.get('comparePlace')) || '';
    point = query?.get('open') === '1' && config.point ? { ...config.point } : null;
    if (query?.has('geo')) {
        const year = query.get('year');
        point = { geo: query.get('geo'), year: /^\d{4}$/.test(year || '') ? Number(year) : null };
    }
    const day = query?.get('day') || '';
    $('atlas-day').value = exactDate.test(day) ? day : '';
    activeDay = $('atlas-day').value;
    const month = query?.get('month') || '';
    activeMonth = profile.time === 'months' && !activeDay && month.startsWith(profile.year + '-') &&
        /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : '';
    selectedLetter = null;
    $('search').value = '';
    if ($('atlas-evidence').open) $('atlas-evidence').close();
    filter();
    if (isSpatial(view)) fitViewport();
    panelEdition = null;
    panelScope = 'subset';

    const record = query?.get('record') || (query?.get('detail') === '1' ? 'o:hsa.letter.5744' : null);
    if (!record) return;
    const rows = point ? pointRows() : selectedRows;
    selectedLetter = rows.find(row => row.id === record);
    if (!isSpatial(view) && selectedLetter) records.open(rows, selectedLetter);
    else if (isSpatial(view)) paintPopover();
}
function updateComparison() {
    const canCompare = profile.spacetime && placeSites.has(place) && placeSites.size > 1;
    const field = $('compare-place');
    $('compare-place-filter').hidden = !canCompare;
    if (!canCompare || field.value === place) field.value = '';
    for (const option of field.options) option.disabled = option.value === place && Boolean(place);
    comparePlace = field.value;
    const localSite = inlineReading && place ? cubePlaces.get(placeSites.get(place)) : null;
    const key = JSON.stringify([comparePlace || localSite ? place : '', comparePlace]);
    if (key === comparisonKey) return;
    comparisonKey = key;
    emphasizedSites = new Set(comparePlace ? [placeSites.get(place), placeSites.get(comparePlace)] : []);
    sceneConfig = { ...config, workspace: true };
    if (emphasizedSites.size === 2) {
        const [first, second] = Array.from(emphasizedSites, geo => cubePlaces.get(geo));
        const west = Math.min(first.lon, second.lon), east = Math.max(first.lon, second.lon);
        const south = Math.min(first.lat, second.lat), north = Math.max(first.lat, second.lat);
        const horizontal = Math.max(2, (east - west) * 0.28);
        const vertical = Math.max(1.3, (north - south) * 0.28);
        const longitudeScale = Math.cos((north + south) * Math.PI / 360);
        const azimuth = Math.atan2(second.lat - first.lat, (second.lon - first.lon) * longitudeScale);
        sceneConfig.defaultYaw = (azimuth + Math.PI * 2.5) % Math.PI - Math.PI / 2;
        sceneConfig.comparison = true;
        if (east - west < 180) sceneConfig.bounds = [
            Math.max(-180, west - horizontal), Math.min(180, east + horizontal),
            Math.max(-90, south - vertical), Math.min(90, north + vertical)
        ];
    } else if (localSite) {
        const { lon, lat } = localSite;
        const [west, east, south, north] = config.bounds;
        sceneConfig.bounds = [
            Math.max(west, lon - 12), Math.min(east, lon + 12),
            Math.max(south, lat - 7), Math.min(north, lat + 7)
        ];
    }
    floorRings = countryRings(land.features, sceneConfig.bounds);
    atlasMap.configure({ bounds: comparePlace ? sceneConfig.bounds : config.bounds, land });
    perspectiveCameras = {};
    cameraTouched = false;
    resetCamera(spatialView !== 'spacetime');
}

function filter() {
    if (!config) return;
    series = new Set([...$('series').querySelectorAll('input:checked')].map(input => input.value));
    from = Number($('from').value || config.years[0]);
    to = Number($('to').value || config.years[1]);
    if (to < from) [from, to] = [to, from];
    $('from').value = from;
    $('to').value = to;
    place = $('place').value;
    updateComparison();
    sceneConfig.years = comparePlace || (place && from < to) ? [from, to] : config.years;
    letterFilters = Object.fromEntries(roles.map(key => [key, $(key).value]));
    const { sender, recipient, mention, receiving, language, topic } = letterFilters;
    const dimensions = { sender, recipient, mention, receiving, languages: language ? [language] : null,
        places: place ? [place, comparePlace].filter(Boolean) : null };
    const conflict = config.comparison?.conflict;
    datedConflict = conflict ? applyAtlasDateReading(conflict, dateReading) : null;
    dateReading = datedConflict?.dateDecision.choice;
    const rows = datedConflict ? data[dataset].map(row => row === conflict ? datedConflict : row) : data[dataset];
    baseTimeRows = rows.filter(row => series.has(row.series) && matchesLetterFilters(row.letter, dimensions));

    const limitedYears = from !== config.years[0] || to !== config.years[1];
    const period = { temporal: limitedYears ? { min: from, max: to, includeSpans: false } : null,
        day: activeDay, month: activeMonth };
    const topicFilter = { subject: topic, subjectKey: keyFor };
    const baseSelection = baseTimeRows.filter(row => matchesLetterFilters(row.letter, period));
    profileBase = profile.time === 'records' ? baseSelection : baseSelection.filter(row => Number.isInteger(row.year));
    timeRows = topic ? baseTimeRows.filter(row => matchesLetterFilters(row.letter, topicFilter)) : baseTimeRows;
    selectedRows = topic ? baseSelection.filter(row => matchesLetterFilters(row.letter, topicFilter)) : baseSelection;
    undatedRows = timeRows.filter(row => row.year === null);
    const comparison = $('atlas-comparison');
    comparison.hidden = !comparePlace;
    if (comparePlace) {
        const totals = new Map([[place, 0], [comparePlace, 0]]);
        for (const row of selectedRows) totals.set(row.cataloguePlace, totals.get(row.cataloguePlace) + 1);
        comparison.replaceChildren(...[['place', place], ['compare-place', comparePlace]].map(([field, key]) =>
            element('span', {}, $(field).selectedOptions[0].text + ' ' + num(totals.get(key)))
        ));
    }
    shapeFrame = groupSpaceTimeRows(selectedRows.filter(row => knownPlaces.has(row.geo)));
    cubeBySite = new Map([...shapeFrame.bySite].filter(([geo]) => cubePlaces.has(geo)));
    groups = shapeFrame.groups.filter(group => group.year !== null && cubePlaces.has(group.geo));
    const yearPicker = $('atlas-mark-year');
    yearPicker.replaceChildren(new Option('Jahresbelege', ''));
    yearPicker.options[0].disabled = true;
    if (groups.length > 1 && groups.every(group => group.geo === groups[0].geo)) {
        for (const group of [...groups].sort((a, b) => a.year - b.year)) {
            yearPicker.add(new Option(group.year + ' (' + num(group.rows.length) + ')', String(group.year)));
        }
    }
    mapPlaces = null;
    motion = null;
    if (point && !pointRows().length) point = null;
    if (!point && showingPlaceNetwork()) {
        const geo = [place, comparePlace].map(key => placeSites.get(key)).find(site => shapeFrame.bySite.has(site));
        if (geo) point = { geo, year: null };
    }
    if (selectedLetter) selectedLetter = pointRows().find(row => row.id === selectedLetter.id) ?? null;
    refresh();
}

function applyFilterChange() {
    const followSelection = inlineReading && evidence.open && panelScope === 'selection';
    if (inlineReading && evidence.open && !followSelection && !panelEdition) evidence.close();
    filter();
    if (followSelection) openReading(false);
    updateAtlasHistory();
}

function mapStatus(row) {
    if (!row.coordinate) return 'coordinates';
    if (view === 'spacetime' && !cubePlaces.has(row.geo)) return 'outside';
    if (view === 'spacetime' && row.year === null) return 'year';
    return 'mapped';
}

function statusFor(row) {
    if (isSpatial(view)) return mapStatus(row);
    if (view !== 'time') return 'mapped';
    if (profile.time === 'months') return atlasMonth(row) ? 'mapped' : 'month';
    return profile.time === 'years' && row.year === null ? 'year' : 'mapped';
}

function pointRows() {
    if (!point) return [];
    return point.year === null ? shapeFrame.bySite.get(point.geo) || []
        : shapeFrame.buckets.get(point.geo + '|' + point.year)?.rows || [];
}

function renderTopicProfile() {
    const panel = $('atlas-topic-profile');
    panel.hidden = $('topic-filter').hidden;
    if (panel.hidden) return;
    const total = profileBase.length;
    const annotated = profileBase.filter(row => row.topics.some(keyFor)).length;
    const counts = $('atlas-topic-counts');
    const period = profile.time === 'records' ? 'Geladener Bestand' : activeDay ? dateLabel({ date: activeDay })
        : activeMonth ? monthLabel.format(new Date(activeMonth + '-01T00:00:00Z'))
            : from === to ? String(from) : from + '–' + to;
    const base = period + ': ' + num(total) + (total === 1 ? ' Brief' : ' Briefe')
        + ', davon ' + num(annotated) + ' mit Themenangabe';
    const topicSelected = Boolean($('topic').value);
    counts.hidden = inlineReading && !topicSelected;
    if (topicSelected) $('atlas-time-options').open = true;
    $('atlas-topic-key').hidden = !topicSelected || profile.time !== 'years';
    if (!topicSelected) {
        counts.textContent = inlineReading ? num(annotated) + ' von ' + num(total) + ' mit Themenangabe.' : base + '.';
        return;
    }
    const matching = profile.time === 'records' ? selectedRows.length
        : selectedRows.filter(row => Number.isInteger(row.year)).length;
    const share = annotated ? percent.format(matching / annotated) + ' der Briefe mit Themenangabe'
        : 'Anteil nicht berechenbar';
    counts.textContent = base + '. ' + num(matching) + ' zum Thema (' + share + ').';
}
function resetCamera(top=camera.top) {
    camera = { yaw: top ? 0 : (sceneConfig?.defaultYaw ?? -.39),
        pitch: top ? Math.PI / 2 : .47, zoom: 1, dx: 0, dy: 0, top };
}
function groundFrame() {
    const stage = $('stage');
    const size = { width: stage.clientWidth || viewport.width, height: stage.clientHeight || viewport.height };
    const [west, east, south, north] = sceneConfig.bounds;
    const neutral = groundProjection(sceneConfig, { ...camera, dx: 0, dy: 0, zoom: 1 }, size);
    return { size, anchor: neutral.project((west + east) / 2, (south + north) / 2) };
}

function groundScale(projection, [lon, lat]) {
    const a = projection.project(lon, lat);
    const b = projection.project(lon + 1, lat);
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function captureGroundView() {
    const { size, anchor } = groundFrame();
    const projection = groundProjection(sceneConfig, camera, size);
    const center = projection.unproject(...anchor);
    return center ? { center, scale: groundScale(projection, center) } : null;
}

function restoreGroundView({ center, scale }) {
    const { size, anchor } = groundFrame();
    camera.dx = camera.dy = 0;
    camera.zoom = 1;
    const neutral = groundProjection(sceneConfig, camera, size);
    const ratio = scale / groundScale(neutral, center);
    camera.zoom = Math.max(.65, Math.min(3.5, ratio || 1));
    const [x, y] = groundProjection(sceneConfig, camera, size).project(...center);
    camera.dx = anchor[0] - x;
    camera.dy = anchor[1] - y;
}

function changePerspective(next) {
    if (next === spatialView) return;
    const focus = cameraTouched && (spatialView === 'map' && mapAvailable
        ? atlasMap.captureView() : captureGroundView());
    perspectiveCameras[spatialView] = camera;
    if (perspectiveCameras[next]) camera = { ...perspectiveCameras[next] };
    else resetCamera(next === 'map');
    spatialView = next;
    cameraTouched = false;
    if (!focus) return;
    restoreGroundView(focus);
    if (next === 'map') atlasMap.restoreView(focus);
}

function draw(reuseMarks = false) {
    const top = view === 'map';
    const sites = top ? knownPlaces : cubePlaces;
    const mark = top && point ? { ...point, year: null } : point;
    scenePoints = drawSpacetimeScene(svg, {
        camera, viewport, config: sceneConfig, dataset, floorRings: top ? worldRings : floorRings, knownPlaces: sites,
        point: sites.has(mark?.geo) ? mark : null, bySite: top ? shapeFrame.bySite : cubeBySite,
        groups: top ? shapeFrame.groups.filter(group => group.year !== null) : groups,
        pointRows: pointRows(), topColor: mapColor, emphasizedSites,
        showFocusedYear: viewport.width >= 620, reuseMarks
    });
}
function placesForMap() {
    mapPlaces ??= Array.from(shapeFrame.bySite, ([geo, rows]) => ({
        ...knownPlaces.get(geo), id: geo, count: rows.length
    }));
    return mapPlaces;
}

function inMapWindow(geo) {
    const site = knownPlaces.get(geo);
    if (!site) return false;
    if (mapAvailable) return atlasMap.contains(site.lon, site.lat);
    const mark = scenePoints.get(geo + '|null');
    if (!mark) return false;
    const frame = svg.getBoundingClientRect();
    const bounds = mark.getBoundingClientRect();
    const x = (bounds.left + bounds.right) / 2;
    const y = (bounds.top + bounds.bottom) / 2;
    return frame.width > 0 && x >= frame.left && x <= frame.right && y >= frame.top && y <= frame.bottom;
}

function updateMapCounts() {
    if (mapCountFrame) return;
    mapCountFrame = requestAnimationFrame(() => {
        mapCountFrame = 0;
        if (view !== 'map') return;
        const counts = $('atlas-map-counts');
        let mappable = 0, visible = 0;
        for (const [geo, count] of mapCounts) {
            mappable += count;
            if (inMapWindow(geo)) visible += count;
        }
        if (counts.dataset.mappable !== String(mappable) || counts.dataset.visible !== String(visible)) {
            counts.dataset.mappable = mappable;
            counts.dataset.visible = visible;
            counts.textContent = num(mappable) + ' kartierbar, ' + num(visible) + ' im Ausschnitt';
        }
    });
}
function pin(node, anchor) {
    if (node.hidden) return;
    if (node === popover && view !== 'time' && matchMedia('(max-width: 620px)').matches) {
        node.style.removeProperty('left');
        node.style.removeProperty('top');
        return;
    }
    const stage = $('stage').getBoundingClientRect();
    const m = anchor?.getBoundingClientRect() || { left: stage.right - 24, right: stage.right - 24, top: stage.top + 78 };
    let x=m.right-stage.left+12;
    if (x+node.offsetWidth>stage.width-8) x=m.left-stage.left-node.offsetWidth-12;
    const y=m.top-stage.top-20;
    node.style.left=Math.max(8,Math.min(stage.width-node.offsetWidth-8,x))+'px';
    node.style.top=Math.max(8,Math.min(stage.height-node.offsetHeight-8,y))+'px';
}
function anchor() {
    if (!point) return null;
    if (view === 'map' && mapAvailable) {
        const site = knownPlaces.get(point.geo);
        const xy = site && atlasMap.project(site.lon, site.lat);
        if (!xy || !atlasMap.contains(site.lon, site.lat)) return null;
        const box = $('atlas-map').getBoundingClientRect();
        const x = box.left + xy[0], y = box.top + xy[1];
        return { getBoundingClientRect: () => ({ left: x - 8, right: x + 8, top: y }) };
    }
    return scenePoints.get(point.geo + '|' + point.year) || scenePoints.get(point.geo + '|null');
}
function pinToMap() {
    if (point) pin(popover, anchor());
}
function renderList() {
    const term=fold($('search').value.trim());
    const hits=rowsAtPoint.filter(r=>!term||fold(direction(r)+' '+r.date+' '+dateLabel(r)+' '+formatSingleDate(r.letter.date)).includes(term));
    text('list-count',term?num(hits.length)+' von '+num(rowsAtPoint.length)+' Briefen':num(rowsAtPoint.length)+(rowsAtPoint.length===1?' Brief':' Briefe'));
    const colors=new Map(config.series.map(([id,,color])=>[id,color]));
    const entries=hits.map(r=>{
        const li=element('li',{});
        const button=element('button',{type:'button'});
        button.dataset.record=r.id;
        const swatch=element('span',{className:'swatch'});
        swatch.style.setProperty('--swatch',colors.get(r.series));
        const date = element('span', { className: 'atlas-point-date' });
        date.innerHTML = formatDateWithPrecision(r.letter);
        button.append(swatch, date, element('span',{className:'people'},direction(r)));
        li.append(button);
        return li;
    });
    $('record-list').replaceChildren(...entries);
    pin(popover,anchor());
}
function paintPopover() {
    if (showingPlaceNetwork()) {
        yearPreview.hidden = true;
        popover.hidden = true;
        return;
    }
    const compact = inlineReading && view === 'spacetime' && point && !selectedLetter;
    // The row keeps its height while the space-time reading is open, so the figure does not
    // shift under the pointer and a second tap hits the intended year.
    // Before a choice the row carries a short hint instead of empty space; its buttons stay invisible.
    yearPreview.hidden = !(inlineReading && view === 'spacetime' && !selectedLetter);
    // The main action opens the chosen year mark (ADR-014), so the row keeps only its label and close.
    yearPreviewOpen.hidden = true;
    yearPreviewClose.style.visibility = compact ? '' : 'hidden';
    if (inlineReading) updateMainAction();
    const previewSite = compact ? knownPlaces.get(point.geo) : null;
    const previewText = compact
        ? previewSite.name + (point.year === null ? '' : ', ' + point.year) + ': ' + num(pointRows().length) + (pointRows().length === 1 ? ' Brief' : ' Briefe')
        : 'Jahresmarke wählen, um ihre Briefe zu öffnen.';
    // The label is a live region: rewrite it only on a change so it is not announced again.
    if (yearPreviewLabel.textContent !== previewText) yearPreviewLabel.textContent = previewText;
    yearPreviewLabel.classList.toggle('spacetime-preview__label--hint', !compact);
    popover.hidden = !point || Boolean(compact);
    if (!point || compact) return;
    const site=knownPlaces.get(point.geo);
    text('point-title',site.name+(point.year===null?'':', '+point.year));
    rowsAtPoint=pointRows().slice().sort(compareRecordDates);
    $('list-view').hidden=Boolean(selectedLetter);
    $('detail').hidden=!selectedLetter;
    $('search-label').hidden=rowsAtPoint.length<=6;
    if(selectedLetter){
        const r=selectedLetter;
        if (renderedPointRecord !== r) {
            text('letter-title', direction(r));
            $('letter-evidence').innerHTML = renderAtlasLetterEvidence(r);
            renderedPointRecord = r;
            popover.scrollTop = 0;
        }
    } else {
        renderedPointRecord = null;
        renderList();
    }
    pin(popover,anchor());
}
function setPeriod(first, last) {
    $('from').value = first;
    $('to').value = last;
    activeDay = $('atlas-day').value = '';
    activeMonth = '';
    if (point?.year && (point.year < first || point.year > last)) {
        point = { ...point, year: null };
        selectedLetter = null;
    }
    applyFilterChange();
}

function selectMonth(month) {
    activeMonth = month;
    activeDay = $('atlas-day').value = '';
    applyFilterChange();
}

function refresh() {
    endMotion();
    $('hover').hidden = true;
    hovered = null;
    document.body.dataset.atlasView = view;
    const showingSpace = isSpatial(view);
    if (!showingSpace) yearPreview.hidden = true;
    const showingTime = view === 'time';
    const showingExchanges = view === 'exchanges';
    const showingContexts = ['collections', 'connections', 'overlap'].includes(view);
    document.body.dataset.atlasWorkspace = showingSpace ? 'space' : 'time';
    const topicHost = $(showingTime ? 'atlas-time-topic' : 'other-filters');
    if ($('topic-filter').parentElement !== topicHost) topicHost.append($('topic-filter'));
    $('atlas-time').hidden = !showingTime;
    $('atlas-space-heading').hidden = !showingSpace || inlineReading;
    text('atlas-space-heading', view === 'map' ? 'Karte der Absendeorte' : 'Absendeorte in Raum und Zeit');
    $('stage').hidden = !showingSpace;
    $('atlas-map-controls').hidden = !showingSpace;
    const yearPicker = $('atlas-mark-year');
    $('atlas-mark-year-filter').hidden = view !== 'spacetime' || yearPicker.options.length <= 1;
    yearPicker.value = point?.year == null ? '' : String(point.year);
    $('atlas-exchanges').hidden = !showingExchanges;
    $('atlas-contexts').hidden = !showingContexts;
    const activeOption = view === 'map' && profile.spacetime ? 'spacetime' : view;
    $('atlas-view-select').value = activeOption;
    for (const [mode, button] of Object.entries(viewButtons)) {
        $(button).setAttribute('aria-pressed', mode === view || (mode === 'spacetime' && view === 'map' && profile.spacetime));
    }
    $('atlas-perspectives').hidden = !showingSpace || !profile.spacetime;
    $('perspective-oblique').setAttribute('aria-pressed', view === 'spacetime');
    $('perspective-top').setAttribute('aria-pressed', view === 'map');
    const selection = selectedRows;
    const usingMap = view === 'map';
    const networkVisible = showingPlaceNetwork();
    document.body.toggleAttribute('data-place-network', networkVisible);
    $('atlas-person-network').hidden = !networkVisible;
    $('atlas-network-places').hidden = !networkVisible;
    if (networkVisible) {
        const currentRows = shapeFrame.bySite.get(point?.geo) || null;
        const placeButtons = $('atlas-network-places').querySelectorAll('button');
        for (const [index, key] of [place, comparePlace].entries()) {
            const site = placeSites.get(key);
            const button = placeButtons[index];
            const count = shapeFrame.bySite.get(site)?.length ?? 0;
            button.textContent = knownPlaces.get(site).name + ' (' + num(count) + ')';
            button.dataset.geo = site;
            button.disabled = count === 0;
            button.setAttribute('aria-pressed', String(point?.geo === site));
        }
        if (currentRows !== networkRows) {
            personNetwork.update(currentRows || [], knownPlaces.get(point?.geo)?.name || '');
            networkRows = currentRows;
        }
    } else networkRows = undefined;
    const canUseMapLibre = usingMap && mapAvailable && !networkVisible;
    $('atlas-map').hidden = !usingMap || networkVisible;
    svg.toggleAttribute('hidden', canUseMapLibre);
    $('atlas-basemap').hidden = !canUseMapLibre;
    if (view !== currentFilterView) {
        $('series-filter').open = view !== 'map' && !(inlineReading && showingTime);
        currentFilterView = view;
    }
    $('atlas-map-counts').hidden = !usingMap || networkVisible;
    if (usingMap && !networkVisible) {
        const counts = new Map();
        for (const { geo, coordinate } of selection) {
            if (coordinate) counts.set(geo, (counts.get(geo) || 0) + 1);
        }
        mapCounts = [...counts];
        atlasMap.show();
        atlasMap.setPlaces(placesForMap());
        atlasMap.setSelected(point?.geo ?? null);
        updateMapCounts();
    } else atlasMap.hide();
    const visible = showingSpace && !usingMap
        ? selection.filter(row => statusFor(row) === 'mapped').length : 0;
    if (showingTime) {
        renderTopicProfile();
        const rows = timeRows;
        const kind = profile.time;
        $('atlas-year-heading').hidden = kind !== 'years' || inlineReading;
        $('atlas-time-chart').hidden = kind !== 'years';
        $('atlas-month-chart').hidden = kind !== 'months';
        $('atlas-chronology').hidden = kind !== 'chronology' && kind !== 'records';
        const timeOptions = $('atlas-time-options');
        if (kind !== 'years') $('atlas-time-chart').before(timeOptions);
        if (kind === 'years') {
            renderAtlasTime($('atlas-time-chart'), {
                rows: baseTimeRows, topicRows: $('topic').value ? rows : null,
                showPeriod: $('atlas-topic-profile').hidden, yearRange: config.years,
                period: [from,to], series: config.series,
                seriesLabel: config.type === 'Briefsprachen' ? 'Nach Sprachen' : 'Nach Gruppen',
                annotateYear: !activeDay && !activeMonth,
                selectedYear: from === to ? from : null, selectPeriod: setPeriod
            });
            const toolbar = $('atlas-time-chart').querySelector('.atlas-time__tools');
            if (toolbar.hidden) $('atlas-time-chart').before(timeOptions);
            else if (timeOptions.parentElement !== toolbar) toolbar.append(timeOptions);
        } else if (kind === 'months') {
            renderAtlasMonths($('atlas-month-chart'), { rows, year: profile.year, selected: activeMonth, selectMonth });
        } else {
            renderAtlasChronology($('atlas-chronology'), selection, {
                title: kind === 'chronology' ? 'Chronologie der Briefe' : 'Briefe',
                timeline: kind === 'chronology', dateLabel, direction,
                openRecord: row => {
                    panelEdition = null;
                    panelScope = 'selection';
                    records.open(selection, row);
                }
            });
        }
    } else if (showingSpace) {
        if (!canUseMapLibre) draw();
        paintPopover();
    } else if (showingExchanges) exchanges.update(selection, exchangeState);
    else if (showingContexts) contexts.update(selection, {
        view, capabilities: contextCapabilities, comparison: config.comparison, collectionYear, datedConflict, overlapPair,
        sourceRows: data[dataset], seriesLabels: new Map(config.series)
    });
    $('atlas-overview').disabled = !selection.length;
    $('atlas-view-select').querySelector('[value="overview"]').disabled = !selection.length;
    const empty = showingSpace && (usingMap ? placesForMap().length === 0 : groups.length === 0);
    $('map-empty').hidden = !empty;
    if (empty) text('map-empty', !selectedRows.length ? 'Keine Briefe für diese Auswahl.' :
        usingMap ? 'Für diese Auswahl fehlen kartierbare Absendeorte.' : 'Für diese Auswahl fehlen Absendeorte mit Koordinaten und Versandjahr im dargestellten Gebiet.');
    $('atlas-import-coverage').hidden = dataset !== 'imported' || !incompleteImports.length;
    if (inlineReading) {
        const header = $('reading-header');
        header.hidden = false;
        text('reading-title', readingTitle());
        $('reading-title').hidden = showingContexts;
        updateMainAction();
        const comparisonLink = $('graz-vienna-link');
        comparisonLink.hidden = dataset !== 'hsa' || from !== 1913 || to !== 1913
            || place !== '2778067' || Boolean(comparePlace && comparePlace !== '2761369');
        const comparisonRoute = networkVisible ? 'view=time&place=2778067'
            : 'view=map&place=2778067&comparePlace=2761369&network=places';
        comparisonLink.href = 'atlas.html?dataset=hsa&from=1913&to=1913&' + comparisonRoute;
        comparisonLink.textContent = networkVisible ? 'Graz in der Zeitansicht' : 'Graz mit Wien vergleichen';
    }
    sidebar.showCount(selection.length);
    $('summary-count').dataset.count = selection.length;
    text('summary-count', num(selection.length) + (selection.length === 1 ? ' Brief' : ' Briefe') + ' in der Auswahl');
    const activeFilters = [];
    if (from !== config.years[0] || to !== config.years[1]) activeFilters.push(from === to ? String(from) : from + '–' + to);
    if (place) {
        const firstName = $('place').selectedOptions[0].text;
        activeFilters.push(comparePlace ? firstName + ' und ' + $('compare-place').selectedOptions[0].text : firstName);
    }
    const titleFilterCount = activeFilters.length;
    for (const key of roles) {
        if ($(key).value) {
            const label = document.querySelector(`label[for="${key}"]`).textContent;
            activeFilters.push(label + ' ' + $(key).selectedOptions[0].text);
        }
    }
    if (series.size < config.series.length) {
        const labels = config.series.filter(([id]) => series.has(id)).map(([, label]) => label);
        activeFilters.push(labels.length === 1 ? labels[0] : num(labels.length) + ' ' + config.type);
    }
    const visibleFilters = inlineReading ? activeFilters.slice(titleFilterCount) : activeFilters;
    $('atlas-active-filters').hidden = !visibleFilters.length;
    text('atlas-active-filters', visibleFilters.join(', '));
    $('reset').setAttribute('aria-disabled', String(!activeFilters.length && !activeDay && !activeMonth));
    const coverageLabel = showingSpace && !usingMap && visible < selection.length
        ? 'Datenlage (' + num(visible) + ' auf der Karte)' : 'Datenlage';
    $('coverage').setAttribute('aria-label', coverageLabel);
    $('coverage').dataset.atlasTip = coverageLabel;
    // Only the visible duplicate is suppressed; the status region stays in the accessibility tree,
    // otherwise changes of the selection size are never announced.
    $('summary-count').classList.toggle('atlas-status-only', inlineReading || showingTime && !$('atlas-topic-profile').hidden
        && (profile.time === 'records' || selection.every(row => Number.isInteger(row.year))));
    $('atlas-undated').hidden = !undatedRows.length || profile.time === 'records' || !showingTime;
    if (undatedRows.length) {
        const scope = $('topic').value ? ' zum Thema' : '';
        const origin = [$('place'), $('compare-place')].filter(field => field.value)
            .map(field => field.selectedOptions[0].text).join(' und ');
        const location = origin ? ' aus ' + origin : '';
        text('atlas-undated', num(undatedRows.length) + ' ' + (undatedRows.length === 1 ? 'Brief' : 'Briefe') + location + scope + ' ohne bestimmbares Versandjahr');
    }
    const mapReading = networkVisible ? (point?.geo ? '' : 'Absendeort wählen, um sein Personennetz zu öffnen.') : mapAvailable ? 'Absendeorte öffnen ihre Briefe. Ringe fassen nahe Orte zusammen.' : 'Kreisfläche nach Briefzahl';
    const cubeReading = 'Höhe = Versandjahr, Breite = Briefzahl';
    text('reading', showingTime ? (activeDay ? dateLabel({date: activeDay}) : activeMonth ? monthLabel.format(new Date(activeMonth + '-01T00:00:00Z')) : '')
        : showingSpace ? (camera.top ? mapReading : cubeReading) : '');
    $('csv').disabled = !selection.length;
    $('json').disabled = !selection.length;
    $('atlas-day-controls').hidden = !showingTime || !['years', 'months'].includes(profile.time) || !timeRows.some(row => row.datePrecision === 'day');
    $('clear-day').hidden = !activeDay;
    $('atlas-time-options').hidden = $('atlas-day-controls').hidden && $('atlas-topic-profile').hidden;
}
const yearPreview = element('div', { className: 'spacetime-preview', hidden: true });
const yearPreviewLabel = element('span', { className: 'spacetime-preview__label' });
yearPreviewLabel.setAttribute('aria-live', 'polite');
const yearPreviewOpen = element('button', { type: 'button' }, 'Briefe öffnen');
const yearPreviewClose = element('button', { type: 'button', ariaLabel: 'Jahresauswahl schließen' }, '×');
yearPreview.append(yearPreviewLabel, yearPreviewOpen, yearPreviewClose);
$('stage').before(yearPreview);
yearPreviewOpen.onclick = () => openAnalysisRecords(pointRows(), yearPreviewLabel.textContent, null, yearPreviewOpen);
yearPreviewClose.onclick = closePanel;

$('atlas-mark-year').onchange = event => {
    const group = groups.find(item => String(item.year) === event.target.value);
    if (group) choosePlace(group.geo, group.year, event.target);
};
function choose(mark) {
    choosePlace(mark.dataset.geo, mark.dataset.year ? Number(mark.dataset.year) : null);
}
function choosePlace(geo, year = null, opener = null) {
    if (showingPlaceNetwork() && evidence.open) evidence.close();
    pointOpener = opener;
    if(camera.top&&point?.geo===geo&&point.year!==null)year=point.year;
    if (camera.top && from === to && shapeFrame.buckets.has(geo + '|' + from)) year = from;
    if (year !== null && !shapeFrame.buckets.has(geo + '|' + year)) year = null;
    point={geo,year};
    selectedLetter=null;
    $('point-export-menu').open = false;
    $('search').value='';
    refresh();
    updateAtlasHistory();
    if (showingPlaceNetwork()) {
        // The redraw replaced the focused mark, so hand focus to its successor.
        if (document.activeElement === document.body) scenePoints.get(geo + '|' + (camera.top ? null : point.year))?.focus({ preventScroll: true });
        return;
    }
    if (inlineReading && view === 'spacetime' && !selectedLetter) {
        if (!opener) yearPreviewOpen.focus({ preventScroll: true });
    } else $('close').focus({preventScroll:true});
}
function closePanel() {
    const key=point?.geo+'|'+(camera.top?null:point?.year);
    point=null;
    selectedLetter=null;
    refresh();
    updateAtlasHistory();
    const mark = scenePoints.get(key);
    const mapCanvas = mapAvailable && view === 'map' ? $('atlas-map').querySelector('canvas') : null;
    const target = pointOpener?.getClientRects().length ? pointOpener : (view === 'time' ? $('view-time') : mapCanvas || mark || svg);
    target.focus({ preventScroll: true });
    pointOpener = null;
}
function renderMotion() {
    if (view === 'map') {
        draw();
        pinToMap();
        updateMapCounts();
        return;
    }
    motion ||= prepareAtlasMotion({ config: sceneConfig, groups, knownPlaces: cubePlaces, bySite: cubeBySite, dataset });
    const visiblePoint = cubePlaces.has(point?.geo) ? point : null;
    drawAtlasMotion($('motion'), { config: sceneConfig, camera, viewport, floorRings, point: visiblePoint, dataset, motion, topColor: mapColor, emphasizedSites });
}
function endMotion() {
    clearTimeout(settle);
    if(scheduled){cancelAnimationFrame(scheduled);scheduled=0;}
    $('stage').classList.remove('moving');
}
function finishMotion() {
    if(!$('stage').classList.contains('moving'))return;
    endMotion();
    draw(true);
    pin(popover,anchor());
}
function queueDraw() {
    clearTimeout(settle);
    if(!drag)settle=setTimeout(finishMotion,130);
    if(!scheduled)scheduled=requestAnimationFrame(()=>{
        scheduled=0;
        renderMotion();
        if (view !== 'map') $('stage').classList.add('moving');
    });
}
function zoomBy(factor) {
    const next = Math.min(3.5, Math.max(.65, camera.zoom * factor));
    if (next === camera.zoom) return;
    cameraTouched = true;
    camera.zoom = next;
    queueDraw();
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
    moved = true;
    cameraTouched = true;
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
        cameraTouched = true;
        const [dx,dy]=moves[e.key];
        if(camera.top||e.shiftKey){camera.dx+=dx*23;camera.dy+=dy*23;}
        else{camera.yaw+=dx*.15;camera.pitch=Math.max(.12,Math.min(1.48,camera.pitch-dy*.10));}
        queueDraw();
    }
});
function exchangeFrom(query) {
    const value = query?.get('exchangeYear');
    return {
        pair: query?.get('pair') || '',
        comparePair: query?.get('comparePair') || '',
        year: /^\d{1,4}$/.test(value || '') ? Number(value) : null
    };
}
function updateExchangeQuery(query) {
    for (const [key, value] of Object.entries({ pair: exchangeState.pair, comparePair: exchangeState.comparePair, exchangeYear: exchangeState.year })) {
        if (value) query.set(key, value);
        else query.delete(key);
    }
}
function openView(next, updateHistory = true) {
    if (!config) return;
    const target = availableView(next);
    if (inlineReading && target !== view && evidence.open) evidence.close();
    if (isSpatial(target)) changePerspective(target);
    view = target;
    if (updateHistory) updateAtlasHistory(true);
    refresh();
    if (isSpatial(view)) fitViewport();
}
$('view-time').onclick = () => openView('time');
$('view-space').onclick = () => openView('map');
$('view-spacetime').onclick = () => openView(spatialView);
$('view-exchanges').onclick = () => openView('exchanges');
$('view-collections').onclick = () => openView('collections');
$('view-overlap').onclick = () => openView('overlap');
$('view-connections').onclick = () => openView('connections');
$('atlas-overview').onclick = exploreSelection;
$('atlas-view-select').onchange = event => {
    const mode = event.target.value;
    if (mode === 'overview') {
        event.target.value = view === 'map' && profile.spacetime ? 'spacetime' : view;
        exploreSelection();
        return;
    }
    openView(mode === 'spacetime' ? spatialView : mode);
};
$('perspective-oblique').onclick = () => openView('spacetime');
$('perspective-top').onclick = () => openView('map');
window.addEventListener('popstate', event => {
    void restoreLocation(new URLSearchParams(location.search), event.state?.atlasImport, event.state?.atlasPair, event.state?.localRoute).catch(error => report(error.message));
});
$('atlas-undated').onclick = () => {
    $('quality').close();
    openAnalysisRecords(undatedRows, 'Briefe ohne Versandjahr', null, $('coverage'));
};
$('point-evidence').onclick = () => openAnalysisRecords(pointRows(), $('point-title').textContent);

$('atlas-day').onchange = event => {
    activeDay = event.target.value;
    activeMonth = '';
    if (activeDay) {
        const year = Number(activeDay.slice(0, 4));
        $('from').value = $('to').value = year;
        if (point?.year && point.year !== year) point = { ...point, year: null };
    }
    applyFilterChange();
    if (activeDay && !inlineReading) records.open(selectedRows);
};
$('clear-day').onclick = () => {
    const date = $('atlas-day');
    activeDay = date.value = '';
    applyFilterChange();
    date.focus();
};
$('reset-camera').onclick = () => {
    perspectiveCameras = {};
    cameraTouched = false;
    atlasMap.reset();
    resetCamera();
    refresh();
};
$('atlas-basemap').onclick = event => {
    const button = event.currentTarget;
    const showDetails = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', showDetails);
    atlasMap.setBasemap(showDetails ? 'detail' : 'overview');
};
$('close').onclick=closePanel;
// The compact year preview shows the same point as the popover, so Escape releases it there too.
for (const surface of [$('records'), yearPreview]) surface.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });
$('record-list').onclick=e=>{
    const id=e.target.closest('button')?.dataset.record;
    if(!id)return;
    focusKey=id;
    selectedLetter=rowsAtPoint.find(r=>r.id===id);
    paintPopover();
    updateAtlasHistory();
    $('back').focus({preventScroll:true});
};
$('back').onclick=()=>{
    selectedLetter=null;
    paintPopover();
    updateAtlasHistory();
    const button=$('record-list').querySelector('button[data-record="'+CSS.escape(focusKey)+'"]');
    button?.focus({preventScroll:true});
};
$('search').oninput=renderList;
$('series').onchange = applyFilterChange;
for (const id of ['place', 'compare-place', ...roles]) $(id).onchange = applyFilterChange;
for (const id of ['from', 'to']) $(id).onchange = event => {
    const [first, last] = readFilterYears($('from'), $('to'), config.years, event.currentTarget);
    setPeriod(first, last);
};
$('reset').onclick=()=>{
    if ($('reset').getAttribute('aria-disabled') === 'true') return;
    for(const c of $('series').querySelectorAll('input'))c.checked=true;
    $('from').value=config.years[0];$('to').value=config.years[1];$('place').value='';
    $('compare-place').value = '';
    for(const id of roles)$(id).value='';
    activeDay = $('atlas-day').value = '';
    activeMonth = '';
    point = null;
    selectedLetter = null;
    applyFilterChange();
};
$('dataset').onchange = async () => {
    const id = $('dataset').value;
    try {
        importTask?.abort();
        await chooseDataset(id);
        if (dataset !== id) return;
        updateAtlasHistory(true);
        closeCollectionMenu();
    } catch (error) {
        $('dataset').value = dataset || '';
        report(error.message);
    }
};
function closeCollectionMenu() {
    const menu = $('atlas-collection-actions');
    menu.open = false;
    menu.querySelector('summary').focus({ preventScroll: true });
}
const sidebar = mountFilterSidebar($('toggle'), () => inlineReading && (['time', 'spacetime', 'exchanges', 'collections', 'overlap'].includes(view) || showingPlaceNetwork()));
function fitViewport() {
    const stage = $('stage');
    const width = stage.clientWidth, height = stage.clientHeight;
    if (!width || !height || (width === viewport.width && height === viewport.height)) return;
    const ratio=Math.min(devicePixelRatio,2);
    viewport={width,height,ratio};
    svg.setAttribute('viewBox','0 0 '+width+' '+height);
    const canvas=$('motion');
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    if(config)refresh();
}
new ResizeObserver(fitViewport).observe($('stage'));
window.addEventListener('resize', fitViewport);
fitViewport();
const reasonLabel={
    year:'Ohne zugewiesenes Versandjahr',
    month:'Ohne zugewiesenen Versandmonat',
    coordinates:'Ohne kartierbaren Absendeort',
    outside:'Außerhalb des aktuellen Kartenausschnitts'
};
function renderQuality() {
    const term=fold($('quality-search').value.trim());
    const rows=(dataGroups[excluded]||[]).filter(r=>!term||fold(direction(r)+' '+dateLabel(r)+' '+r.place).includes(term));
    text('quality-count',num(rows.length)+' Briefe');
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
    // Undated rows never fall inside a year range, so the year reason counts the same rows as #atlas-undated.
    dataGroups = isSpatial(view) ? { year: [...undatedRows], coordinates: [], outside: [] } : { year: [...undatedRows], coordinates: [] };
    if (view === 'time' && profile.time === 'months') dataGroups.month = [];
    const selection = selectedRows;
    const locationWindow = new Map();
    for (const row of selection) {
        if (dataGroups.month && !atlasMonth(row)) dataGroups.month.push(row);
        if (!row.coordinate) dataGroups.coordinates.push(row);
        else if (dataGroups.outside) {
            if (!locationWindow.has(row.geo)) {
                locationWindow.set(row.geo, view === 'map' ? inMapWindow(row.geo) : cubePlaces.has(row.geo));
            }
            if (!locationWindow.get(row.geo)) dataGroups.outside.push(row);
        }
    }
    const mappable = selection.length - dataGroups.coordinates.length;
    const importCoverage = dataset === 'imported' ? incompleteImports.join(' ') : '';
    text('quality-import-coverage', importCoverage);
    $('quality-import-coverage').hidden = !importCoverage;
    text('quality-overview', num(mappable) + ' von ' + num(selection.length) + ' Briefen haben einen kartierbaren Absendeort.');
    const undatedLinkVisible = !$('atlas-undated').hidden;
    const reasons = Object.entries(reasonLabel).filter(([id]) => id in dataGroups
        && !(id === 'year' && undatedLinkVisible));
    $('quality-items').replaceChildren(...reasons.map(([id,label])=>{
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
    const hasTopics = view === 'time' && !$('topic-filter').hidden;
    $('quality-topics').hidden = !hasTopics;
    if (hasTopics) {
        const annotated = profileBase.filter(row => row.topics.some(keyFor)).length;
        text('quality-topics', num(annotated) + ' von ' + num(profileBase.length) + ' mit Themenangabe.');
    }
    const breakdown = coverageDetails(selection, 'Aktuelle Auswahl', (rows, title) => {
        $('quality').close();
        openAnalysisRecords(rows, title, null, $('coverage'));
    }, data[dataset].some(row => row.mentions?.length));
    breakdown.hidden = !selection.length;
    $('quality-breakdown').replaceChildren(breakdown);
    $('quality').showModal();
};
$('dismiss-quality').onclick=()=>$('quality').close();
$('quality-search').oninput=()=>{qualityLimit=40;renderQuality();};
$('quality-more').onclick=()=>{qualityLimit+=40;renderQuality();};
function snapshot() {
    return {dataset,view,from,to,place,comparePlace,day:activeDay,month:activeMonth,series:[...series],
        ...letterFilters,point,camera:camera.top?'top':'oblique', ...(dateReading && {dateReading})};
}
// Only carry filters across as URL parameters if they select the very same source records.
function sharedOverview() {
    if (dataset !== 'hsa') return null;
    const temporal = from !== config.years[0] || to !== config.years[1] ? { min: from, max: to } : null;
    const languages = series.size === config.series.length ? null : [...series];
    const filters = { temporal, languages, place, subject: letterFilters.topic };
    let position = 0;
    for (const row of data.hsa) {
        if (matchesLetterFilters(row.letter, filters) && selectedRows[position++] !== row) return null;
    }
    if (position !== selectedRows.length) return null;
    const params = new URLSearchParams({ view: 'overview', json: 'data/hsa-letters.json' });
    if (temporal) {
        params.set('yearMin', from);
        params.set('yearMax', to);
    }
    if (languages) params.set('langs', languages.join(','));
    if (place) params.set('place', place);
    if (filters.subject) params.set('subject', filters.subject);
    return 'explore.html?' + params;
}

async function exploreSelection() {
    if (!selectedRows.length || $('atlas-overview').disabled) return;
    const shared = sharedOverview();
    if (shared) {
        location.assign(shared);
        return;
    }
    // A snapshot has its own slot. Never replace the original CMIF upload or
    // resolve an expired selection to another source with similar identifiers.
    const rows = selectedRows;
    const title = $('atlas-collection-label').textContent;
    $('atlas-overview').disabled = true;
    try {
        const selection = await atlasSelection(rows, snapshot(), title);
        if (selectedRows !== rows) return;
        await saveDataset(selection);
        if (selectedRows === rows) location.assign('explore.html?view=overview&selection=' + selection.sourceInfo.identity);
    } catch (error) {
        report('Die Auswahl konnte in diesem Tab nicht gespeichert werden. Bitte die Auswahl verkleinern.');
        console.warn(error);
    } finally {
        $('atlas-overview').disabled = !selectedRows.length;
    }
}

function exportSelection(type, scope) {
    const isPoint = scope === 'point';
    if (isPoint && !point) return;
    const filters = { ...snapshot(), scope, point: isPoint ? point : null };
    downloadRows(type, isPoint ? pointRows() : selectedRows, filters, isPoint ? 'punktbelege' : 'auswahl');
}
// The file name says which collection and period it holds, so several downloads stay apart.
function exportFileName(scopeName, filters) {
    const slug = text => fold(text || '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    const title = slug($('dataset').selectedOptions[0]?.text) || slug(dataset);
    const period = filters.from === filters.to ? String(filters.from ?? '') : filters.from + '-' + filters.to;
    return ['correspexplorer', title, period, scopeName].filter(Boolean).join('_');
}
function downloadRows(type, rows, filters, scopeName) {
    // atlas_map_status describes the coordinate, not what the active view happens to draw,
    // so the same selection exports the same status from every view.
    downloadFile(exportAtlasRows(rows, row => row.coordinate ? 'mapped' : 'coordinates', filters, type, {
        recordIds: inlineReading,
        meta: { id: dataset, title: $('dataset').selectedOptions[0]?.text || null },
        source: dataset === 'imported' && importedSource ? { type: 'correspsearch', source: importedSource } : null,
        imports: dataset === 'imported' ? importReports : []
    }),
        exportFileName(scopeName, filters) + '.' + type,
        type === 'csv' ? 'text/csv;charset=utf-8' : 'application/json');
}
for (const type of ['csv', 'json']) {
    $(type).onclick = () => exportSelection(type, 'selection');
    $('point-' + type).onclick = () => exportSelection(type, 'point');
}
function atlasURL() {
    const url = new URL(location.href);
    const state = snapshot();
    url.search = '';
    if (dataset === 'imported' && importedSource) url.searchParams.set('source', importedSource);
    else url.searchParams.set('dataset', dataset);
    for (const key of ['view', 'from', 'to', 'place', 'comparePlace', 'day', 'month', ...roles, 'camera']) {
        if (state[key]) url.searchParams.set(key, state[key]);
    }
    if (usePlaceNetwork) url.searchParams.set('network', 'places');
    if (state.series.length !== config.series.length) url.searchParams.set('series', state.series.join(','));
    if (view === 'exchanges') updateExchangeQuery(url.searchParams);
    if (view === 'overlap' && dataset !== 'imported') {
        for (const id of overlapPair) url.searchParams.append('overlapSource', id);
    }
    if (view === 'collections' && collectionYear) url.searchParams.set('collectionYear', collectionYear);
    if (dateReading && dateReading !== 'cmif') url.searchParams.set('dateReading', dateReading);
    if (point) {
        url.searchParams.set('geo', point.geo);
        if (point.year !== null) url.searchParams.set('year', point.year);
    }
    if (selectedLetter) url.searchParams.set('record', selectedLetter.id);
    return url;
}
function updateAtlasHistory(push = false) {
    if (!config) return;
    const url = atlasURL();
    const version = dataset === 'imported' ? importVersion : null;
    const state = version === null ? null : { atlasImport: version };
    const workspace = importedWorkspaces.get(version);
    if (workspace && !importedSource) {
        // A local name, filename or record id must not become part of a URL.
        const query = url.search;
        const routes = workspace.routes ??= [];
        const index = routes.indexOf(query);
        state.localRoute = index < 0 ? routes.push(query) - 1 : index;
        url.search = new URLSearchParams({ dataset: 'imported', view });
    }
    if (workspace && view === 'overlap' && overlapPair.length === 2) {
        // Keep local source identifiers in memory, even when two pairs share a URL.
        const pairs = workspace.pairs ??= [];
        const index = pairs.findIndex(([a, b]) => a === overlapPair[0] && b === overlapPair[1]);
        state.atlasPair = index < 0 ? pairs.push([...overlapPair]) - 1 : index;
    }
    if (url.href !== location.href || (history.state?.atlasImport ?? null) !== version ||
        history.state?.atlasPair !== state?.atlasPair || history.state?.localRoute !== state?.localRoute) {
        history[push ? 'pushState' : 'replaceState'](state, '', url);
    }
}
initDisclosureMenus(['atlas-collection-actions', 'export-menu', 'point-export-menu'].map($).filter(Boolean));
$('share').onclick=async()=>{
    const url = atlasURL();
    try{
        await navigator.clipboard.writeText(url.href);
        report('Link zur Auswahl kopiert.');
    }catch{
        const link=element('a',{href:url.href},'Link zur Auswahl öffnen');
        const menu=$('export-menu').querySelector('div');
        menu.querySelector('[data-ansichtslink]')?.remove();
        link.dataset.ansichtslink = '';
        menu.append(link);
        link.focus();
    }
};
function report(message = '') {
    text('message', message);
    $('message').hidden = !message;
}

function configureExample(id) {
    const rows = data[id];
    if (id === 'triangle') {
        datasets.triangle.years = fitImportedData(rows).years;
        return;
    }
    if (id === 'schoenbach') {
        datasets[id] = { ...fitImportedData(rows), labels: [...new Set(rows.map(row => row.place).filter(Boolean))] };
    }
    const counts = new Map();
    for (const row of rows) counts.set(row.series, (counts.get(row.series) || 0) + 1);
    const letters = rows.map(row => row.letter);
    registerLanguageLabels(letters);
    const colors = computeLanguageColors(letters);
    datasets[id].type = 'Briefsprachen';
    datasets[id].series = [...counts].sort((a,b) => b[1]-a[1])
        .map(([code]) => [code, languageLabel(code), colors[code] || colors.other]);
}

async function chooseDataset(id, query = null) {
    const request = ++loadingExample;
    if (!data[id]) {
        const resources = await getBaseResources();
        if (id === 'schoenbach-comparison') {
            const { rows, comparison } = await openSchoenbachComparison(resources.cache);
            data[id] = rows;
            datasets[id] = {
                ...fitImportedData(rows), comparison, type: 'Bestände', labels: [],
                series: comparison.sources.map(({ dataset, title }, index) =>
                    [dataset, title, collectionColors[index % collectionColors.length]])
            };
        } else {
            data[id] = await openAtlasExample(id, resources.cache);
            configureExample(id);
        }
    }
    if (request !== loadingExample) return;
    loadDataset(id, query);
    if (view !== 'time') fitViewport();
}

function activateImportedWorkspace(version, workspace) {
    importVersion = version;
    importedSource = workspace.source;
    incompleteImports = [...workspace.warnings, ...workspace.pageWarnings];
    importReports = workspace.reports;
    data.imported = workspace.rows;
    datasets.imported = workspace.config;
    const option = $('dataset').querySelector('[value="imported"]') || new Option('', 'imported');
    option.textContent = workspace.title;
    if (!option.parentElement) $('dataset').add(option);
}

async function loadSources(payload) {
    importTask?.abort();
    const request = new AbortController();
    importTask = request;
    const existing = payload.replace ? [] : data.imported || [];
    const resources = await getBaseResources();
    if (payload.signal?.aborted) request.abort(payload.signal.reason);
    else payload.signal?.addEventListener('abort', () => request.abort(payload.signal.reason), { once: true });
    try {
        const outcome = await importAtlasSources(payload, resources.cache, existing, (title, index, batch, loaded, total) => {
            const progress = loaded === undefined ? '' : ' | ' + num(loaded) + (total ? ' von ' + num(total) : '') + ' geladen';
            const message = 'Lade ' + index + ' von ' + batch + ': ' + title + progress;
            if (payload.progress) payload.progress(message);
            else report(message);
        }, request.signal);
        if (request.signal.aborted || importTask !== request) return;
        const notices = [...new Set([...outcome.failures.map(failure => failure.title + ': ' + failure.message),
            ...outcome.partial, ...outcome.incomplete, ...outcome.pageWarnings])];
        if (!outcome.rows.length) throw new Error(notices.join(' ') || 'Keine Briefe geladen.');
        const rows = [...existing, ...outcome.rows];
        const editions = new Map(rows.map(row => [row.series, row.collection]));
        const workspace = {
            rows,
            source: !existing.length && !payload.files?.length && payload.queries?.length === 1
                ? publicSource(payload.queries[0].url) : null,
            warnings: [...(payload.replace ? [] : importedWorkspaces.get(importVersion)?.warnings || []), ...outcome.incomplete],
            pageWarnings: outcome.pageWarnings,
            reports: [...(payload.replace ? [] : importReports), ...(outcome.imports || [])],
            title: editions.size === 1 ? editions.values().next().value : 'Geladene Bestände',
            config: {
                ...fitImportedData(rows), type: 'Bestände',
                series: [...editions].map(([key, label], index) => [key, label, collectionColors[index % collectionColors.length]]),
                labels: [...new Set(rows.filter(row => row.coordinate).map(row => row.place))].slice(0,14)
            }
        };
        const version = crypto.getRandomValues(new Uint32Array(4)).join('-');
        importedWorkspaces.set(version, workspace);
        activateImportedWorkspace(version, workspace);
        const openDataset = dataset;
        await chooseDataset('imported', payload.query || null);
        if (payload.query) history.replaceState({ atlasImport: version }, '', location.href);
        else updateAtlasHistory(Boolean(openDataset && openDataset !== 'imported'));
        report(notices.length ? notices.join(' ') : num(outcome.rows.length) + ' Briefe geladen.');
    } catch (error) {
        if (importTask === request && !request.signal.aborted) report(error.message);
        throw error;
    } finally {
        if (importTask === request) importTask = null;
    }
}

const evidence = $('atlas-evidence');
let panelEdition = null;
let panelScope = 'subset';
const records = mountAtlasRecords(evidence, { dateLabel, direction, fold, num,
    exportRows: inlineReading ? (type, rows, label, search) => downloadRows(type, rows, {
        ...snapshot(), scope: 'evidence', label, search, collectionYear: panelEdition ? (collectionYear ?? config.comparison?.year) : null, edition: panelEdition
    }, 'briefnachweise') : null
});
// The main action follows the local choice (ADR-014): with a year mark in space-time, a year in
// the exchanges or a comparison year chosen, it opens those letters and names their number.
function localScope() {
    if (!inlineReading || !config) return null;
    if (view === 'spacetime' && point && !selectedLetter)
        return { rows: pointRows(), title: (knownPlaces.get(point.geo)?.name ?? '') + (point.year === null ? '' : ', ' + point.year) };
    if (view === 'exchanges' && exchangeState.year != null && exchangeState.yearRows?.length)
        return { rows: exchangeState.yearRows, title: 'Briefwechsel ' + exchangeState.year };
    const year = collectionYear ?? config.comparison?.year;
    if (view === 'collections' && config.comparison && Number.isInteger(year))
        return { rows: selectedRows.filter(row => row.year === year), title: 'Bestände ' + year };
    return null;
}
function updateMainAction() {
    const local = localScope();
    const count = local ? local.rows.length : selectedRows.length;
    text('open-evidence', num(count) + (count === 1 ? ' Brief öffnen' : ' Briefe öffnen'));
    $('open-evidence').disabled = !count;
}
function openAnalysisRecords(rows, title, edition = null, opener = document.activeElement) {
    panelEdition = edition;
    panelScope = 'subset';
    records.open(rows, null, title, true, opener);
}
function readingTitle() {
    const locations = [$('place'), $('compare-place')].filter(field => field.value)
        .map(field => field.selectedOptions[0].text);
    const time = activeDay || activeMonth || (from === to ? 'im Jahr ' + from : 'von ' + from + ' bis ' + to);
    const period = from !== config.years[0] || to !== config.years[1] || activeDay || activeMonth;
    if ((view === 'time' || view === 'spacetime' || showingPlaceNetwork()) && locations.length) {
        const years = from === to ? String(from) : from + '–' + to;
        return locations.join(' und ') + ' ' + (activeDay || activeMonth || years);
    }
    return [view === 'exchanges' ? 'Briefwechsel' : 'Briefe', locations.length ? 'aus ' + locations.join(' und ') : '', period ? time : ''].filter(Boolean).join(' ');
}
function openReading(focus = true, opener = document.activeElement) {
    panelEdition = null;
    panelScope = 'selection';
    records.open(selectedRows, null, 'Briefe der Auswahl', focus, opener);
}
if (inlineReading) {
    const title = element('h1', {id:'reading-title'});
    const button = $('open-evidence');
    const header = element('section', {id:'reading-header',hidden:true});
    header.append(title);
    const area = element('div', {className:'reading-workspace'});
    const graphic = element('div', {className:'reading-graphic'});
    $('atlas-space-heading').before(header);
    $('atlas-time').before(area);
    graphic.append($('atlas-map-controls'), $('stage'), $('map-empty'), $('atlas-person-network'), $('atlas-time'), $('atlas-exchanges'), $('atlas-contexts'));
    $('other-filters').append($('compare-place-filter'));
    area.append(graphic, evidence);
    const actions = element('div', {className:'reading-actions'});
    header.append(actions);
    actions.append(element('a', {id:'graz-vienna-link', hidden:true}), button, $('export-menu'), $('coverage'));
}

mountAtlasTopicPicker($('topic'));

const personNetwork = mountPersonNetwork($('atlas-person-network'), {
    openRecords: (rows, title, opener) => openAnalysisRecords(rows, title, null, opener)
});
document.querySelector('.atlas-network-jump').addEventListener('click', event => {
    event.preventDefault();
    const network = $('atlas-person-network');
    network.focus({ preventScroll: true });
    network.scrollIntoView({ block: 'start' });
});
$('atlas-network-places').addEventListener('click', event => {
    const placeButton = event.target.closest('button[data-geo]');
    if (!placeButton) return;
    choosePlace(placeButton.dataset.geo);
});

const exchanges = mountAtlasExchanges($('atlas-exchanges'), {
    openRecords: openAnalysisRecords,
    hasWorkspaceHeading: inlineReading,
    onStateChange: next => {
        exchangeState = next;
        if (inlineReading) updateMainAction();
        if (view === 'exchanges') updateAtlasHistory();
    }
});
const contexts = mountAtlasContexts($('atlas-contexts'), {
    openRecords: openAnalysisRecords,
    syncEdition: (edition, rows, title) => {
        if (inlineReading && evidence.open && panelScope === 'subset' && panelEdition === edition) records.open(rows, null, title, false);
    },
    onPair: pair => {
        overlapPair = pair;
        updateAtlasHistory(true);
    },
    onYearChange: year => {
        collectionYear = year;
        if (inlineReading) updateMainAction();
        updateAtlasHistory();
    },
    onDateReadingChange: reading => {
        dateReading = reading;
        applyFilterChange();
        $('atlas-contexts').querySelector('input[name="atlas-date-reading"]:checked')?.focus({ preventScroll: true });
    }
});
const people = mountAtlasPeople($('atlas-people'));
const catalogue = mountAtlasCatalog({ dialog: $('atlas-import'), onLoad: loadSources });
$('open-evidence').onclick = () => {
    if (!config) return;
    const local = localScope();
    if (local) openAnalysisRecords(local.rows, local.title, null, $('open-evidence'));
    else inlineReading ? openReading(true, $('open-evidence')) : records.open(selectedRows);
};
for (const [button, mode] of [['open-catalog', 'catalog'], ['open-import', 'files']]) {
    $(button).onclick = () => {
        $('atlas-collection-actions').open = false;
        catalogue.open(mode);
    };
}
$('open-people').onclick = () => {
    closeCollectionMenu();
    people.open();
};
$('atlas-import').addEventListener('close', () => {
    const focused = document.activeElement;
    if (!focused || focused === document.body || $('atlas-import').contains(focused)
        || $('atlas-collection-actions').contains(focused)) {
        const menu = $('atlas-collection-actions').querySelector('summary');
        // On the entry the header is hidden; the collection search takes the focus back.
        const fallback = [$('collection-search-query'), $('start-catalogue-query')].find(field => field?.getClientRects().length);
        (menu.getClientRects().length ? menu : fallback)?.focus({ preventScroll: true });
    }
});
$('cmif').onchange = async event => {
    const files = [...event.target.files];
    event.target.value = '';
    if (files.length) {
        try { await loadSources({ files }); }
        catch (error) { report(error.message); }
    }
};

function exampleFrom(query) {
    const id = query.get('dataset');
    if (['hsa', 'triangle', 'schoenbach', 'schoenbach-comparison'].includes(id)) return id;
    return !id && requestedView(query) && !query.has('source') ? 'hsa' : null;
}

function publicSource(value) {
    const href = safeUrl(value);
    if (!href) return null;
    const url = new URL(href);
    return url.origin === 'https://correspsearch.net' && url.pathname === '/api/v2.0/tei-json.xql' &&
        !url.username && !url.password && !url.hash ? url.href : null;
}

async function restoreLocation(query, version, pairIndex, localRoute) {
    report();
    // History holds only an opaque tab-local key. Source rows, file names and results stay in memory.
    const workspace = importedWorkspaces.get(version);
    if (workspace) {
        if (Number.isInteger(localRoute) && workspace.routes?.[localRoute]) {
            query = new URLSearchParams(workspace.routes[localRoute]);
        }
        query.delete('overlapSource');
        const pair = Number.isInteger(pairIndex) && workspace.pairs?.[pairIndex];
        if (pair) pair.forEach(id => query.append('overlapSource', id));
        importTask?.abort();
        if (dataset === 'imported' && importVersion === version) {
            restoreSelection(query);
        } else {
            activateImportedWorkspace(version, workspace);
            await chooseDataset('imported', query);
        }
        return;
    }
    const source = publicSource(query.get('source'));
    if (source) {
        if (importedSource === source && data.imported) {
            importTask?.abort();
            if (dataset === 'imported') restoreSelection(query);
            else await chooseDataset('imported', query);
        } else {
            const entry = await describeAtlasSource(source);
            if (query.toString() !== new URLSearchParams(location.search).toString()) return;
            await loadSources({ queries: [{ ...entry, url: source, title: entry?.title || 'correspSearch' }], query, replace: true });
        }
        return;
    }
    importTask?.abort();
    const id = exampleFrom(query);
    if (id === dataset && config) restoreSelection(query);
    else if (id) await chooseDataset(id, query);
    else if (query.get('dataset') === 'imported') {
        if (config) location.reload();
        else report('Öffnen Sie die CMIF-Datei erneut. Der Bestand ist an diesen Tab gebunden.');
    }
    else if (query.has('dataset') && !query.has('source')) {
        if (config) location.reload();
        else report('Der Direktlink nennt einen unbekannten Bestand. Suchen Sie einen Bestand oder öffnen Sie eine CMIF-Datei.');
    }
    else if (!query.has('source') && config) location.reload();
    else if (query.has('source')) report('Der Direktlink enthält keine unterstützte correspSearch-Adresse.');
}

async function startAtlas() {
    const mode = params.get('import');
    if (mode === 'people') {
        people.open($('atlas-collection-actions').querySelector('summary'));
        return;
    }
    if (['catalog', 'files', 'url'].includes(mode)) {
        catalogue.open(mode, { query: params.get('q'), source: params.get('catalogSource') });
        return;
    }
    await restoreLocation(params);
}

startAtlas().catch(error=>{
    text('coverage','Daten konnten nicht geladen werden');
    report(error.message);
});
