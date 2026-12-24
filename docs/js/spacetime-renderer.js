// Longitude runs east, the ground depth runs south, and screen y increases downward.
export function createProjection({ yaw, pitch }) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    return (x, z, h) => {
        const depth = x * sy + z * cy;
        return { x: x * cy - z * sy, y: depth * sp - h * cp, depth: depth * cp + h * sp };
    };
}

// A round step for axis ticks: at most about `count` ticks over the span
function niceStep(span, count) {
    for (const step of [0.5, 1, 2, 5, 10, 15, 20, 25, 30, 50, 100]) {
        if (span / step <= count) return step;
    }
    return 100;
}

function mapCorners([west, east, south, north]) {
    return [[west, south], [east, south], [east, north], [west, north]];
}

export function groupSpaceTimeRows(rows) {
    const buckets = new Map(), bySite = new Map();
    for (const row of rows) {
        const key = row.geo + "|" + row.year;
        if (!buckets.has(key)) buckets.set(key, { geo: row.geo, year: row.year, rows: [] });
        buckets.get(key).rows.push(row);
        if (!bySite.has(row.geo)) bySite.set(row.geo, []);
        bySite.get(row.geo).push(row);
    }
    return { buckets, bySite, groups: [...buckets.values()] };
}

export function countryRings(features, [west, east, south, north]) {
    return features.flatMap(({ geometry }) => {
        const polygons = geometry?.type === "Polygon" ? [geometry.coordinates]
            : geometry?.type === "MultiPolygon" ? geometry.coordinates : [];
        return polygons.flatMap(([ring]) => {
            if (!ring || ring.length < 3) return [];
            let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
            for (const [lon, lat] of ring) {
                left = Math.min(left, lon); right = Math.max(right, lon);
                bottom = Math.min(bottom, lat); top = Math.max(top, lat);
            }
            return right < west || left > east || top < south || bottom > north ? [] : [ring];
        });
    });
}

const GROUND_COLORS = { sea: "#e1ebec", land: "#e9e5d6", frame: "#aaa898", coast: "#a5a495" };

function makeSvg(name, attrs={}, caption) {
    const node = document.createElementNS('http://www.w3.org/2000/svg',name);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    if (caption !== undefined) node.textContent=caption;
    return node;
}
function projector(config,camera,viewport) {
    const [west,east,south,north]=config.bounds;
    const centerLon=(west+east)/2, centerLat=(south+north)/2;
    const xScale=Math.cos(centerLat*Math.PI/180);
    const spin = createProjection(camera);
    const c=Math.cos(camera.yaw), s=Math.sin(camera.yaw), p=Math.sin(camera.pitch), cosPitch=Math.cos(camera.pitch);
    const breadth=(east-west)*xScale, depth=north-south;
    const maxWidth=Math.abs(c)*breadth+Math.abs(s)*depth;
    const projectedDepth=(Math.abs(s)*breadth+Math.abs(c)*depth)*p;
    const {width,height}=viewport;
    const left=width<700?46:69, right=width<700?15:29, top=44, bottom=24;
    const availableWidth=width-left-right, availableHeight=height-top-bottom;
    const groundLimit=availableHeight*.55;
    const scale=Math.min(availableWidth/maxWidth,groundLimit/Math.max(.01,projectedDepth));
    const groundHeight=projectedDepth*scale;
    const timeScale=(availableHeight-groundHeight)*.97/Math.max(.85,cosPitch);
    const timeHeight=timeScale*cosPitch;
    const yearRange=Math.max(1,config.years[1]-config.years[0]);
    const centerX=left+availableWidth/2+camera.dx;
    const centerY=top+availableHeight/2+camera.dy;
    const zoom=camera.zoom;
    return (lon,lat,year=config.years[0])=>{
        const x=(lon-centerLon)*xScale,z=centerLat-lat;
        const elevation=timeScale*(year-config.years[0])/yearRange;
        const projected=spin(x*scale,z*scale,elevation);
        return [centerX+projected.x*zoom,centerY+(projected.y+timeHeight/2)*zoom];
    };
}

function markSize(count) {
    return 3.2 + 1.6 * Math.sqrt(count);
}
function segmentsForRows(rows, series) {
    const counts = new Map();
    for (const row of rows) counts.set(row.series, (counts.get(row.series) || 0) + 1);
    return series.flatMap(([id, , color]) => counts.has(id) ? [[color, counts.get(id) / rows.length]] : []);
}

const rowSegments = new WeakMap();

