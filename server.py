"""
NexusAI - Local Development Web Server with Streaming Proxy Support
Pure Python 3 standard library (zero external dependencies)
"""

import http.server
import socketserver
import os
import sys
import json
import urllib.request
import urllib.error

PORT = 8000
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class AppHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.end_headers()

    def do_POST(self):
        # Streaming Proxy endpoint to bypass browser adblocker/CORS blocks
        if self.path.startswith('/api/proxy'):
            self.handle_proxy()
        else:
            self.send_error(404, "Endpoint not found")

    def handle_proxy(self):
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length) if content_length > 0 else None

        target_url = self.headers.get('X-Target-URL')
        if not target_url:
            self.send_error(400, "Missing X-Target-URL header")
            return

        headers_str = self.headers.get('X-Target-Headers', '{}')
        try:
            target_headers = json.loads(headers_str)
        except Exception:
            target_headers = {}

        # Remove problematic host/origin headers
        target_headers = {k: v for k, v in target_headers.items() if k.lower() not in ['host', 'origin', 'referer', 'content-length']}

        method = self.headers.get('X-Target-Method', 'POST')
        req = urllib.request.Request(
            target_url,
            data=body if method.upper() == 'POST' else None,
            headers=target_headers,
            method=method
        )

        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                self.send_response(resp.status)
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Content-Type', resp.headers.get('Content-Type', 'text/event-stream'))
                self.send_header('Cache-Control', 'no-cache')
                self.send_header('X-Accel-Buffering', 'no')
                self.end_headers()

                while True:
                    chunk = resp.read(1024)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    self.wfile.flush()

        except urllib.error.HTTPError as e:
            self.send_response(e.code)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            error_body = e.read()
            self.wfile.write(error_body)
            self.wfile.flush()

        except Exception as e:
            self.send_response(500)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            err_json = json.dumps({"error": {"message": f"Proxy request failed: {str(e)}"}}).encode('utf-8')
            self.wfile.write(err_json)
            self.wfile.flush()

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()

def run():
    os.chdir(DIRECTORY)
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(("", PORT), AppHandler) as httpd:
            print("=" * 60)
            print(f" NexusAI Chatbot is running at: http://localhost:{PORT}")
            print(f" Serving directory: {DIRECTORY}")
            print(" Press Ctrl+C to stop the server.")
            print("=" * 60)
            httpd.serve_forever()
    except OSError as e:
        if e.errno in (98, 10048):
            alt_port = 8080
            print(f"Port {PORT} in use, trying port {alt_port}...")
            with socketserver.TCPServer(("", alt_port), AppHandler) as httpd:
                print(f" NexusAI Chatbot is running at: http://localhost:{alt_port}")
                httpd.serve_forever()
        else:
            raise e

if __name__ == '__main__':
    run()
