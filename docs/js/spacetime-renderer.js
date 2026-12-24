import { escapeHtml } from './utils.js';
import { OUTSIDE_OPACITY } from './selection-ui.js';

const HEIGHT_HALF = 0.65;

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

function areaRadius(count, max, radius) {
    return radius * Math.sqrt(count / Math.max(1, max));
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

function traceRing(path, points) {
    path.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) path.lineTo(...points[i]);
    path.closePath();
}

const groundPaths = new WeakMap();

function groundPath(rings, project) {
    let path = groundPaths.get(rings);
    if (!path) {
        path = new Path2D();
        for (const ring of rings) traceRing(path, ring);
        groundPaths.set(rings, path);
    }
    // The floor is affine. Transform its path in Canvas and stroke in screen coordinates so
    // outlines stay the same width at every pitch and zoom.
    const [x, y] = project([0, 0]);
    const [eastX, eastY] = project([1, 0]);
    const [northX, northY] = project([0, 1]);
    const projected = new Path2D();
    projected.addPath(path, new DOMMatrix([eastX - x, eastY - y, northX - x, northY - y, x, y]));
    return projected;
}

function drawCanvasGround(ctx, floor, rings, project, { sea, land, frame, coast }) {
    ctx.lineWidth = 1;
    ctx.beginPath();
    traceRing(ctx, floor);
    ctx.fillStyle = sea;
    ctx.fill();
    ctx.strokeStyle = frame;
    ctx.stroke();
    if (!rings.length) return;
    ctx.save();
    ctx.clip();
    const countries = groundPath(rings, project);
    ctx.fillStyle = land;
    ctx.fill(countries);
    ctx.strokeStyle = coast;
    ctx.lineWidth = 0.85;
    ctx.stroke(countries);
    ctx.restore();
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

/**
 * Scale and centre that fit the box of ground plane and time axis into the figure, so the figure
 * fills its area in every view. Zoom and pan act on top of the fit.
 */
export function fitBox(ax, az, cameraState, width, height, margin) {
    const project = createProjection(cameraState);
    const xs = [];
    const ys = [];
    for (const x of [-ax, ax]) for (const z of [-az, az]) for (const h of [-HEIGHT_HALF, HEIGHT_HALF]) {
        const p = project(x, z, h);
        xs.push(p.x);
        ys.push(p.y);
    }
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const scale = Math.min((width - margin.left - margin.right) / Math.max(maxX - minX, 1e-6),
        (height - margin.top - margin.bottom) / Math.max(maxY - minY, 1e-6));
    return {
        scale,
        cx: (minX + maxX) / 2,
        cy: (minY + maxY) / 2,
        screenX: margin.left + (width - margin.left - margin.right) / 2,
        screenY: margin.top + (height - margin.top - margin.bottom) / 2
    };
}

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
    const groundLimit=camera.top?availableHeight:availableHeight*.55;
    const scale=Math.min(availableWidth/maxWidth,groundLimit/Math.max(.01,projectedDepth));
    const groundHeight=projectedDepth*scale;
    const timeScale=camera.top?0:(availableHeight-groundHeight)*.97/Math.max(.85,cosPitch);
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

export function groundProjection(config, camera, viewport) {
    const projectScene = projector(config, camera, viewport);
    const year = config.years[0];
    const project = (lon, lat) => projectScene(lon, lat, year);
    const [west, , south] = config.bounds;
    const [x0, y0] = project(west, south);
    const [eastX, eastY] = project(west + 1, south);
    const [northX, northY] = project(west, south + 1);
    const ex = eastX - x0, ey = eastY - y0;
    const nx = northX - x0, ny = northY - y0;
    const determinant = ex * ny - nx * ey;
    return {
        project,
        unproject(x, y) {
            // The ground projection is affine. An edge-on floor cannot identify a unique location.
            if (!Number.isFinite(determinant) || Math.abs(determinant) < 1e-9) return null;
            if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
            const dx = x - x0, dy = y - y0;
            return [west + (dx * ny - nx * dy) / determinant, south + (ex * dy - dx * ey) / determinant];
        }
    };
}
function markSize(count, max, top, comparison = false) {
    if (top) return areaRadius(count, max, 54);
    const width = 3.2 + areaRadius(count, 1, 1.6);
    return comparison ? width * 1.65 : width;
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

const renderedMarks = new WeakMap();

function pieWedge(x,y,r,start,end){
    const a=[x+r*Math.cos(start),y+r*Math.sin(start)];
    const b=[x+r*Math.cos(end),y+r*Math.sin(end)];
    return 'M'+x+' '+y+' L'+a.join(' ')+' A'+r+' '+r+' 0 '+(end-start>Math.PI?1:0)+' 1 '+b.join(' ')+' Z';
}
export function drawSpacetimeScene(svg, { camera, viewport, config, dataset, floorRings, knownPlaces,
    point, bySite: rowsBySite, groups, pointRows, axisLabel = "Versandjahr", countLabel = "Briefe", countLabelOne = "Brief", controlsId = "records", selectionLabel, topColor, emphasizedSites, showFocusedYear = true, reuseMarks = false }) {
    const saved = reuseMarks ? renderedMarks.get(svg) : null;
    const canReuse = saved && saved.marks.parentNode === svg && saved.groups === groups && saved.bySite === rowsBySite &&
        saved.knownPlaces === knownPlaces && saved.top === camera.top && saved.geo === point?.geo && saved.year === point?.year;
    const project=projector(config,camera,viewport);
    const corners = mapCorners(config.bounds);
    const floor=corners.map(p=>project(...p));
    const path=ps=>ps.map(([x,y],i)=>(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)).join(' ')+'Z';
    const base=makeSvg('g');
    const axis=makeSvg('g',{'pointer-events':'none'});
    const marks = canReuse ? saved.marks : makeSvg('g');
    const markOrigins = canReuse ? saved.origins : new Map();
    const counts = [];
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
    if(!camera.top){
        const min=config.years[0],max=config.years[1];
        const corner=floor.reduce((a,b,i)=>b[0]<floor[a][0]?i:a,0);
        const tick=corner%2===0?corner+1:corner-1;
        let origin = corners[corner];
        let guideEnd = corners[tick];
        if (config.comparison && emphasizedSites?.size === 2) {
            const [a, b] = Array.from(emphasizedSites, geo => knownPlaces.get(geo))
                .sort((first, second) => project(first.lon, first.lat)[0] - project(second.lon, second.lat)[0]);
            if (project(b.lon, b.lat)[0] - project(a.lon, a.lat)[0] >= 35) {
                const lon = b.lon - a.lon, lat = b.lat - a.lat;
                origin = [a.lon - lon * .24, a.lat - lat * .24];
                guideEnd = [b.lon + lon * .18, b.lat + lat * .18];
            }
        }
        line(axis, project(...origin), project(...origin, max), '#78796c');
        const top=project(...origin,max);
        if (axisLabel) axis.append(makeSvg('text',{x:top[0]-9,y:top[1]-16,class:'axis','text-anchor':viewport.width<700?'start':'end'},axisLabel));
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
    }
    const scenePoints = canReuse ? saved.points : new Map();
    const bySite=[...rowsBySite].sort((a,b)=>b[1].length-a[1].length);
    const datedSites = bySite.filter(([, rows]) => rows.some(row => Number.isFinite(row.year)));
    const drawnSites = camera.top ? bySite : datedSites;
    const drawSites = new Set(drawnSites.slice(0,dataset==='hsa'?30:20).map(([key])=>key));
    const placeLabels = [];
    const labelPositions=[];
    const narrowLabels=viewport.width<700;
    const labelSite=point&&knownPlaces.get(point.geo);
    if(labelSite)labelPositions.push(project(labelSite.lon,labelSite.lat));
    for(const [geo,rows] of drawnSites) {
        const site=knownPlaces.get(geo);
        const a=project(site.lon,site.lat);
        if(!camera.top && drawSites.has(geo))line(base,a,project(site.lon,site.lat,Math.max(...rows.map(r=>r.year ?? -Infinity))),'#92978c',.7);
        if (emphasizedSites?.has(geo)) {
            if (!camera.top) {
                placeLabels.push({ x: a[0], y: a[1] + 9, radius: 2, name: site.name, active: geo === point?.geo,
                    count: rows.length, emphasized: true });
                labelPositions.push(a);
            }
            continue;
        }
        const labelIsClear=!labelPositions.some(([x,y])=>Math.abs(a[0]-x)<(narrowLabels?70:53)&&Math.abs(a[1]-y)<(narrowLabels?24:16));
        if((!camera.top || !topColor) && (geo===point?.geo || (config.labels.includes(site.name)&&labelIsClear))){
            const nearRightEdge = a[0] > viewport.width - 110;
            const activeTopLabel = camera.top && geo === point?.geo;
            base.append(makeSvg('text', {
                x: nearRightEdge && activeTopLabel ? viewport.width - 8 : a[0] + (nearRightEdge ? -7 : 7),
                y: a[1] + (activeTopLabel ? 32 : 14),
                'text-anchor': nearRightEdge ? 'end' : 'start',
                class: 'map-label'
            }, site.name));
            labelPositions.push(a);
        }
    }
    const plotted=camera.top
        ? (point?.year ? groups.filter(group=>group.year===point.year) : bySite.map(([geo,rows])=>({geo,year:null,rows})))
        : [...groups];
    const datedAtPoint = pointRows?.filter(row => Number.isFinite(row.year));
    if (!camera.top && point?.year === null && datedAtPoint?.length) plotted.push({ geo: point.geo, year: null, rows: datedAtPoint });
    const maxCount=plotted.reduce((max,mark)=>Math.max(max,mark.rows.length),0);
    svg.dataset.maxCount=String(maxCount);
    svg.dataset.plotted=String(plotted.reduce((sum,group)=>sum+group.rows.length,0));
    // DOM order is also the Tab order of the marks: sites by letter count, then years ascending.
    // The active mark goes last so it is drawn on top.
    const siteRank=new Map(bySite.map(([geo],index)=>[geo,index]));
    const ordering=[...plotted].sort((a,b)=>Number(a.geo===point?.geo&&(camera.top||a.year===point.year))-Number(b.geo===point?.geo&&(camera.top||b.year===point.year))
        ||(siteRank.get(a.geo)??Infinity)-(siteRank.get(b.geo)??Infinity)
        ||(a.year??-Infinity)-(b.year??-Infinity));
    const showYearCounts = config.comparison && !camera.top && config.years[1] - config.years[0] <= 8;
    const singleSite = !camera.top && !config.comparison && ordering.length > 1
        && ordering.every(record => record.geo === ordering[0].geo && Number.isInteger(record.year));
    const boundaryYears = new Set();
    if (singleSite) {
        const years = ordering.map(record => record.year);
        boundaryYears.add(Math.min(...years));
        boundaryYears.add(Math.max(...years));
    }
    // The focused year's own label (drawn below) takes precedence over a boundary label next to it.
    const focusSite = point?.year && !camera.top && showFocusedYear ? knownPlaces.get(point.geo) : null;
    const focusLabelY = focusSite ? project(focusSite.lon, focusSite.lat, point.year)[1] - 12 : null;
    for(const record of ordering){
        const {geo,year,rows}=record;
        const site=knownPlaces.get(geo);
        const [x,y]=project(site.lon,site.lat,year??config.years[0]);
        const active=geo===point?.geo&&(camera.top||year===point.year);
        const key=geo+'|'+year;
        const width = markSize(rows.length, maxCount, camera.top, config.comparison);
        const height = active ? 7 : config.comparison ? 6 : 4;
        if (camera.top && width >= 26) counts.push({ x, y, count: rows.length, active });
        if (showYearCounts && year !== null) {
            const onRight = x + width / 2 + 32 < viewport.width;
            counts.push({ x: x + (onRight ? 1 : -1) * (width / 2 + 6), y,
                count: rows.length, active, anchor: onRight ? 'start' : 'end' });
        }
        const emphasized = Boolean(emphasizedSites?.has(geo));
        if (camera.top && (emphasized || (topColor && (active || config.labels.includes(site.name))))) {
            placeLabels.push({ x, y, radius: width / 2, name: site.name, active, count: rows.length, emphasized });
        }
        if (canReuse) {
            const [left, top] = markOrigins.get(key);
            scenePoints.get(key).setAttribute('transform', 'translate(' + [x - left, y - top].join(' ') + ')');
            continue;
        }
        const group=makeSvg('g',{class:'mark','data-geo':geo,'data-year':year===null?'':year,'aria-label':site.name+(year===null?'':', '+year)+', '+rows.length+' '+(rows.length===1?countLabelOne:countLabel),role:'button',tabindex:active||drawSites.has(geo)?0:-1});
        const hitHeight = camera.top ? Math.max(14, width + 4) : config.comparison ? 16 : 9;
        group.append(makeSvg('rect',{class:'target',x:x-Math.max(7,width/2+2),y:y-hitHeight/2,width:Math.max(14,width+4),height:hitHeight,rx:3,fill:'transparent'}));
        let offset=x-width/2;
        let angle=-Math.PI/2;
        const segments = camera.top && topColor ? [[topColor, 1]] : cachedSegmentsForRows(rows, config.series);
        for(const [color, fraction] of segments) {
            const w=width*fraction;
            const style={fill:color,'pointer-events':'none',opacity:point&&!active?.57:1};
            if(camera.top){
                const end=angle+fraction*Math.PI*2;
                if(fraction===1)group.append(makeSvg('circle',{cx:x,cy:y,r:width/2,...style}));
                else group.append(makeSvg('path',{d:pieWedge(x,y,width/2,angle,end),...style}));
                angle=end;
            } else group.append(makeSvg('rect', { x: offset, y: y - height / 2, width: w, height, ...style }));
            offset+=w;
        }
        if(active){
            const border=camera.top?makeSvg('circle',{cx:x,cy:y,r:width/2+4,fill:'none',stroke:'#273a3e','stroke-width':1.5,'pointer-events':'none'}):makeSvg('rect',{x:x-width/2-4,y:y-7,width:width+8,height:14,rx:4,fill:'none',stroke:'#273a3e','stroke-width':1.5,'pointer-events':'none'});
            group.append(border);
            group.setAttribute('aria-expanded','true');
            group.setAttribute('aria-controls',controlsId);
        }
        if (!camera.top && ordering.length === 1 && !active) {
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
        markOrigins.set(key, [x, y]);
    }
    if(point?.year && !camera.top && knownPlaces.has(point.geo)){
        const site=knownPlaces.get(point.geo);
        const start=project(site.lon,site.lat), end=project(site.lon,site.lat,point.year);
        line(axis,start,end,'#496263',1.25);
        const placeAndYear = selectionLabel ? selectionLabel(site, point.year) : String(point.year);
        const leftOfMark = !selectionLabel || end[0] > 165;
        if (showFocusedYear) axis.append(makeSvg('text', {
            x: end[0] + (leftOfMark ? -12 : 12), y: end[1] - 12,
            'text-anchor': leftOfMark ? 'end' : 'start', class: 'map-label active'
        }, placeAndYear));
    }
    const countsLayer = makeSvg('g', { 'pointer-events': 'none', 'aria-hidden': 'true' });
    const taken = [];
    counts.sort((a,b) => Number(b.active) - Number(a.active) || b.count - a.count);
    for (const label of counts) {
        if (taken.some(other => Math.abs(other.x - label.x) < 35 && Math.abs(other.y - label.y) < 14)) continue;
        taken.push(label);
        countsLayer.append(makeSvg('text', { x: label.x, y: label.y + 3.5,
            'text-anchor': label.anchor || 'middle', class: 'map-count' }, numbers.format(label.count)));
    }
    const placesLayer = makeSvg('g', { 'pointer-events': 'none', 'aria-hidden': 'true' });
    const boxes = [];
    placeLabels.sort((a, b) => Number(b.active) - Number(a.active) || Number(b.emphasized) - Number(a.emphasized) || b.count - a.count);
    for (const label of placeLabels) {
        const width = label.name.length * (narrowLabels ? 8.5 : 7.4);
        const offset = label.radius + (label.active ? 9 : 5);
        let placed = false;
        for (const side of [1, -1]) {
            const x = label.x + side * offset;
            const left = side === 1 ? x : x - width;
            const right = left + width;
            if (left < 4 || right > viewport.width - 4 || label.y < 14 || label.y > viewport.height - 6) continue;
            if (boxes.some(box => left < box.right + 4 && right > box.left - 4 && Math.abs(label.y - box.y) < 17)) continue;
            if (counts.some(mark => mark.x !== label.x && mark.x >= left - 12 && mark.x <= right + 12 && Math.abs(mark.y - label.y) < 15)) continue;
            placesLayer.append(makeSvg('text', {
                x, y: label.y + 5, 'text-anchor': side === 1 ? 'start' : 'end',
                class: label.active || label.emphasized ? 'map-label active' : 'map-label'
            }, label.name));
            boxes.push({ left, right, y: label.y });
            placed = true;
            break;
        }
        if (!placed && label.emphasized) {
            // Keep a requested label visible when there is no collision-free slot beside its mark.
            const side = label.x < viewport.width / 2 ? 1 : -1;
            placesLayer.append(makeSvg('text', { x: label.x + side * offset, y: label.y + 5,
                'text-anchor': side === 1 ? 'start' : 'end', class: 'map-label active' }, label.name));
        }
    }
    if (canReuse) {
        // The marks retain focus and their hit areas. The guides and labels still depend on the camera.
        saved.base.replaceWith(base);
        saved.axis.replaceWith(axis);
        saved.placesLayer.replaceWith(placesLayer);
        saved.countsLayer.replaceWith(countsLayer);
    } else {
        svg.replaceChildren(base, axis, marks, placesLayer, countsLayer);
    }
    renderedMarks.set(svg, { base, axis, marks, placesLayer, countsLayer, groups, bySite: rowsBySite,
        knownPlaces, top: camera.top, geo: point?.geo, year: point?.year, points: scenePoints, origins: markOrigins });
    return scenePoints;
}
export function prepareAtlasMotion({config,groups,knownPlaces,bySite,dataset}) {
    const band = ({geo,year,rows})=>{
        const {lon,lat,name}=knownPlaces.get(geo);
        return {lon,lat,name,year,geo,count:rows.length,segments:cachedSegmentsForRows(rows, config.series)};
    };
    const bands=groups.map(band);
    const locations=[...bySite].sort((a,b)=>b[1].length-a[1].length);
    const datedLocations = locations.filter(([, rows]) => rows.some(row => Number.isFinite(row.year)));
    const datedSites = new Set(datedLocations.map(([geo]) => geo));
    const sites = locations.map(([geo, rows]) => ({ ...band({ geo, year: null, rows }), dated: datedSites.has(geo) }));
    const stems=datedLocations
        .slice(0,dataset==='hsa'?30:20).map(([geo,rows])=>({
        ...knownPlaces.get(geo),last:Math.max(...rows.map(r=>r.year))
    }));
    return {bands,sites,stems};
}
export function drawAtlasMotion(canvas,{config,camera,viewport,floorRings,point,dataset,motion,topColor,emphasizedSites}) {
    const project=projector(config,camera,viewport);
    const ctx=canvas.getContext('2d');
    const {width,height,ratio}=viewport;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    const corners = mapCorners(config.bounds);
    const floor=corners.map(p=>project(...p));
    function line(from,to) {
        ctx.beginPath();
        ctx.moveTo(...from);
        ctx.lineTo(...to);
        ctx.stroke();
    }
    drawCanvasGround(ctx, floor, floorRings, ([lon, lat]) => project(lon, lat), GROUND_COLORS);
    ctx.lineWidth=.7;
    if(!camera.top){
        ctx.strokeStyle='#92978c';
        for(const site of motion.stems)line(project(site.lon,site.lat),project(site.lon,site.lat,site.last));
        const [min,max]=config.years;
        const first=floor.reduce((a,b,i)=>b[0]<floor[a][0]?i:a,0);
        const second=first%2===0?first+1:first-1;
        ctx.strokeStyle='#c7c3b3';
        for(let year=min;year<=max;year+=dataset==='hsa'?15:10){
            line(project(...corners[first],year),project(...corners[second],year));
        }
    }
    const bands=camera.top?(point?.year?motion.bands.filter(band=>band.year===point.year):motion.sites):motion.bands;
    const maxCount=bands.reduce((max,band)=>Math.max(max,band.count),1);
    let activeBand;
    function paint(band,active){
        const [x,y]=project(band.lon,band.lat,band.year??config.years[0]);
        const w = markSize(band.count, maxCount, camera.top, config.comparison);
        const height = active ? 7 : config.comparison ? 6 : 4;
        let left=x-w/2;
        ctx.globalAlpha=point&&!active?.57:1;
        let angle=-Math.PI/2;
        const segments = camera.top && topColor ? [[topColor, 1]] : band.segments;
        for(const [color,fraction] of segments){
            const part=w*fraction;
            ctx.fillStyle=color;
            if(camera.top){
                const end=angle+fraction*Math.PI*2;
                ctx.beginPath();
                ctx.moveTo(x,y);
                ctx.arc(x,y,w/2,angle,end);
                ctx.closePath();
                ctx.fill();
                angle=end;
            } else ctx.fillRect(left, y - height / 2, part, height);
            left+=part;
        }
        ctx.globalAlpha=1;
        if(active){
            ctx.strokeStyle='#273a3e';
            ctx.lineWidth=1.5;
            if(camera.top){ctx.beginPath();ctx.arc(x,y,w/2+4,0,Math.PI*2);ctx.stroke();}
            else ctx.strokeRect(x-w/2-4,y-7,w+8,14);
        }
    }
    for(const band of bands){
        if(band.geo===point?.geo&&band.year===point.year)activeBand=band;
        else paint(band,false);
    }
    if(activeBand)paint(activeBand,true);
    if (emphasizedSites?.size) {
        const style = getComputedStyle(canvas);
        const labelSites = camera.top ? bands : motion.sites.filter(site => site.dated);
        ctx.save();
        ctx.font = `700 ${width < 700 ? 17 : 14}px ${style.getPropertyValue('--font-base').trim()}`;
        ctx.strokeStyle = style.getPropertyValue('--color-bg').trim();
        ctx.fillStyle = style.getPropertyValue('--color-text').trim();
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        for (const site of labelSites) {
            if (!emphasizedSites.has(site.geo)) continue;
            const [x, y] = project(site.lon, site.lat);
            const offset = camera.top ? markSize(site.count, maxCount, true) / 2 + 5 : 7;
            const right = x + offset + ctx.measureText(site.name).width < width - 4;
            ctx.textAlign = right ? 'left' : 'right';
            const labelX = x + (right ? offset : -offset);
            const labelY = y + (camera.top ? 5 : 14);
            ctx.strokeText(site.name, labelX, labelY);
            ctx.fillText(site.name, labelX, labelY);
        }
        ctx.restore();
    }
}
