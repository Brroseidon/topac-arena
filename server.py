#!/usr/bin/env python3
"""
TOPAÇ — Kutsal Ruhlar Arenası
Pure Python 3.12 stdlib HTTP + RFC 6455 WebSocket multiplayer server.
No external packages required.
"""

import asyncio
import base64
import hashlib
import http.server
import json
import mimetypes
import os
import random
import string
import struct
import threading
import time
import uuid
from functools import partial
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
HTTP_HOST = "127.0.0.1"
HTTP_PORT = int(os.environ.get("TOPAC_HTTP_PORT", "8080"))
WS_HOST = "0.0.0.0"
WS_PORT = int(os.environ.get("TOPAC_WS_PORT", "8081"))
LEADERBOARD_FILE = ROOT_DIR / "data_leaderboard.json"
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("image/png", ".png")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("image/jpeg", ".jpg")
mimetypes.add_type("image/jpeg", ".jpeg")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("model/gltf-binary", ".glb")
mimetypes.add_type("model/gltf+json", ".gltf")
mimetypes.add_type("application/wasm", ".wasm")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("audio/wav", ".wav")
mimetypes.add_type("audio/mpeg", ".mp3")
mimetypes.add_type("audio/ogg", ".ogg")
mimetypes.add_type("application/manifest+json", ".webmanifest")

DATA_TRANSACTIONS_FILE = ROOT_DIR / "data_transactions.json"
VALID_SKUS = {
    "topac_jeton_100",
    "topac_jeton_350",
    "topac_jeton_900",
    "topac_jeton_2500",
    "topac_starter_bundle",
    "topac_no_ads_vip",
}
TX_LOCK = threading.Lock()

WORLD_BOUNDS = {"minX": -132.0, "maxX": 132.0, "minZ": -108.0, "maxZ": 126.0}
STATIC_CACHE_EXTS = (".png", ".webp", ".jpg", ".jpeg", ".glb", ".gltf", ".wasm", ".woff2", ".svg", ".wav", ".mp3", ".ogg")


