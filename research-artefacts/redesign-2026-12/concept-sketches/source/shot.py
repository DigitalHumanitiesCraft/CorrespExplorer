import http.server,threading,functools,sys
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='.'));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch();
    for n in sys.argv[1:]:
        q=b.new_page(viewport=dict(width=1280,height=800),device_scale_factor=1.5);q.on('pageerror',lambda e:print(e));q.goto(f'http://127.0.0.1:{s.server_port}/s.html#{n}');q.wait_for_function("document.title=='ok'",timeout=15000);q.screenshot(path=n.split('=')[0]+('-hl' if '=' in n else '')+'.png');q.close()
    b.close()
