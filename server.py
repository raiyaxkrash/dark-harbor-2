"""Optional, dependency-free shared case journal for up to six players."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
import re
import secrets
import socket
import threading
import time
from urllib.parse import urlsplit
import webbrowser

ROOT = Path(__file__).resolve().parent
PAGES = {"/" + name: ROOT / name for name in ("index.html", "open.css", "open.js", "guide.js", "episodes.js", "quick.js", "quick.css", "investigation.js", "routes.js", "files.js", "findings.js", "season.js", "bureau.js", "messages.js", "bureau.css", "cases.js", "stories.js", "city.js", "details.js", "secrets.js", "town3d.js", "survey.js", "land.js", "architecture.js", "mesh.js", "closeup.js", "noir.css", "game.js", "style.css")}
PAGES["/"] = ROOT / "index.html"
for asset in (ROOT / "assets").iterdir():
    if asset.suffix in {".mp3", ".svg", ".webp", ".woff2", ".js"}:
        PAGES["/assets/" + asset.name] = asset
EDITION_ONE = 'data-edition="1"' in (ROOT / 'index.html').read_text(encoding="utf-8-sig")
GRADES = {int(row.split('|')[0][1:])-1: int(row.split('|')[1]) for row in (ROOT/'files.js').read_text(encoding="utf-8-sig").splitlines() if row.startswith('#')}
rooms = {}
mutex = threading.Lock()


def local_ip():
    try:
        # Ask the OS which local interface it uses, without sending a packet.
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("192.0.2.1", 9))
            return sock.getsockname()[0]
    except OSError:
        return socket.gethostbyname(socket.gethostname())


def merge(state, changes):
    if type(changes.get("trail")) is int:
        state["trail"] = max(state["trail"], min(3, changes["trail"]))
    if changes.get("extra") is True:
        state["extra"] = True
    if type(changes.get("side")) is int:
        state["side"] = max(state["side"], min(4, changes["side"]))
    for field in ("logs", "city", "seen", "read", "asked", "links", "shown", "finds", "calls", "lab"):
        values = changes.get(field, [])
        if not isinstance(values, list):
            continue
        for item in values[:1024]:
            if field == "logs":
                valid = isinstance(item,str) and re.fullmatch(r"(p\d{1,2}|t\d{1,2}(?:[abcrh]|o[012])|u\d{1,2}_(?:c|o2))",item)
            elif field == "city":
                valid = type(item) is int and 0 <= item < 1024
            elif field in ("seen", "calls"):
                valid = type(item) is int and 0 <= item < 64
            elif field in ("links","lab","finds","shown"):
                valid = type(item) is int and 0 <= item < 48
            elif field == "asked":
                valid = isinstance(item, str) and re.fullmatch(r"[0-9]{1,3}-[0-2]", item)
            else:
                valid = isinstance(item, str) and re.fullmatch("[a-z][a-z0-9]{0,23}", item)
            if valid and item not in state[field] and len(state[field]) < 1024:
                state[field].append(item)
    notes = changes.get("notes", [])
    if isinstance(notes, list):
        existing = {n["id"] for n in state["notes"]}
        for note in reversed(notes[:100]):
            if not isinstance(note, dict) or not all(isinstance(note.get(k), str) for k in ("id", "date", "text")):
                continue
            if note["id"] not in existing and len(state["notes"]) < 100:
                state["notes"].insert(0, {k: note[k][:limit] for k, limit in (("id", 64), ("date", 30), ("text", 3000))})
                if isinstance(note.get("pack"),list):
                    state["notes"][0].update(pack=[x for x in note["pack"][:180] if isinstance(x,str) and re.fullmatch('[a-zA-Z0-9_-]{1,72}',x)],kind=note.get("kind") if type(note.get("kind")) is int and 0<=note["kind"]<5 else 0)
                existing.add(note["id"])
    if state["timed"] and type(changes.get("deadline")) is int and changes["deadline"]>0:
        state["deadline"] = min(state["deadline"], changes["deadline"])
    if changes.get("chron") is True:
        state["chron"] = True
    wire = changes.get("wire")
    if isinstance(wire, dict):
        for k, row in list(wire.items())[:600]:
            if not re.fullmatch(r"(?:at|sus)[a-zA-Z0-9_-]{1,72}|line:[a-zA-Z0-9_-]{1,72}:[a-zA-Z0-9_-]{1,72}", k) or not isinstance(row, dict):
                continue
            t, val = row.get("t"), row.get("v")
            if type(t) is not int or t <= state["wire"].get(k, {}).get("t", 0):
                continue
            if k.startswith("at"):
                if not isinstance(val, list) or len(val)!=2 or not all(type(x) is int and 0 <= x < 20000 for x in val):
                    continue
            elif type(val) is not bool:
                continue
            if len(state["wire"]) < 600 or k in state["wire"]:
                state["wire"][k] = {"t": t, "v": val}
    if not state["solved"] and not state["failed"]:
        if changes.get("failed") in ("Время истекло", "Отчёт отвергнут"):
            state["failed"] = changes["failed"]
        elif changes.get("solved") is True and type(changes.get("ending")) is int and type(changes.get("points")) is int:
            state.update(solved=True, ending=max(0,min(4, changes["ending"])), points=max(0,min(100, changes["points"])))


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def send_data(self, body, mime="application/json", status=200):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store" if mime == "application/json" else "no-cache")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path in PAGES:
            file = PAGES[path]
            mime = {".mp3": "audio/mpeg", ".js": "text/javascript", ".webp": "image/webp", ".woff2": "font/woff2"}.get(file.suffix, mimetypes.guess_type(file.name)[0])
            return self.send_data(file.read_bytes(), mime or "application/octet-stream")
        self.room_request(path)

    def do_POST(self):
        path = urlsplit(self.path).path
        match = re.fullmatch(r"/api/new/([0-9]|1[0-9]|2[0-6])(?:/([0-3])/([01]))?", path)
        if match and (not EDITION_ONE or int(match[1])<9):
            rank = int(match[2] or 1)
            timed = match[3] == '1'
            deadline = int(time.time()*1000)+[45,90,150,240][GRADES[int(match[1])]]*60000 if timed else 0
            token = secrets.token_urlsafe(15)
            with mutex:
                rooms[token] = {"case": int(match[1]), "players": {}, "data": dict(logs=[], rank=rank, timed=timed, deadline=deadline, failed="", wire={}, points=0, ending=-1, chron=False, shown=[], finds=[], lab=[], calls=[], city=[], side=0, trail=0, extra=False, seen=[], read=[], asked=[], links=[], notes=[], solved=False)}
            return self.send_data({"id": token})
        self.room_request(path)

    def room_request(self, path):
        token = path.rsplit("/", 1)[-1]
        if path != "/api/room/" + token or token not in rooms:
            return self.send_data({}, status=404)
        body = None
        if self.command == "POST":
            try:
                size = int(self.headers.get("Content-Length", 0))
                if not 0 < size <= 1500000:
                    raise ValueError()
                body = json.loads(self.rfile.read(size))
                if not isinstance(body, dict) or not isinstance(body.get("data"), dict):
                    raise ValueError()
            except (ValueError, UnicodeError):
                return self.send_data({}, status=400)
        with mutex:
            room = rooms[token]
            now = time.monotonic()
            room["players"] = {p: ts for p, ts in room["players"].items() if now - ts < 15}
            if body is not None:
                identity = str(body.get("player", ""))[:50]
                if identity not in room["players"] and len(room["players"]) >= 6:
                    return self.send_data({}, status=409)
                room["players"][identity] = now
                merge(room["data"], body["data"])
            room["players"] = {p: ts for p, ts in room["players"].items() if now - ts < 15}
            payload = json.dumps({"case": room["case"], "online": len(room["players"]),
                                  "invite": self.server.base + "/#room=" + token,
                                  "data": room["data"]}, ensure_ascii=False).encode()
        self.send_data(payload)


if __name__ == "__main__":
    test = os.environ.get("HARBOR_TEST") == "1"
    host = "127.0.0.1" if test else "0.0.0.0"
    with ThreadingHTTPServer((host, int(os.environ.get("PORT", "0"))), Handler) as server:
        server.base = "http://%s:%s" % (host if test else local_ip(), server.server_port)
        server.base = os.environ.get("HARBOR_ORIGIN",server.base).rstrip("/")
        print(server.base, flush=True)
        if not test and not os.environ.get("HARBOR_HEADLESS"):
            print("Keep this window open while playing. Press Ctrl+C to stop.")
            webbrowser.open("http://127.0.0.1:%s/" % server.server_port)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass








