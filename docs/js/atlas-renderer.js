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
    const c=Math.cos(camera.yaw), s=Math.sin(camera.yaw), p=Math.sin(camera.pitch);
    const breadth=(east-west)*xScale, depth=north-south;
    const maxWidth=Math.abs(c)*breadth+Math.abs(s)*depth;
    const projectedDepth=(Math.abs(s)*breadth+Math.abs(c)*depth)*p;
    const {width,height}=viewport;
    const left=width<700?46:69, right=width<700?15:29, top=66, bottom=31;
    const availableWidth=width-left-right, availableHeight=height-top-bottom;
    const groundLimit=camera.top?availableHeight:availableHeight*.55;
    const scale=Math.min(availableWidth/maxWidth,groundLimit/Math.max(.01,projectedDepth));
    const groundHeight=projectedDepth*scale;
    const timeHeight=camera.top?0:(availableHeight-groundHeight)*.97*Math.min(1,Math.cos(camera.pitch)/.85);
    const yearRange=Math.max(1,config.years[1]-config.years[0]);
    const centerX=left+availableWidth/2+camera.dx;
    const centerY=top+availableHeight/2+camera.dy;
    const zoom=camera.zoom;
    return (lon,lat,year=config.years[0])=>{
        const x=(lon-centerLon)*xScale,z=centerLat-lat;
        const heightAboveBase=timeHeight*(year-config.years[0])/yearRange;
        return [centerX+(x*c-z*s)*scale*zoom,centerY+((x*s+z*c)*p*scale+timeHeight/2-heightAboveBase)*zoom];
    };
}
function markSize(count,max,top){
    return top?42*Math.sqrt(count/Math.max(max,1)):3.2+Math.sqrt(count)*1.6;
}
function pieWedge(x,y,r,start,end){
    const a=[x+r*Math.cos(start),y+r*Math.sin(start)];
    const b=[x+r*Math.cos(end),y+r*Math.sin(end)];
    return 'M'+x+' '+y+' L'+a.join(' ')+' A'+r+' '+r+' 0 '+(end-start>Math.PI?1:0)+' 1 '+b.join(' ')+' Z';
}
export function drawAtlas(svg,{camera,viewport,config,dataset,floorRings,knownPlaces,point,bySite:rowsBySite,groups,pointRows}) {
    const project=projector(config,camera,viewport);
    const [west,east,south,north]=config.bounds;
    const corners=[[west,south],[east,south],[east,north],[west,north]];
    const floor=corners.map(p=>project(...p));
    const path=ps=>ps.map(([x,y],i)=>(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)).join(' ')+'Z';
    const base=makeSvg('g');
    const axis=makeSvg('g',{'pointer-events':'none'});
    const marks=makeSvg('g');
    function line(on,a,b,stroke,width=1) {
        on.append(makeSvg('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke,'stroke-width':width}));
    }
    const clip=makeSvg('clipPath',{id:'floor'});
    clip.append(makeSvg('path',{d:path(floor)}));
    base.append(clip,makeSvg('path',{d:path(floor),fill:'#e1ebec',stroke:'#aaa898'}));
    const countries=makeSvg('g',{'clip-path':'url(#floor)'});
    for(const ring of floorRings) countries.append(makeSvg('path',{d:path(ring.map(p=>project(...p))),fill:'#e9e5d6',stroke:'#a5a495','stroke-width':.85}));
    base.append(countries);
    if(!camera.top){
        const min=config.years[0],max=config.years[1];
        const corner=floor.reduce((a,b,i)=>b[0]<floor[a][0]?i:a,0);
        const tick=corner%2===0?corner+1:corner-1;
        const origin=corners[corner];
        line(axis,project(...origin),project(...origin,max),'#78796c');
        const top=project(...origin,max);
        axis.append(makeSvg('text',{x:top[0]-9,y:top[1]-16,class:'axis','text-anchor':viewport.width<700?'start':'end'},'Versandjahr'));
        const step=dataset==='hsa'?15:10;
        const years=new Set([min,max]);
        for(let y=Math.ceil(min/step)*step;y<max;y+=step) if(y-min>step*.45 && max-y>step*.45)years.add(y);
        for(const y of years){
            const a=project(...origin,y);
            line(axis,a,project(...corners[tick],y),'#c7c3b3',.65);
            axis.append(makeSvg('text',{x:a[0]-8,y:a[1]+4,class:'axis','text-anchor':'end'},y));
        }
    }
    const scenePoints=new Map();
    const colors=new Map(config.series.map(([k,,c])=>[k,c]));
    const bySite=[...rowsBySite].sort((a,b)=>b[1].length-a[1].length);
    const drawSites=new Set(bySite.slice(0,dataset==='hsa'?30:20).map(([k])=>k));
    const labelPositions=[];
    const labelSite=point&&knownPlaces.get(point.geo);
    if(labelSite)labelPositions.push(project(labelSite.lon,labelSite.lat));
    for(const [geo,rows] of bySite) {
        const site=knownPlaces.get(geo);
        const a=project(site.lon,site.lat);
        if(!camera.top && drawSites.has(geo))line(base,a,project(site.lon,site.lat,Math.max(...rows.map(r=>r.year))),'#92978c',.7);
        const labelIsClear=!labelPositions.some(([x,y])=>Math.abs(a[0]-x)<53&&Math.abs(a[1]-y)<16);
        if(geo===point?.geo || (config.labels.includes(site.name)&&labelIsClear)){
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
    if(!camera.top && point?.year===null) plotted.push({geo:point.geo,year:null,rows:pointRows});
    const maxCount=plotted.reduce((max,mark)=>Math.max(max,mark.rows.length),0);
    svg.dataset.maxCount=String(maxCount);
    svg.dataset.plotted=String(plotted.reduce((sum,group)=>sum+group.rows.length,0));
    const ordering=[...plotted].sort((a,b)=>Number(a.geo===point?.geo&&(camera.top||a.year===point.year))-Number(b.geo===point?.geo&&(camera.top||b.year===point.year)));
    for(const record of ordering){
        const {geo,year,rows}=record;
        const site=knownPlaces.get(geo);
        const [x,y]=project(site.lon,site.lat,year??config.years[0]);
        const active=geo===point?.geo&&(camera.top||year===point.year);
        const key=geo+'|'+year;
        const width=markSize(rows.length,maxCount,camera.top);
        const group=makeSvg('g',{class:'mark','data-geo':geo,'data-year':year===null?'':year,'aria-label':site.name+(year===null?'':', '+year)+', '+rows.length+' Nachweise',role:'button',tabindex:active||drawSites.has(geo)?0:-1});
        const hitHeight=camera.top?Math.max(14,width+4):9;
        group.append(makeSvg('rect',{class:'target',x:x-Math.max(7,width/2+2),y:y-hitHeight/2,width:Math.max(14,width+4),height:hitHeight,rx:3,fill:'transparent'}));
        const counts=new Map();
        for(const r of rows)counts.set(r.series,(counts.get(r.series)||0)+1);
        let offset=x-width/2;
        let angle=-Math.PI/2;
        for(const [pair] of config.series) {
            if(!counts.has(pair))continue;
            const fraction=counts.get(pair)/rows.length, w=width*fraction;
            const style={fill:colors.get(pair),'pointer-events':'none',opacity:point&&!active?.57:1};
            if(camera.top){
                const end=angle+fraction*Math.PI*2;
                if(fraction===1)group.append(makeSvg('circle',{cx:x,cy:y,r:width/2,...style}));
                else group.append(makeSvg('path',{d:pieWedge(x,y,width/2,angle,end),...style}));
                angle=end;
            }else group.append(makeSvg('rect',{x:offset,y:y-(active?3.5:2),width:w,height:active?7:4,...style}));
            offset+=w;
        }
        if(active){
            const border=camera.top?makeSvg('circle',{cx:x,cy:y,r:width/2+4,fill:'none',stroke:'#273a3e','stroke-width':1.5,'pointer-events':'none'}):makeSvg('rect',{x:x-width/2-4,y:y-7,width:width+8,height:14,rx:4,fill:'none',stroke:'#273a3e','stroke-width':1.5,'pointer-events':'none'});
            group.append(border);
            group.setAttribute('aria-expanded','true');
            group.setAttribute('aria-controls','records');
        }
        marks.append(group);
        scenePoints.set(key,group);
    }
    if(point?.year && !camera.top && knownPlaces.has(point.geo)){
        const site=knownPlaces.get(point.geo);
        const start=project(site.lon,site.lat), end=project(site.lon,site.lat,point.year);
        line(axis,start,end,'#496263',1.25);
        axis.append(makeSvg('text',{x:end[0]-12,y:end[1]-12,'text-anchor':'end',class:'map-label active'},String(point.year)));
    }
    svg.replaceChildren(base,axis,marks);
    return scenePoints;
}
export function prepareAtlasMotion({config,groups,knownPlaces,bySite,dataset}) {
    const colors=Object.fromEntries(config.series.map(([id,,color])=>[id,color]));
    const band = ({geo,year,rows})=>{
        const {lon,lat}=knownPlaces.get(geo);
        const counts={};
        for(const r of rows)counts[r.series]=(counts[r.series]||0)+1;
        return {lon,lat,year,geo,count:rows.length,segments:Object.entries(counts).map(([id,n])=>[colors[id],n/rows.length])};
    };
    const bands=groups.map(band);
    const locations=[...bySite].sort((a,b)=>b[1].length-a[1].length);
    const sites=locations.map(([geo,rows])=>band({geo,year:null,rows}));
    const stems=locations.slice(0,dataset==='hsa'?30:20).map(([geo,rows])=>({
        ...knownPlaces.get(geo),last:Math.max(...rows.map(r=>r.year))
    }));
    return {bands,sites,stems};
}
export function drawAtlasMotion(canvas,{config,camera,viewport,floorRings,point,dataset,motion}) {
    const project=projector(config,camera,viewport);
    const ctx=canvas.getContext('2d');
    const {width,height,ratio}=viewport;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    const [west,east,south,north]=config.bounds;
    const corners=[[west,south],[east,south],[east,north],[west,north]];
    const floor=corners.map(p=>project(...p));
    function outline(points) {
        ctx.beginPath();
        ctx.moveTo(...points[0]);
        for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
        ctx.closePath();
    }
    function line(from,to) {
        ctx.beginPath();
        ctx.moveTo(...from);
        ctx.lineTo(...to);
        ctx.stroke();
    }
    outline(floor);
    ctx.fillStyle='#e1ebec';
    ctx.fill();
    ctx.strokeStyle='#aaa898';
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.fillStyle='#e9e5d6';
    ctx.strokeStyle='#a5a495';
    ctx.lineWidth=.85;
    for(const ring of floorRings){
        outline(ring.map(p=>project(...p)));
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();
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
        const w=markSize(band.count,maxCount,camera.top);
        let left=x-w/2;
        ctx.globalAlpha=point&&!active?.57:1;
        let angle=-Math.PI/2;
        for(const [color,fraction] of band.segments){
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
            }else ctx.fillRect(left,y-(active?3.5:2),part,active?7:4);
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
}
