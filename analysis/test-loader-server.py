from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import time
class Slow(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs): super().__init__(*args,directory='release',**kwargs)
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def copyfile(self, source, outputfile):
        while data:=source.read(65536):
            outputfile.write(data)
            if self.path.endswith('.wasm'): time.sleep(.06)
ThreadingHTTPServer(('127.0.0.1',8084),Slow).serve_forever()