function cachedSegmentsForRows(rows, series) {
    const cached = rowSegments.get(rows);
    if (cached?.series === series) return cached.segments;
    const segments = segmentsForRows(rows, series);
    rowSegments.set(rows, { series, segments });
    return segments;
}

export function drawSpacetimeScene(svg, { camera, viewport, config, floorRings, knownPlaces,
    point, bySite: rowsBySite, groups, axisLabel, countLabel, countLabelOne, controlsId, selectionLabel }) {
    const project=projector(config,camera,viewport);
    const corners = mapCorners(config.bounds);
    const floor=corners.map(p=>project(...p));
    const path=ps=>ps.map(([x,y],i)=>(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)).join(' ')+'Z';
    const base=makeSvg('g');
    const axis=makeSvg('g',{'pointer-events':'none'});
    const marks = makeSvg('g');
    const numbers = new Intl.NumberFormat('de');
    function line(on,a,b,stroke,width=1) {
        on.append(makeSvg('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke,'stroke-width':width}));
    }
    const clip=makeSvg('clipPath',{id:'floor'});
    clip.append(makeSvg('path',{d:path(floor)}));
    base.append(clip,makeSvg('path',{d:path(floor),fill:GROUND_COLORS.sea,stroke:GROUND_COLORS.frame}));
    const countries=makeSvg('g',{'clip-path':'url(#floor)'});
    for(const ring of floorRings) countries.append(makeSvg('path',{d:path(ring.map(p=>project(...p))),fill:GROUND_COLORS.land,stroke:GROUND_COLORS.coast,'stroke-width':.85}));
    base.append(countries);
    const min=config.years[0],max=config.years[1];
    const corner=floor.reduce((a,b,i)=>b[0]<floor[a][0]?i:a,0);
    const tick=corner%2===0?corner+1:corner-1;
    const origin = corners[corner];
    const guideEnd = corners[tick];
    line(axis, project(...origin), project(...origin, max), '#78796c');
    const top=project(...origin,max);
    axis.append(makeSvg('text',{x:top[0]-9,y:top[1]-16,class:'axis','text-anchor':viewport.width<700?'start':'end'},axisLabel));
    const step = Math.max(1, Math.ceil(niceStep(max - min, 7)));
    const years = new Map([[min, project(...origin, min)], [max, project(...origin, max)]]);
    for (let year = Math.ceil(min / step) * step; year < max; year += step) {
        const position = project(...origin, year);
        const overlaps = [...years.values()].some(point => Math.abs(point[1] - position[1]) < 15);
        if (year - min > step * 0.45 && max - year > step * 0.45 && !overlaps) years.set(year, position);
    }
    for (const [y, a] of years) {
        line(axis, a, project(...guideEnd, y), '#c7c3b3', .65);
        axis.append(makeSvg('text',{x:a[0]-8,y:a[1]+4,class:'axis','text-anchor':'end'},y));
    }
    const scenePoints = new Map();
    const bySite=[...rowsBySite].sort((a,b)=>b[1].length-a[1].length);
    const datedSites = bySite.filter(([, rows]) => rows.some(row => Number.isFinite(row.year)));
    const drawSites = new Set(datedSites.slice(0,20).map(([key])=>key));
    const labelPositions=[];
    const narrowLabels=viewport.width<700;
    const labelSite=point&&knownPlaces.get(point.geo);
    if(labelSite)labelPositions.push(project(labelSite.lon,labelSite.lat));
    for(const [geo,rows] of datedSites) {
        const site=knownPlaces.get(geo);
        const a=project(site.lon,site.lat);
        if(drawSites.has(geo))line(base,a,project(site.lon,site.lat,Math.max(...rows.map(r=>r.year ?? -Infinity))),'#92978c',.7);
        const labelIsClear=!labelPositions.some(([x,y])=>Math.abs(a[0]-x)<(narrowLabels?70:53)&&Math.abs(a[1]-y)<(narrowLabels?24:16));
        if(geo===point?.geo || (config.labels.includes(site.name)&&labelIsClear)){
            const nearRightEdge = a[0] > viewport.width - 110;
            base.append(makeSvg('text', {
                x: a[0] + (nearRightEdge ? -7 : 7),
                y: a[1] + 14,
                'text-anchor': nearRightEdge ? 'end' : 'start',
                class: 'map-label'
            }, site.name));
            labelPositions.push(a);
        }
    }
    // DOM order is also the Tab order of the marks: sites by letter count, then years ascending.
    // The active mark goes last so it is drawn on top.
    const siteRank=new Map(bySite.map(([geo],index)=>[geo,index]));
    const ordering=[...groups].sort((a,b)=>Number(a.geo===point?.geo&&a.year===point.year)-Number(b.geo===point?.geo&&b.year===point.year)
        ||(siteRank.get(a.geo)??Infinity)-(siteRank.get(b.geo)??Infinity)
        ||(a.year??-Infinity)-(b.year??-Infinity));
    const singleSite = ordering.length > 1
        && ordering.every(record => record.geo === ordering[0].geo && Number.isInteger(record.year));
    const boundaryYears = new Set();
    if (singleSite) {
        const years = ordering.map(record => record.year);
        boundaryYears.add(Math.min(...years));
        boundaryYears.add(Math.max(...years));
    }
    // The focused year's own label (drawn below) takes precedence over a boundary label next to it.
    const focusSite = point?.year ? knownPlaces.get(point.geo) : null;
    const focusLabelY = focusSite ? project(focusSite.lon, focusSite.lat, point.year)[1] - 12 : null;
    for(const record of ordering){
        const {geo,year,rows}=record;
        const site=knownPlaces.get(geo);
        const [x,y]=project(site.lon,site.lat,year??config.years[0]);
        const active=geo===point?.geo&&year===point.year;
        const key=geo+'|'+year;
        const width = markSize(rows.length);
        const height = active ? 7 : 4;
        const group=makeSvg('g',{class:'mark','data-geo':geo,'data-year':year===null?'':year,'aria-label':site.name+(year===null?'':', '+year)+', '+rows.length+' '+(rows.length===1?countLabelOne:countLabel),role:'button',tabindex:active||drawSites.has(geo)?0:-1});
        const hitHeight = 9;
        group.append(makeSvg('rect',{class:'target',x:x-Math.max(7,width/2+2),y:y-hitHeight/2,width:Math.max(14,width+4),height:hitHeight,rx:3,fill:'transparent'}));
        let offset=x-width/2;
        const segments = cachedSegmentsForRows(rows, config.series);
        for(const [color, fraction] of segments) {
            const w=width*fraction;
            const style={fill:color,'pointer-events':'none',opacity:point&&!active?.57:1};
            group.append(makeSvg('rect', { x: offset, y: y - height / 2, width: w, height, ...style }));
            offset+=w;
        }
        if(active){
            const border=makeSvg('rect',{x:x-width/2-4,y:y-7,width:width+8,height:14,rx:4,fill:'none',stroke:'#273a3e','stroke-width':1.5,'pointer-events':'none'});
            group.append(border);
            group.setAttribute('aria-expanded','true');
            group.setAttribute('aria-controls',controlsId);
        }
        if (ordering.length === 1 && !active) {
            const onLeft = x > viewport.width / 2;
            group.append(makeSvg('text', {x: x + (onLeft ? -9 : 9), y: y - 12,
                'text-anchor': onLeft ? 'end' : 'start', class:'map-label active', 'pointer-events':'none'
            }, site.name + ', ' + year + ' (' + numbers.format(rows.length) + ')'));
        }
        const boundaryLabelY = y + (year === Math.max(...boundaryYears) ? -6 : 12);
        if (boundaryYears.has(year) && !active && (focusLabelY === null || Math.abs(boundaryLabelY - focusLabelY) >= 18)) {
            const onLeft = x > viewport.width / 2;
            group.append(makeSvg('text', {
                x: x + (onLeft ? -1 : 1) * (width / 2 + 6), y: boundaryLabelY,
                'text-anchor': onLeft ? 'end' : 'start', class: 'map-label active', 'pointer-events': 'none'
            }, year + ': ' + numbers.format(rows.length) + (rows.length === 1 ? ' Brief' : ' Briefe')));
        }
        marks.append(group);
        scenePoints.set(key,group);
    }
    if(point?.year && knownPlaces.has(point.geo)){
        const site=knownPlaces.get(point.geo);
        const start=project(site.lon,site.lat), end=project(site.lon,site.lat,point.year);
        line(axis,start,end,'#496263',1.25);
        const placeAndYear = selectionLabel(site, point.year);
        const leftOfMark = end[0] > 165;
        axis.append(makeSvg('text', {
            x: end[0] + (leftOfMark ? -12 : 12), y: end[1] - 12,
            'text-anchor': leftOfMark ? 'end' : 'start', class: 'map-label active'
        }, placeAndYear));
    }
    svg.replaceChildren(base, axis, marks);
    return scenePoints;
}
