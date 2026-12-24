# Serves repository docs/ and the sketch folder together and photographs the states.
import http.server,threading,sys,os
from playwright.sync_api import sync_playwright
R,S=os.path.abspath(sys.argv[1]),os.path.abspath(sys.argv[2])
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        p=p.split('?')[0]; return os.path.join(R,*p.strip('/').split('/')) if p.startswith('/docs/') else os.path.join(S,*p.strip('/').split('/'))
    def log_message(s,*a):pass
h=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=h.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1280,'height':800},device_scale_factor=2)
    g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type=='error' and print('CON',m.text))
    for s in sys.argv[3]:
        g.goto(f'http://127.0.0.1:{h.server_port}/s2.html?s={s}&m=countries-110m.geo.json');
        try:g.wait_for_function("document.title=='ok'",timeout=20000)
        except Exception as e:print(s,'timeout')
        g.screenshot(path=f'{S}/{s}.png')
    b.close()
