const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

async function verify() {
  const base = new URL(process.argv[2]);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(base.hostname)) throw Error("A running local cube is required");
  const entry = base.pathname.endsWith(".html") ? base.pathname : base.pathname.replace(/\/$/, "") + "/edition-cube.html";
  const script = "(" + runInPage.toString() + ")()";
  const server = http.createServer(async (request, response) => {
    if (request.url === "/__check") {
      response.setHeader("Content-Type", "text/html;charset=UTF-8");
      response.end('<!doctype html><meta charset=utf-8><pre id="result">Pending</pre><iframe style="width:1280px;height:800px" src="'+entry+'?record=schoenbach003"></iframe><script>'+script+'</script>');
      return;
    }
    try {
      const resource = new URL(request.url, base.origin);
      if (resource.origin !== base.origin) { response.writeHead(400).end(); return; }
      const upstream = await fetch(resource, {redirect:"error"});
      response.writeHead(upstream.status, { "Content-Type": upstream.headers.get("Content-Type") || "application/octet-stream", "Cache-Control":"no-store" });
      response.end(Buffer.from(await upstream.arrayBuffer()));
    } catch(e){response.writeHead(502).end(String(e))}
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "ce-cube-browser-"));
  const chrome = process.env.CHROME_BINARY || "C:/Program Files/Google/Chrome/Application/chrome.exe";
  const args = ["--headless","--disable-gpu","--no-first-run","--disable-extensions","--dump-dom","--virtual-time-budget=15000","--window-size=1360,900","--user-data-dir="+scratch,"http://127.0.0.1:"+server.address().port+"/__check"];
  const proc = spawn(chrome, args, {windowsHide:true});
  let output = "";
  proc.stdout.on("data", chunk => output += chunk.toString());
  let log=""; proc.stderr.on("data", chunk => log+=chunk.toString());
  const code=await new Promise((resolve,reject) => {proc.on("error", reject);proc.on("close",resolve);});
  server.close();
  assert.equal(code,0,log);
  const match=output.match(/<pre id="result">([^<]*)<\/pre>/);
  assert.ok(match, output.slice(-800));
  console.log(match[1]);
  assert.ok(match[1].startsWith("PASS"),"Browser checks failed");
}

async function runInPage(){
  const out=document.querySelector("#result");const ok=[];
  const check=(cond,msg)=>{if(!cond)throw new Error(msg);ok.push(msg);};
  const frame=document.querySelector("iframe");
  await new Promise(r=>frame.addEventListener("load",r,{once:true}));
  const doc=frame.contentDocument, win=frame.contentWindow;
  const wait=async test=>{for(let i=0;i<120;i++){if(test())return;await new Promise(r=>setTimeout(r,25));}throw Error("timeout: "+test)};
  try {
    const pointKey='[data-record="schoenbach001"]';
    await wait(()=>doc.querySelector('#map '+pointKey));
    const panel=doc.querySelector('#record-panel'), selection=doc.querySelector('#records');
    check(!!panel&&!!selection,"source panel and keyboard record selector exist");
    check(doc.querySelector('#edition-link').href.includes('schoenbach003.html'),"initial URL opens another edition record");
    doc.querySelector('#map '+pointKey).dispatchEvent(new win.MouseEvent('click',{bubbles:true,cancelable:true}));
    await wait(()=>doc.querySelector('#edition-link')?.href.includes('schoenbach001.html'));
    check(doc.querySelector('#edition-link').href==='https://schoenbach.acdh.oeaw.ac.at/schoenbach001.html',"click on map mark opens exact edition record");
    const t=panel.textContent;
    check(/Habrovany/.test(t)&&/Saar/.test(t)&&/Schönbach/.test(t)&&/1898/.test(t),"source panel identifies the edition's letter, parties, date and place");
    check(doc.querySelector('#place-link').href.includes('3076059'),"place ID refers to Habrovany in the edition");
    const source=doc.querySelector('#coord-source');
    check(!!source&&/wikidata/i.test(source.textContent+' '+source.getAttribute('href')),"coordinate enrichment is explicitly distinguished");
    check(!doc.querySelector("#warning").hidden && /Moravia|Mähren/.test(doc.querySelector("#warning").textContent), "source and coordinates disagree and the visible record flags this");
    check(selection.value==='schoenbach001',"accessible selector agrees with clicked map point");
    check(/35/.test(doc.querySelector('#count').textContent)&&/36/.test(doc.querySelector('#count').textContent),"35 of 36 records placed");
    const values=[...selection.options].map(o=>o.value);
    const missing=values.find(v=>v.includes("8296"));
    check(!!missing,"letter without sending place accessible in record selector");
    selection.value=missing;selection.dispatchEvent(new win.Event('change',{bubbles:true}));
    await wait(()=>doc.querySelector('#edition-link')?.href.includes("8296"));
    check(/unknown|unbekannt|missing|unrecorded|no sending place|no coordinates/i.test(panel.textContent),"unplaced record gives reason");
    check(values.some(v=>v.includes("8292"))&&values.some(v=>v.includes("8293")),"both same-day Graz records independently available");
    for(const suffix of ['8292','8293']){
      selection.value=values.find(v=>v.includes(suffix));selection.dispatchEvent(new win.Event("change",{bubbles:true}));
      await wait(()=>doc.querySelector("#edition-link").href.endsWith(suffix));
    }
    const snap=()=>doc.querySelector('#map').innerHTML;
    const controls=[...doc.querySelectorAll('button')];
    const info=b=>[b.id,b.className,b.textContent,b.getAttribute('aria-label'),b.title].join(" ");
    const rotate=controls.find(b=>/rotate|drehen|turn|azimuth/.test(info(b).toLowerCase()));
    const fit=controls.find(b=>/reset|fit|zurücksetzen|einpassen|home view|startansicht/i.test(info(b)));
    check(!!rotate&&!!fit,"keyboard rotation and reset controls present");
    const first=snap();rotate.click();await wait(()=>snap()!==first);
    check(snap()!==first,"rotation changes the actual SVG geometry");
    doc.querySelector("#region").click();await wait(()=>snap()===first);
    check(snap()===first,"reset restores the original SVG");
        const point1886=[...doc.querySelectorAll("#map [data-record]")].find(p=>/Graz, 1886/.test(p.getAttribute("aria-label")));
    check(!!point1886,"Graz 1886 map mark exists");
    point1886.dispatchEvent(new win.KeyboardEvent("keydown",{key:"Enter",bubbles:true}));
    const groupSelect=doc.querySelector("#siblings select");
    check(!!groupSelect&&groupSelect.options.length===3,"Enter on 1886 Graz mark exposes all three source records");
    groupSelect.value=Array.from(groupSelect.options).find(o=>o.value.includes("8293")).value;
    groupSelect.dispatchEvent(new win.Event("change",{bubbles:true}));
    check(doc.querySelector("#edition-link").href.endsWith("8293"),"second same-day Graz letter available directly at its mark");
    doc.querySelector("#fit").click();
    check(!!doc.querySelector('#map [data-record$="8314"]'),"fit all exposes Cairo on the chart");
    out.textContent="PASS "+ok.join(" | ");
  }catch(e){out.textContent="FAIL after "+ok.join(" | ")+" => "+e.message+"; state: "+JSON.stringify({buttons:[...doc.querySelectorAll("button")].map(x=>[x.id,x.title,x.getAttribute("aria-label"),x.textContent]),count:doc.querySelector('#count')?.textContent,detail:doc.querySelector("#record-panel")?.textContent?.slice(0,800)});}
}
verify().catch(e=>{console.error(e.message);process.exitCode=1;});


