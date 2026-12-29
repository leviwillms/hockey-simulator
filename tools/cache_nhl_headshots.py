#!/usr/bin/env python3
"""Cache public NHL roster headshots without bypassing access controls.
By default, downloads only Auston Matthews. Use --all to retrieve all official
roster-linked headshots sequentially. Existing valid files are not re-fetched.
Run node build.js afterwards to embed cached PNGs in the offline game.
"""
import argparse, json, pathlib, subprocess, time, urllib.parse, threading, concurrent.futures

ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE = ROOT / "data" / "headshots"
PNG = b"\x89PNG\r\n\x1a\n"
def valid(path):
    return path.is_file() and path.stat().st_size > 1000 and path.read_bytes()[:8] == PNG
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--player-id", type=int, default=8479318)
    ap.add_argument("--all", action="store_true", help="Download every headshot linked in the roster snapshot")
    ap.add_argument("--delay", type=float, default=1.0)
    ap.add_argument("--workers", type=int, default=1, choices=range(1,5), help="At most four concurrent downloads; stop on denial or throttling.")
    args=ap.parse_args()
    if args.delay<0.5: ap.error("Delay must be at least 0.5 seconds.")
    roster=json.loads((ROOT/"data/nhl-rosters.json").read_text(encoding="utf8"))
    CACHE.mkdir(exist_ok=True)
    selected={p["id"]:p for team in roster.values() for group in ("forwards","defensemen","goalies") for p in team[group] if args.all or p["id"]==args.player_id}
    if not selected: ap.error("No selected roster player.")
    stop=threading.Event()
    def download(item):
        pid,p=item
        if stop.is_set(): return "skipped"
        url=p.get("headshot",""); u=urllib.parse.urlparse(url)
        if u.scheme!="https" or u.netloc!="assets.nhle.com" or not u.path.startswith("/mugs/nhl/") or not u.path.endswith(f"/{pid}.png"):
            print(f"Skip {pid}: unexpected or missing official URL",flush=True);return "failed"
        target=CACHE/f"{pid}.png"
        if valid(target):return "ok"
        temp=target.with_suffix(".part")
        try:
            result=subprocess.run(["curl","--fail","--silent","--show-error","--max-time","30","--output",str(temp),url],capture_output=True)
            if result.returncode or not valid(temp):
                print(f"Unavailable {pid} (HTTP or image validation failure)",flush=True)
                if b"403" in result.stderr or b"429" in result.stderr:
                    stop.set()
                    print("Server declined further requests; stopping without bypass.",flush=True)
                return "failed"
            temp.replace(target)
            print(f"Cached {pid}: {target.stat().st_size:,} bytes",flush=True)
            return "ok"
        finally:
            temp.unlink(missing_ok=True)
            time.sleep(args.delay)
    counts={"ok":0,"failed":0,"skipped":0}
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        for result in pool.map(download,selected.items()): counts[result]+=1
    print(f"Cached/available: {counts['ok']}; unavailable: {counts['failed']}; skipped: {counts['skipped']}")
if __name__=="__main__":main()