def append_transaction(record: dict):
    with TX_LOCK:
        entries = []
        if DATA_TRANSACTIONS_FILE.exists():
            try:
                with open(DATA_TRANSACTIONS_FILE, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if isinstance(data, list):
                        entries = data
            except Exception:
                entries = []
        entries.append(record)
        with open(DATA_TRANSACTIONS_FILE, "w", encoding="utf-8") as f:
            json.dump(entries[-500:], f, ensure_ascii=False, indent=2)


class TopacHTTPHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        p = str(getattr(self, "path", "")).split("?", 1)[0].lower()
        if p == "/sw.js":
            self.send_header("Service-Worker-Allowed", "/")
        if p.endswith(STATIC_CACHE_EXTS):
            self.send_header("Cache-Control", "public, max-age=3600")
        elif not p.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache, must-revalidate")
        super().end_headers()

    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = str(getattr(self, "path", "")).split("?", 1)[0]
        if path == "/api/config":
            self._send_json(200, {
                "ok": True,
                "packageName": os.environ.get("GOOGLE_PLAY_PACKAGE_NAME", "com.topac.arena"),
                "billingMode": os.environ.get("TOPAC_BILLING_MODE", "web_sandbox"),
                "admobRewardedUnitId": os.environ.get(
                    "ADMOB_REWARDED_UNIT_ID",
                    "ca-app-pub-3215123292101296/4705391402",
                ),
                "privacyUrl": "/privacy.html",
            })
            return
        super().do_GET()

    def do_POST(self):
        path = str(getattr(self, "path", "")).split("?", 1)[0]
        if path not in ("/api/verify-purchase", "/api/reward-ad"):
            self._send_json(404, {"ok": False, "error": "Not found"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > 65536:
            self._send_json(400, {"ok": False, "error": "Invalid request body"})
            return

        try:
            raw = self.rfile.read(length)
            body = json.loads(raw.decode("utf-8"))
            if not isinstance(body, dict):
                raise ValueError("JSON object required")
        except Exception:
            self._send_json(400, {"ok": False, "error": "Invalid JSON"})
            return

        now_ms = int(time.time() * 1000)
        if path == "/api/verify-purchase":
            sku = str(body.get("sku", "")).strip()
            if sku not in VALID_SKUS:
                self._send_json(400, {"ok": False, "error": "Unknown SKU"})
                return
            platform = str(body.get("platform", "web_sandbox"))[:32]
            receipt_id = f"rcpt_{now_ms}_{uuid.uuid4().hex[:8]}"
            record = {
                "type": "purchase",
                "receiptId": receipt_id,
                "sku": sku,
                "platform": platform,
                "ts": int(body.get("ts") or now_ms),
                "serverTs": now_ms,
                "verified": True,
            }
            try:
                append_transaction(record)
            except Exception as exc:
                self._send_json(500, {"ok": False, "error": f"Persist error: {exc}"})
                return
            self._send_json(200, {
                "ok": True,
                "sku": sku,
                "receiptId": receipt_id,
                "verified": True,
            })
            return

        # /api/reward-ad
        placement = str(body.get("placement", "")).strip()[:40]
        if not placement:
            self._send_json(400, {"ok": False, "error": "Missing placement"})
            return
        platform = str(body.get("platform", "web_sim"))[:32]
        receipt_id = f"ad_{now_ms}_{uuid.uuid4().hex[:8]}"
        record = {
            "type": "reward_ad",
            "receiptId": receipt_id,
            "placement": placement,
            "platform": platform,
            "ts": int(body.get("ts") or now_ms),
            "serverTs": now_ms,
        }
        try:
            append_transaction(record)
        except Exception as exc:
            self._send_json(500, {"ok": False, "error": f"Persist error: {exc}"})
            return
        self._send_json(200, {
            "ok": True,
            "placement": placement,
            "receiptId": receipt_id,
        })

    def guess_type(self, path):
        p = str(path).split("?", 1)[0].lower()
        name = os.path.basename(p)
        if name == "manifest.json" or p.endswith(".webmanifest"):
            return "application/manifest+json; charset=utf-8"
        ext_map = {
            ".js": "application/javascript; charset=utf-8",
            ".mjs": "application/javascript; charset=utf-8",
            ".css": "text/css; charset=utf-8",
            ".html": "text/html; charset=utf-8",
            ".htm": "text/html; charset=utf-8",
            ".json": "application/json; charset=utf-8",
            ".webmanifest": "application/manifest+json; charset=utf-8",
            ".png": "image/png",
            ".webp": "image/webp",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".svg": "image/svg+xml",
            ".glb": "model/gltf-binary",
            ".gltf": "model/gltf+json",
            ".wasm": "application/wasm",
            ".woff2": "font/woff2",
            ".wav": "audio/wav",
            ".mp3": "audio/mpeg",
            ".ogg": "audio/ogg",
        }
        for ext, mime in ext_map.items():
            if p.endswith(ext):
                return mime
        return super().guess_type(path)

    def log_message(self, format, *args):
        # Keep console clean while still showing errors
        if args and str(args[1]).startswith(("4", "5")):
            super().log_message(format, *args)


def start_http_server():
    handler = partial(TopacHTTPHandler, directory=str(ROOT_DIR))
    httpd = http.server.ThreadingHTTPServer((HTTP_HOST, HTTP_PORT), handler)
    print(f"[HTTP] TOPAÇ sunucusu çalışıyor: http://{HTTP_HOST}:{HTTP_PORT}")
    httpd.serve_forever()


# --- Leaderboard Persistence ---
def load_leaderboard():
    if LEADERBOARD_FILE.exists():
        try:
            with open(LEADERBOARD_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, list):
                    return data
        except Exception:
            pass
    return [
        {"name": "GökBörü", "elo": 1420, "wins": 18, "losses": 4, "spirit": "kayra"},
        {"name": "DemirKurt", "elo": 1365, "wins": 15, "losses": 6, "spirit": "erlik"},
        {"name": "Almila", "elo": 1310, "wins": 12, "losses": 5, "spirit": "bozkurt"},
        {"name": "Aydoğan", "elo": 1255, "wins": 9, "losses": 6, "spirit": "tulpar"},
        {"name": "UmayIşığı", "elo": 1210, "wins": 8, "losses": 5, "spirit": "umay"},
    ]


def save_leaderboard(entries):
    try:
        entries.sort(key=lambda e: (-e.get("elo", 1000), -e.get("wins", 0)))
        with open(LEADERBOARD_FILE, "w", encoding="utf-8") as f:
            json.dump(entries[:50], f, ensure_ascii=False, indent=2)
    except Exception as exc:
        print(f"[LB] Kayıt hatası: {exc}")


# --- Minimal RFC 6455 WebSocket Implementation ---
def build_ws_frame(payload: bytes, opcode: int = 0x1) -> bytes:
    header = bytearray([0x80 | opcode])
    length = len(payload)
    if length < 126:
        header.append(length)
    elif length < 65536:
        header.append(126)
        header.extend(struct.pack("!H", length))
    else:
        header.append(127)
        header.extend(struct.pack("!Q", length))
    return bytes(header) + payload


async def read_ws_frame(reader: asyncio.StreamReader):
    first_two = await reader.readexactly(2)
    b1, b2 = first_two[0], first_two[1]
    opcode = b1 & 0x0F
    masked = (b2 & 0x80) != 0
    payload_len = b2 & 0x7F

    if payload_len == 126:
        ext = await reader.readexactly(2)
        payload_len = struct.unpack("!H", ext)[0]
    elif payload_len == 127:
        ext = await reader.readexactly(8)
        payload_len = struct.unpack("!Q", ext)[0]

    if payload_len > 2 * 1024 * 1024:
        raise ValueError("WebSocket frame too large")

    mask_key = await reader.readexactly(4) if masked else None
    data = await reader.readexactly(payload_len)
    if masked and mask_key:
        data = bytes(b ^ mask_key[i % 4] for i, b in enumerate(data))
    return opcode, data


class MultiplayerServer:
    def __init__(self):
        self.clients = {}  # client_id -> dict(writer, player, room_id)
        self.rooms = {}    # room_id -> dict(code, arena, host_id, guest_id, state)
        self.quick_queue = []  # list of (client_id, arena)
        self.invites = {}  # invite_id -> dict(from_id, to_id, arena, ts)
        self.leaderboard = load_leaderboard()

    def gen_room_code(self):
        for _ in range(50):
            code = "".join(random.choices(string.ascii_uppercase + string.digits, k=4))
            if code not in self.rooms:
                return code
        return str(uuid.uuid4())[:4].upper()

    async def send(self, client_id: str, obj: dict):
        entry = self.clients.get(client_id)
        if not entry:
            return
        writer = entry["writer"]
        try:
            payload = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            writer.write(build_ws_frame(payload, 0x1))
            await writer.drain()
        except Exception:
            pass

    async def broadcast_lobby(self, obj: dict, exclude: str = None):
        for cid in list(self.clients.keys()):
            if cid != exclude and self.clients[cid].get("in_lobby"):
                await self.send(cid, obj)

    def get_lobby_players(self):
        out = []
        for cid, entry in self.clients.items():
            if entry.get("player"):
                p = dict(entry["player"])
                p["id"] = cid
                out.append(p)
        return out

    async def handle_client(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
        client_id = str(uuid.uuid4())[:8]
        try:
            # HTTP Upgrade Handshake
            req = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=10.0)
            headers = {}
            lines = req.decode("utf-8", errors="ignore").split("\r\n")
            for line in lines[1:]:
                if ":" in line:
                    k, v = line.split(":", 1)
                    headers[k.strip().lower()] = v.strip()

            ws_key = headers.get("sec-websocket-key")
            if not ws_key:
                writer.close()
                return

            accept = base64.b64encode(
                hashlib.sha1((ws_key + WS_GUID).encode("ascii")).digest()
            ).decode("ascii")

            response = (
                "HTTP/1.1 101 Switching Protocols\r\n"
                "Upgrade: websocket\r\n"
                "Connection: Upgrade\r\n"
                f"Sec-WebSocket-Accept: {accept}\r\n\r\n"
            )
            writer.write(response.encode("ascii"))
            await writer.drain()

            self.clients[client_id] = {
                "writer": writer,
                "player": None,
                "in_lobby": False,
                "room_id": None,
            }

            await self.send(client_id, {
                "type": "welcome",
                "id": client_id,
                "onlineCount": len(self.clients),
                "leaderboard": self.leaderboard[:20],
            })

            while True:
                opcode, data = await read_ws_frame(reader)
                if opcode == 0x8:  # Close
                    break
                if opcode == 0x9:  # Ping
                    writer.write(build_ws_frame(data, 0xA))
                    await writer.drain()
                    continue
                if opcode == 0x1:  # Text
                    try:
                        msg = json.loads(data.decode("utf-8"))
                    except Exception:
                        continue
                    await self.handle_message(client_id, msg)
        except (asyncio.IncompleteReadError, ConnectionResetError, asyncio.TimeoutError, OSError):
            pass
        except Exception as exc:
            print(f"[WS] İstemci hatası ({client_id}): {exc}")
        finally:
            await self.disconnect_client(client_id)
            try:
                writer.close()
                await writer.wait_closed()
            except Exception:
                pass

    async def disconnect_client(self, client_id: str):
        entry = self.clients.pop(client_id, None)
        if not entry:
            return

        self.quick_queue = [q for q in self.quick_queue if q[0] != client_id]

        room_id = entry.get("room_id")
        if room_id and room_id in self.rooms:
            room = self.rooms.pop(room_id)
            peer = room["guest_id"] if room["host_id"] == client_id else room["host_id"]
            if peer and peer in self.clients:
                self.clients[peer]["room_id"] = None
                await self.send(peer, {"type": "opponent_left", "roomCode": room_id})

        if entry.get("in_lobby"):
            await self.broadcast_lobby({
                "type": "player_left",
                "id": client_id,
                "onlineCount": len(self.clients),
            })

    async def handle_message(self, client_id: str, msg: dict):
        mtype = msg.get("t") or msg.get("type")
        entry = self.clients.get(client_id)
        if not entry:
            return

        if mtype == "join_lobby":
            raw_pos = msg.get("pos", {"x": 0, "y": 0, "z": 14, "rotY": 3.14, "anim": "idle"})
            player = {
                "name": str(msg.get("name", "Usta"))[:18],
                "avatar": msg.get("avatar", {}),
                "topac": msg.get("topac", {}),
                "rank": int(msg.get("rank", 1000)),
                "pos": {
                    "x": max(WORLD_BOUNDS["minX"], min(WORLD_BOUNDS["maxX"], float(raw_pos.get("x", 0)))),
                    "y": float(raw_pos.get("y", 0)),
                    "z": max(WORLD_BOUNDS["minZ"], min(WORLD_BOUNDS["maxZ"], float(raw_pos.get("z", 14)))),
                    "rotY": float(raw_pos.get("rotY", 3.14)),
                    "anim": str(raw_pos.get("anim", "idle"))[:16],
                },
            }
            entry["player"] = player
            entry["in_lobby"] = True
            await self.send(client_id, {
                "type": "lobby_state",
                "selfId": client_id,
                "players": self.get_lobby_players(),
                "leaderboard": self.leaderboard[:20],
            })
            await self.broadcast_lobby({
                "type": "player_joined",
                "player": dict(player, id=client_id),
                "onlineCount": len(self.clients),
            }, exclude=client_id)

        elif mtype in ("wp", "world_pos"):
            if entry["player"]:
                prev = entry["player"]["pos"]
                delta = {"t": "wp", "id": client_id}
                changed = False

                if "x" in msg:
                    nx = round(max(WORLD_BOUNDS["minX"], min(WORLD_BOUNDS["maxX"], float(msg["x"]))), 2)
                    if abs(nx - prev.get("x", 0.0)) >= 0.02:
                        prev["x"] = nx
                        delta["x"] = nx
                        changed = True
                if "y" in msg:
                    ny = round(max(-5.0, min(40.0, float(msg["y"]))), 2)
                    if abs(ny - prev.get("y", 0.0)) >= 0.02:
                        prev["y"] = ny
                        delta["y"] = ny
                        changed = True
                if "z" in msg:
                    nz = round(max(WORLD_BOUNDS["minZ"], min(WORLD_BOUNDS["maxZ"], float(msg["z"]))), 2)
                    if abs(nz - prev.get("z", 0.0)) >= 0.02:
                        prev["z"] = nz
                        delta["z"] = nz
                        changed = True
                raw_r = msg.get("r") if "r" in msg else msg.get("rotY")
                if raw_r is not None:
                    nr = round(float(raw_r), 2)
                    if abs(nr - prev.get("rotY", 0.0)) >= 0.03:
                        prev["rotY"] = nr
                        delta["r"] = nr
                        changed = True
                raw_a = msg.get("a") if "a" in msg else msg.get("anim")
                if raw_a is not None:
                    na = str(raw_a)[:16]
                    if na != prev.get("anim", "idle"):
                        prev["anim"] = na
                        delta["a"] = na
                        changed = True

                if changed:
                    await self.broadcast_lobby(delta, exclude=client_id)

        elif mtype == "chat":
            text = str(msg.get("text", "")).strip()[:200]
            if text and entry["player"]:
                await self.broadcast_lobby({
                    "type": "chat",
                    "fromId": client_id,
                    "name": entry["player"]["name"],
                    "text": text,
                    "ts": int(time.time() * 1000),
                })

        elif mtype == "duel_invite":
            target_id = msg.get("toId")
            arena = str(msg.get("arena", "forest"))
            if target_id in self.clients and entry["player"]:
                inv_id = str(uuid.uuid4())[:6]
                self.invites[inv_id] = {
                    "from_id": client_id,
                    "to_id": target_id,
                    "arena": arena,
                    "ts": time.time(),
                }
                await self.send(target_id, {
                    "type": "duel_invite",
                    "inviteId": inv_id,
                    "fromId": client_id,
                    "fromName": entry["player"]["name"],
                    "arena": arena,
                })

        elif mtype == "duel_accept":
            inv_id = msg.get("inviteId")
            inv = self.invites.pop(inv_id, None)
            if inv and inv["to_id"] == client_id and inv["from_id"] in self.clients:
                await self.start_room_match(inv["from_id"], client_id, inv["arena"])

        elif mtype == "room_create":
            arena = str(msg.get("arena", "ruins"))
            code = self.gen_room_code()
            self.rooms[code] = {
                "code": code,
                "arena": arena,
                "host_id": client_id,
                "guest_id": None,
                "state": "waiting",
            }
            entry["room_id"] = code
            await self.send(client_id, {
                "type": "room_created",
                "code": code,
                "arena": arena,
            })

        elif mtype == "room_join":
            code = str(msg.get("code", "")).strip().upper()
            room = self.rooms.get(code)
            if not room or room["state"] != "waiting" or room["host_id"] == client_id:
                await self.send(client_id, {
                    "type": "room_error",
                    "message": "Oda bulunamadı veya dolu.",
                })
                return
            await self.start_room_match(room["host_id"], client_id, room["arena"], code=code)

        elif mtype == "quick_match":
            arena = str(msg.get("arena", "random"))
            self.quick_queue = [q for q in self.quick_queue if q[0] != client_id]
            if self.quick_queue:
                peer_id, peer_arena = self.quick_queue.pop(0)
                if peer_id in self.clients and peer_id != client_id:
                    chosen_arena = arena if arena != "random" else (
                        peer_arena if peer_arena != "random" else random.choice([
                            "desert", "swamp", "ruins", "city", "sewer",
                            "glacier", "volcano", "harbor", "forest", "celestial"
                        ])
                    )
                    await self.start_room_match(peer_id, client_id, chosen_arena)
                    return
            self.quick_queue.append((client_id, arena))
            await self.send(client_id, {"type": "queue_waiting"})

        elif mtype == "cancel_queue":
            self.quick_queue = [q for q in self.quick_queue if q[0] != client_id]
            room_id = entry.get("room_id")
            if room_id and room_id in self.rooms and self.rooms[room_id]["state"] == "waiting":
                self.rooms.pop(room_id, None)
                entry["room_id"] = None

        elif mtype in ("battle_sync", "battle_skill", "battle_hit", "battle_round"):
            room_id = entry.get("room_id")
            if room_id and room_id in self.rooms:
                room = self.rooms[room_id]
                peer = room["guest_id"] if room["host_id"] == client_id else room["host_id"]
                if peer:
                    await self.send(peer, msg)

        elif mtype == "report_result":
            name = str(msg.get("name", "Usta"))[:18]
            won = bool(msg.get("won", False))
            spirit = str(msg.get("spirit", "bozkurt"))
            found = next((e for e in self.leaderboard if e["name"] == name), None)
            if not found:
                found = {"name": name, "elo": 1000, "wins": 0, "losses": 0, "spirit": spirit}
                self.leaderboard.append(found)
            found["elo"] = max(500, found["elo"] + (24 if won else -14))
            found["wins" if won else "losses"] += 1
            found["spirit"] = spirit
            save_leaderboard(self.leaderboard)
            await self.send(client_id, {
                "type": "leaderboard_data",
                "leaderboard": self.leaderboard[:20],
            })

        elif mtype == "get_leaderboard":
            await self.send(client_id, {
                "type": "leaderboard_data",
                "leaderboard": self.leaderboard[:20],
            })

    async def start_room_match(self, host_id: str, guest_id: str, arena: str, code: str = None):
        if not code:
            code = self.gen_room_code()
        self.rooms[code] = {
            "code": code,
            "arena": arena,
            "host_id": host_id,
            "guest_id": guest_id,
            "state": "playing",
        }
        if host_id not in self.clients or guest_id not in self.clients:
            return
        self.clients[host_id]["room_id"] = code
        self.clients[guest_id]["room_id"] = code
        host_p = self.clients[host_id].get("player") or {"name": "Oyuncu 1", "topac": {}, "avatar": {}}
        guest_p = self.clients[guest_id].get("player") or {"name": "Oyuncu 2", "topac": {}, "avatar": {}}
        await self.send(host_id, {
            "type": "match_start",
            "roomCode": code,
            "arena": arena,
            "role": "host",
            "opponent": guest_p,
        })
        await self.send(guest_id, {
            "type": "match_start",
            "roomCode": code,
            "arena": arena,
            "role": "guest",
            "opponent": host_p,
        })


async def main():
    http_thread = threading.Thread(target=start_http_server, daemon=True)
    http_thread.start()

    mp = MultiplayerServer()
    server = await asyncio.start_server(mp.handle_client, WS_HOST, WS_PORT)
    print(f"[WS]   Çok oyunculu sunucu çalışıyor: ws://localhost:{WS_PORT}")
    print("[OYUN] Tarayıcıda http://localhost:8080 adresini açın.")
    async with server:
        await server.serve_forever()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[TOPAÇ] Sunucu kapatıldı.")
