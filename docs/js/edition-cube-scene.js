const NS = 'http://www.w3.org/2000/svg';
const REGIONAL = { west: 8.5, east: 19.0, south: 45.7, north: 52.0 };
const COLORS = { HSA: '#2c5282', Nachlass: '#ad5135' };

function element(tag, attributes = {}, label) {
    const node = document.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
    if (label !== undefined) node.textContent = label;
    return node;
}

// Clip in geographic space so borders follow the map when the camera turns.
function clipRing(ring, box) {
    let points = ring;
    for (const [axis, edge, direction] of [
        [0, box.west, 1], [0, box.east, -1], [1, box.south, 1], [1, box.north, -1]
    ]) {
        const output = [];
        let prev = points.at(-1);
        for (const curr of points) {
            const a = (prev[axis] - edge) * direction >= 0;
            const b = (curr[axis] - edge) * direction >= 0;
            if (a !== b) {
                const t = (edge - prev[axis]) / (curr[axis] - prev[axis]);
                output.push([prev[0] + (curr[0] - prev[0]) * t, prev[1] + (curr[1] - prev[1]) * t]);
            }
            if (b) output.push(curr);
            prev = curr;
        }
        points = output;
        if (points.length < 3) return [];
    }
    return points;
}

function fullExtent(records) {
    const xs = records.map(row => row.lon);
    const ys = records.map(row => row.lat);
    const west = Math.min(REGIONAL.west, ...xs), east = Math.max(REGIONAL.east, ...xs);
    const south = Math.min(REGIONAL.south, ...ys), north = Math.max(REGIONAL.north, ...ys);
    return { west: west - .5, east: east + .5, south: south - .5, north: north + .5 };
}

export function mountScene(svg, records, land, onPick) {
    const valid = records.filter(r => Number.isFinite(r.lon) && Number.isFinite(r.lat) && Number.isFinite(r.year));
    const minYear = Math.min(...valid.map(r => r.year));
    const maxYear = Math.max(...valid.map(r => r.year));
    const yearBase = Number.isFinite(minYear) ? Math.floor(minYear / 5) * 5 : 1875;
    const yearTop = Number.isFinite(maxYear) ? Math.ceil(maxYear / 5) * 5 : 1920;
    const all = fullExtent(valid);
    let box = REGIONAL, yaw = -.25, pitch = .31, zoom = 1, selected = null, drag = null;
    const sites = new Map();
    for (const record of valid) {
        const key = record.lon + '|' + record.lat;
        if (!sites.has(key)) sites.set(key, { lon: record.lon, lat: record.lat, place: record.place, rows: [] });
        sites.get(key).rows.push(record);
    }
    const siteList = [...sites.values()];
    const cached = new Map();
    function outlines() {
        if (cached.has(box)) return cached.get(box);
        const shapes = [];
        for (const feature of land.features || []) {
            const geometry = feature.geometry;
            const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
            for (const polygon of polygons) {
                const rings = polygon.map(r => clipRing(r, box)).filter(r => r.length);
                if (rings.length) shapes.push(rings);
            }
        }
        cached.set(box, shapes);
        return shapes;
    }
    svg.setAttribute('viewBox', '0 0 1240 410');
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('aria-label', 'Space-time map. Drag or use the arrow keys to rotate. Select a point to inspect its source.');
    svg.style.touchAction = 'none';
    svg.style.userSelect = 'none';
    function draw() {
        const group = element('g', { 'font-family': 'Segoe UI, sans-serif','fill':'#273a42' });
        const add = (tag, attr, label) => { const n = element(tag, attr, label); group.append(n); return n; };
        const lat0 = (box.north + box.south) / 2, lon0 = (box.east + box.west) / 2;
        const aspect = Math.cos(lat0 * Math.PI / 180);
        const halfX = (box.east-box.west)*aspect/2, halfZ=(box.north-box.south)/2;
        const cy=Math.cos(yaw), sy=Math.sin(yaw), sp=Math.sin(pitch), cp=Math.cos(pitch);
        const depth=Math.abs(halfX*sy)+Math.abs(halfZ*cy), width=Math.abs(halfX*cy)+Math.abs(halfZ*sy);
        const groundScale=Math.min(389/width,97/Math.max(.01,depth*sp))*zoom;
        const height=189*cp*zoom;
        const centerX=506, centerY=288;
        function point(lon,lat,year=yearBase) {
            const x=(lon-lon0)*aspect, z=lat0-lat, yr=(year-yearBase)/Math.max(1,yearTop-yearBase);
            return [centerX+(x*cy-z*sy)*groundScale,centerY+(x*sy+z*cy)*sp*groundScale-yr*height];
        }
        const path = points => points.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' ')+' Z';
        const line=(p,q,ink,width=1,extra={})=>add('line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke:ink,'stroke-width':width,...extra});
        const label=(p,s,attr={})=>add('text',{x:p[0],y:p[1],'font-size':13,...attr},s);
        const corners=[[box.west,box.south],[box.east,box.south],[box.east,box.north],[box.west,box.north]];
        const floor = corners.map(c=>point(...c));
        add('path',{d:path(floor),fill:'#d8e8eb',stroke:'#9baba9','stroke-width':1});
        for(const rings of outlines()) {
            add('path',{d:rings.map(r=>path(r.map(([x,y])=>point(x,y)))).join(' '),fill:'#e9e7d9',stroke:'#acafa1','stroke-width':1.15,'fill-rule':'evenodd','stroke-linejoin':'round'});
        }
        const step = box===REGIONAL?2:5;
        for(let x=Math.ceil(box.west/step)*step;x<box.east;x+=step) line(point(x,box.south),point(x,box.north),'#95a3a0',.7,{'stroke-dasharray':'2 4'});
        for(let y=Math.ceil(box.south/step)*step;y<box.north;y+=step) line(point(box.west,y),point(box.east,y),'#95a3a0',.7,{'stroke-dasharray':'2 4'});
        const top=corners.map(c=>point(...c,yearTop));
        const back=floor.reduce((best,p,i)=>p[1]<floor[best][1]?i:best,0);
        for(const i of [(back+3)%4,back,(back+1)%4]) {
            line(floor[i],top[i],'#b9c0ba',.8,{'stroke-dasharray':'3 5'});
            if(i!==((back+1)%4)) line(top[i],top[(i+1)%4],'#b9c0ba',.8,{'stroke-dasharray':'3 5'});
        }
        // Pin the scale to the leftmost map corner as the camera turns.
        const a=floor.reduce((best,p,i)=>p[0]<floor[best][0]?i:best,0);
        line(floor[a],top[a],'#677770',1.25);
        const axisName=svg.getAttribute('lang')==='de'?'JAHR':'YEAR';
        label([top[a][0]-8,top[a][1]-15],axisName,{'text-anchor':'end','font-size':10,'font-weight':700,'letter-spacing':1.5});
        for(let y=yearBase;y<=yearTop;y++) {
            if(y!==yearBase&&y!==yearTop&&y%10!==0)continue;
            const p=point(...corners[a],y);
            line([p[0]-5,p[1]],[p[0]+2,p[1]],'#677770');
            label([p[0]-9,p[1]+4],String(y),{'text-anchor':'end','font-size':12});
        }
        const visible=siteList.filter(s=>s.lon>=box.west&&s.lon<=box.east&&s.lat>=box.south&&s.lat<=box.north)
          .sort((a,b)=>point(a.lon,a.lat)[1]-point(b.lon,b.lat)[1]);
        const marks=[],occupied=[];
        for(const s of visible) {
            const base=point(s.lon,s.lat), last=Math.max(...s.rows.map(r=>r.year)), isSelected=s.rows.some(r=>r.id===selected);
            const ink=COLORS[s.rows[0].edition]||COLORS.HSA;
            line(base,point(s.lon,s.lat,last),ink,isSelected?2:1.4);
            add('ellipse',{cx:base[0],cy:base[1],rx:4.4,ry:2.4,fill:'#f8f7f0',stroke:ink,'stroke-width':1.4});
            const groups=new Map();
            for(const r of s.rows){const key=r.year+'|'+r.edition;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}
            for(const rows of groups.values()) {
                const pos=point(s.lon,s.lat,rows[0].year);
                marks.push({pos,rows,ink:COLORS[rows[0].edition]||ink,active:rows.some(r=>r.id===selected)});
            }
            let tx=base[0]+8,ty=base[1]+16;
            while(occupied.some(p=>Math.abs(p[0]-tx)<73&&Math.abs(p[1]-ty)<16))ty+=16;
            occupied.push([tx,ty]);
            if(ty>base[1]+18)line(base,[tx-2,ty-6],'#78837e',.8);
            label([tx,ty],s.place,{'font-weight':isSelected?700:600,'font-size':14,stroke:'#f6f5eb','stroke-width':3,'paint-order':'stroke'});
        }
        marks.sort((a,b)=>Number(a.active)-Number(b.active));
        for(const {pos,rows,ink,active} of marks) {
            const circle=add('circle',{cx:pos[0],cy:pos[1],r:active?7:Math.min(6,3.6+Math.sqrt(rows.length)*.6),
                fill:ink,stroke:active?'#492e27':'#fffdf5','stroke-width':active?2:1.2,
                'data-record':rows[0].id,tabindex:0,role:'button','aria-label':rows[0].place+', '+rows[0].year+', '+rows.length+' record(s)'});
            circle.style.cursor='pointer';
            circle.append(element('title',{},rows[0].place+' / '+rows[0].year+' / '+rows.length));
            if(active){
                add('circle',{cx:pos[0],cy:pos[1],r:11,fill:'none',stroke:ink,'stroke-width':1.4,'pointer-events':'none'});
                label([pos[0]+16,pos[1]-8],rows[0].place+'  '+rows[0].year,{'font-weight':700,'font-size':16,fill:ink,stroke:'#fffdf4','stroke-width':3,'paint-order':'stroke','pointer-events':'none'});
            }
            circle._records=rows;
        }
        svg.replaceChildren(group);
    }
    svg.addEventListener('click',event=>{
        if(drag?.moved)return;
        const rows=event.target?._records;
        if(rows)onPick(rows);
    });
    const api={
        select(id){selected=id;draw()},
        rotate(delta){yaw+=delta;draw()},
        zoom(factor){zoom=Math.max(.55,Math.min(2.6,zoom*factor));draw()},
        fit(){box=all;zoom=1;draw()},
        regional(){box=REGIONAL;yaw=-.25;pitch=.31;zoom=1;draw()}
    };
    svg.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};});
    svg.addEventListener('pointermove',e=>{
        if(!drag||!(e.buttons&1))return;
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(Math.hypot(dx,dy)<3&&!drag.moved)return;
        drag.moved=true;
        if(!svg.hasPointerCapture(e.pointerId))svg.setPointerCapture(e.pointerId);
        yaw=drag.yaw+dx*.008;pitch=Math.max(.15,Math.min(1.43,drag.pitch+dy*.006));draw();
    });
    svg.addEventListener('pointerup',()=>{setTimeout(()=>{drag=null},0)});
    svg.addEventListener('pointercancel',()=>{drag=null});
    svg.addEventListener('keydown',e=>{
        if((e.key==='Enter'||e.key===' ')&&e.target?._records){e.preventDefault();onPick(e.target._records);return}
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(e.key))return;
        e.preventDefault();
        if(e.key==='ArrowLeft')api.rotate(-.12);else if(e.key==='ArrowRight')api.rotate(.12);
        else if(e.key==='ArrowUp'||e.key==='ArrowDown'){pitch=Math.max(.15,Math.min(1.43,pitch+(e.key==='ArrowUp'?.08:-.08)));draw();}
        else api.zoom(e.key==='-'?1/1.15:1.15);
    });
    draw();
    return api;
}

