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
    point, bySite: rowsBySite, groups, pointRows, axisLabel = "Versandjahr", countLabel = "Nachweise", countLabelOne = "Nachweis", controlsId = "records", selectionLabel, topColor, emphasizedSites, showFocusedYear = true, reuseMarks = false }) {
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

const LABEL_COUNT = 24;
// Only the busiest places get the faint line from the ground up to their first year; drawn for
// every place these lines turn the figure into a texture
const LEAD_COUNT = 60;
const TAU = Math.PI * 2;

// A round step for axis ticks: at most about `count` ticks over the span
function niceStep(span, count) {
    for (const step of [0.5, 1, 2, 5, 10, 15, 20, 25, 30, 50, 100]) {
        if (span / step <= count) return step;
    }
    return 100;
}

export function yearHeight({ yearMin, yearMax }, year) {
    if (yearMin === yearMax) return 0;
    return ((year - yearMin) / (yearMax - yearMin) - 0.5) * 2 * HEIGHT_HALF;
}

// Screen projection of the current camera for the current size of the figure
function profileProjection(ground, cam, width, height) {
    // The left margin carries the year labels, which the top view does not show
    const margin = { left: 16 + 36 * Math.min(1, Math.cos(cam.pitch) / 0.3), right: 16, top: 20, bottom: 24 };
    const fit = fitBox(ground.ax, ground.az, cam, width, height, margin);
    const scale = fit.scale * cam.zoom;
    const project = createProjection(cam);
    return {
        scale,
        at(x, z, h) {
            const p = project(x, z, h);
            return { X: fit.screenX + (p.x - fit.cx) * scale + cam.panX, Y: fit.screenY + (p.y - fit.cy) * scale + cam.panY, depth: p.depth };
        }
    };
}

// The Explorer paints continuous year profiles, with hit targets and labels returned together.
export function drawSpacetimeProfile(canvas, {
    width, height, model, cam, ink, pickedYear, hoverYear, hoverPlace, languageInk, rings, interactive = true
}) {
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const hitMarks = [], hitColumns = [];
    if (model.drawn === 0) return { hitMarks, hitColumns, lastScreen: null, overlay: "" };
    const yearToHeight = year => yearHeight(model, year);
    const pr = profileProjection(model.ground, cam, width, height);
    const { ax, az } = model.ground;
    const h0 = yearToHeight(model.yearMin);
    const h1 = yearToHeight(model.yearMax);
    const sinPitch = Math.sin(cam.pitch);
    const cosPitch = Math.cos(cam.pitch);
    const overlay = [];
    const segment = (a, b) => { ctx.moveTo(a.X, a.Y); ctx.lineTo(b.X, b.Y); };
    const outline = (h) => {
        ctx.beginPath();
        [[-ax, -az], [ax, -az], [ax, az], [-ax, az]].forEach(([x, z], i) => {
            const q = pr.at(x, z, h);
            if (i) ctx.lineTo(q.X, q.Y); else ctx.moveTo(q.X, q.Y);
        });
        ctx.closePath();
    };

    const projectGround = ([x, z]) => {
        const { X, Y } = pr.at(x, z, h0);
        return [X, Y];
    };
    const floor = [[-ax, -az], [ax, -az], [ax, az], [-ax, az]].map(projectGround);
    drawCanvasGround(ctx, floor, rings, projectGround, { ...ink, coast: ink.frame });

    const { latMin, latMax, lonMin, lonMax, toGround } = model.ground;
    const step = niceStep(Math.max(latMax - latMin, lonMax - lonMin), 6);
    ctx.beginPath();
    for (let lon = Math.ceil(lonMin / step) * step; lon <= lonMax; lon += step) {
        const a = toGround(latMin, lon);
        const b = toGround(latMax, lon);
        segment(pr.at(a.x, a.z, h0), pr.at(b.x, b.z, h0));
    }
    for (let lat = Math.ceil(latMin / step) * step; lat <= latMax; lat += step) {
        const a = toGround(lat, lonMin);
        const b = toGround(lat, lonMax);
        segment(pr.at(a.x, a.z, h0), pr.at(b.x, b.z, h0));
    }
    ctx.strokeStyle = ink.line;
    ctx.globalAlpha = rings.length ? 0.5 : 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
    outline(h0);
    ctx.strokeStyle = ink.frame;
    ctx.stroke();

    // Year lines along the back edge and the year axis on the front left corner; in the top view
    // time has no extent on screen, so they leave the figure
    const span = model.yearMax - model.yearMin;
    const yearStep = Math.max(1, niceStep(span, Math.max(3, Math.floor((pr.scale * 2 * HEIGHT_HALF * cosPitch) / 48))));
    const ticks = [];
    for (let y = Math.ceil(model.yearMin / yearStep) * yearStep; y <= model.yearMax; y += yearStep) ticks.push(y);
    if (!ticks.includes(model.yearMin)) ticks.unshift(model.yearMin);
    const upright = cosPitch > 0.2;
    if (upright) {
        // Year lines on the far edge of the plane, the axis on the corner furthest left on screen,
        // so its labels stand outside the columns in every rotation
        const groundCorners = [[-ax, -az], [ax, -az], [ax, az], [-ax, az]].map(([x, z]) => ({ x, z, ...pr.at(x, z, h0) }));
        const far = [...groundCorners].sort((a, b) => a.depth - b.depth).slice(0, 2);
        ctx.beginPath();
        for (const y of ticks) segment(pr.at(far[0].x, far[0].z, yearToHeight(y)), pr.at(far[1].x, far[1].z, yearToHeight(y)));
        ctx.strokeStyle = ink.line;
        ctx.stroke();
        const corner = groundCorners.reduce((best, c) => (c.X < best.X - 0.5 || (Math.abs(c.X - best.X) <= 0.5 && c.depth > best.depth) ? c : best));
        const a0 = pr.at(corner.x, corner.z, h0);
        const a1 = pr.at(corner.x, corner.z, h1);
        let axis = `<line class="st-axis" x1="${a0.X.toFixed(1)}" y1="${a0.Y.toFixed(1)}" x2="${a1.X.toFixed(1)}" y2="${a1.Y.toFixed(1)}"/>`;
        let lastY = Infinity;
        for (const y of ticks) {
            const q = pr.at(corner.x, corner.z, yearToHeight(y));
            if (Math.abs(lastY - q.Y) < 14) continue;
            lastY = q.Y;
            axis += `<line class="st-axis" x1="${(q.X - 4).toFixed(1)}" y1="${q.Y.toFixed(1)}" x2="${q.X.toFixed(1)}" y2="${q.Y.toFixed(1)}"/><text class="st-tick" x="${(q.X - 7).toFixed(1)}" y="${q.Y.toFixed(1)}" text-anchor="end" dominant-baseline="middle">${y}</text>`;
        }
        // The year under the pointer and the picked year as numbers where their level meets the
        // axis: read across the oblique figure, a mark lies years away from the tick beside it
        for (const [year, cls] of [[pickedYear, 'st-tick--picked'], [hoverYear, 'st-tick--hover']]) {
            if (year === null || year < model.yearMin || year > model.yearMax) continue;
            const q = pr.at(corner.x, corner.z, yearToHeight(year));
            axis += `<text class="st-tick ${cls}" x="${Math.max(34, q.X - 7).toFixed(1)}" y="${q.Y.toFixed(1)}" text-anchor="end" dominant-baseline="middle">${year}</text>`;
        }
        // The axis says what it measures, above its upper end
        // kept inside the figure where the axis stands at its left or upper edge
        axis += `<text class="st-axis-title" x="${Math.max(90, a1.X).toFixed(1)}" y="${Math.max(62, a1.Y - 12).toFixed(1)}" text-anchor="end">Jahr der Briefe</text>`;
        overlay.push(axis);
        // The year under the pointer as a level through the whole figure, so it reads against the axis
        if (hoverYear !== null) {
            outline(yearToHeight(hoverYear));
            ctx.strokeStyle = ink.text;
            ctx.globalAlpha = 0.35;
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
        // The picked year stays as a level in the selection colour, so it reads against the axis
        // and the other columns while the pointer is elsewhere
        if (pickedYear !== null && pickedYear >= model.yearMin && pickedYear <= model.yearMax) {
            outline(yearToHeight(pickedYear));
            ctx.strokeStyle = ink.chosen;
            ctx.globalAlpha = 0.6;
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
    }

    // Columns in painter's order, far first; the depth fade is normalised over the visible scene.
    // A column is one profile over the years whose width follows the letters of each year: single
    // discs per year overlapped into chains of beads in a busy place
    const rMax = Math.max(6, Math.min(16, pr.scale * 0.04));
    const halfWidth = count => Math.max(1.2, areaRadius(count, model.maxCount, rMax));
    const footMax = rMax * 1.9;
    const footRadius = total => Math.max(2, areaRadius(total, model.maxTotal, footMax));
    // Screen distance of one year, the cap above and below a profile
    // With an orthographic camera every year shifts by the same amount from its own foot.
    const yearStepY = span ? (pr.at(0, 0, h1).Y - pr.at(0, 0, h0).Y) / span : 0;
    const cap = Math.max(1.5, Math.abs(yearStepY) / 2);
    const columns = model.places.map((place, i) => {
        const foot = pr.at(place.x, place.z, h0);
        return { place, i, foot, depth: foot.depth };
    });
    let dMin = Infinity;
    let dMax = -Infinity;
    for (const c of columns) {
        if (c.depth < dMin) dMin = c.depth;
        if (c.depth > dMax) dMax = c.depth;
    }
    const fade = d => 0.58 + 0.42 * ((d - dMin) / (dMax - dMin || 1));
    columns.sort((a, b) => a.depth - b.depth);
    const hasSelection = Boolean(model.selected);
    const isEmphasised = place => place.id === model.selected || place.id === hoverPlace;

    const drawColumn = ({ place, i, foot, depth }) => {
        const selected = place.id === model.selected;
        const hovered = place.id === hoverPlace;
        // Rule 6: a chosen place in full colour before the others at the opacity of the pale whole
        const alpha = selected || hovered ? 1 : hasSelection ? OUTSIDE_OPACITY : fade(depth);
        const X = foot.X;
        const ring = footRadius(place.total);
        ctx.lineWidth = selected ? 2 : 1;

        // Ring on the ground for all letters of the place, in the colour of its most frequent
        // language; from above it is filled, a bubble map. The chosen place carries the ring in
        // the selection colour
        ctx.strokeStyle = selected ? ink.chosen : languageInk(place.lang);
        ctx.fillStyle = languageInk(place.lang);
        ctx.beginPath();
        ctx.ellipse(X, foot.Y, ring, Math.max(0.6, ring * sinPitch), 0, 0, TAU);
        if (!upright) {
            ctx.globalAlpha = alpha * (place.outside ? 0 : 0.5);
            ctx.fill();
        }
        ctx.globalAlpha = alpha * (selected ? 1 : 0.7);
        ctx.stroke();
        if (!upright) {
            if (interactive) hitMarks.push({ i, year: null, X, Y: foot.Y, r: Math.max(5, ring), total: place.total });
            return;
        }

        const points = place.years.map(({ year, count, lang }) => ({
            year, lang, Y: foot.Y + (year - model.yearMin) * yearStepY, w: halfWidth(count)
        }));
        const bottomY = points[0].Y;
        const topY = points[points.length - 1].Y;
        ctx.lineWidth = 1;
        ctx.strokeStyle = selected ? ink.chosen : hovered ? ink.text : ink.stem;
        if (i < LEAD_COUNT || selected || hovered) {
            ctx.globalAlpha = alpha * (selected || hovered ? 0.6 : 0.16);
            ctx.beginPath();
            ctx.moveTo(X, foot.Y);
            ctx.lineTo(X, bottomY);
            ctx.stroke();
        }
        ctx.globalAlpha = alpha * (selected || hovered ? 1 : 0.4);
        ctx.beginPath();
        ctx.moveTo(X, bottomY);
        ctx.lineTo(X, topY);
        ctx.stroke();

        // The profile in slices, one per year in the colour of that year's most frequent language.
        // A slice reaches halfway to its neighbours; a gap in the years closes the profile to a tip
        ctx.globalAlpha = alpha * (place.outside ? 1 : 0.85);
        for (let k = 0; k < points.length; k++) {
            const p = points[k];
            const before = k > 0 && points[k - 1].year === p.year - 1 ? points[k - 1] : null;
            const after = k < points.length - 1 && points[k + 1].year === p.year + 1 ? points[k + 1] : null;
            const lower = before ? { Y: (before.Y + p.Y) / 2, w: (before.w + p.w) / 2 } : { Y: p.Y + cap, w: 0 };
            const upper = after ? { Y: (after.Y + p.Y) / 2, w: (after.w + p.w) / 2 } : { Y: p.Y - cap, w: 0 };
            ctx.beginPath();
            ctx.moveTo(X - lower.w, lower.Y);
            ctx.lineTo(X + lower.w, lower.Y);
            ctx.lineTo(X + p.w, p.Y);
            ctx.lineTo(X + upper.w, upper.Y);
            ctx.lineTo(X - upper.w, upper.Y);
            ctx.lineTo(X - p.w, p.Y);
            ctx.closePath();
            const colour = languageInk(p.lang);
            if (place.outside) {
                // A place outside the frame stands at its edge, hollow, so its position is not read as true
                ctx.fillStyle = ink.sea;
                ctx.fill();
                ctx.strokeStyle = colour;
                ctx.stroke();
            } else {
                ctx.fillStyle = colour;
                ctx.fill();
            }
            if (interactive) hitMarks.push({ i, year: p.year, X, Y: p.Y, r: Math.max(5, p.w), total: place.total });
        }
        if (interactive && selected && points.length > 1 && Math.abs(bottomY - topY) > 24) {
            overlay.push(`<text class="st-tick st-tick--picked" x="${(X + 10).toFixed(1)}" y="${bottomY.toFixed(1)}" dominant-baseline="middle">${points[0].year}</text>`
                + `<text class="st-tick st-tick--picked" x="${(X + 10).toFixed(1)}" y="${topY.toFixed(1)}" dominant-baseline="middle">${points[points.length - 1].year}</text>`);
        }
        if (selected && pickedYear !== null) {
            const picked = points.find(p => p.year === pickedYear);
            if (picked) {
                ctx.globalAlpha = 1;
                ctx.strokeStyle = ink.text;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(X - picked.w - 4, picked.Y);
                ctx.lineTo(X + picked.w + 4, picked.Y);
                ctx.stroke();
            }
        }
        if (interactive) hitColumns.push({ i, X, y0: Math.min(foot.Y, topY), y1: Math.max(foot.Y, topY), total: place.total });
    };
    for (const column of columns) if (!isEmphasised(column.place)) drawColumn(column);
    for (const column of columns) if (isEmphasised(column.place)) drawColumn(column);
    ctx.globalAlpha = 1;

    if (!interactive) return { hitMarks, hitColumns, lastScreen: pr, overlay: '' };

    // Labels of the busiest places and the chosen one at the foot of their column, the first
    // label that would overlap an earlier one is left out
    const taken = [];
    const chosen = model.places.find(p => p.id === model.selected) || model.places.find(p => p.id === hoverPlace);
    // a place pinned to the edge carries no name there, which would read as its position
    const labelled = model.places.filter(p => !p.outside && p !== chosen).slice(0, LABEL_COUNT);
    if (chosen) labelled.unshift(chosen);
    let labels = '';
    for (const place of labelled) {
        const foot = pr.at(place.x, place.z, h0);
        const w = place.name.length * 7 + 6;
        const box = { x: foot.X + 5, y: foot.Y + 2, w, h: 15 };
        if (box.x + w > width) box.x = foot.X - 5 - w;
        const overlaps = taken.some(t => box.x < t.x + t.w && t.x < box.x + box.w && box.y < t.y + t.h && t.y < box.y + box.h);
        if (overlaps && place !== chosen) continue;
        taken.push(box);
        const cls = place.id === model.selected ? ' st-label--sel' : '';
        labels += `<text class="st-label${cls}" x="${(box.x + 2).toFixed(1)}" y="${(box.y + 11).toFixed(1)}">${escapeHtml(place.name)}</text>`;
    }
    overlay.push(labels);
    return { hitMarks, hitColumns, lastScreen: pr, overlay: overlay.join("") };
}
