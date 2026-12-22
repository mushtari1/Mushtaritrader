#!/usr/bin/env python3
"""Mushtari TV catalog refresh.
For every item in tv/catalog.json:
  - live channels: find the channel's current live video (channel /live page canonical link) and store it as "v";
    if the channel is not live now, the app plays its latest uploads instead.
  - videos and playlists: check that the owner allows playback inside other apps ("playableInEmbed").
    If not, set "yt": true so the app opens it in the YouTube app instead of the inside player.
Only public page metadata is read, a few requests a run, with a pause between them.
"""
import json, re, sys, time, pathlib, requests
H={"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36","Accept-Language":"en-US,en;q=0.9"}
CK={"CONSENT":"YES+1","SOCS":"CAI"}
P=pathlib.Path(__file__).resolve().parent.parent/"catalog.json"
def page(u):
    try:
        r=requests.get(u,headers=H,cookies=CK,timeout=30); return r.text if r.status_code==200 else ""
    except Exception: return ""
def embed_ok(vid):
    """True/False from YouTube's public oEmbed endpoint (401/403 = owner does not allow other apps); None = no answer."""
    try:
        r=requests.get("https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v="+vid,headers=H,timeout=20,allow_redirects=False)
    except Exception: return None
    return True if r.status_code==200 else False if r.status_code in (401,403) else None
def first_in_playlist(pl):
    t=page("https://www.youtube.com/playlist?list="+pl)
    m=re.search(r'"videoId":"([\w-]{11})"',t); return m.group(1) if m else None
def live_id(cid):
    """(page_read, video_id). page_read is False when YouTube did not answer: then nothing is changed."""
    t=page(f"https://www.youtube.com/channel/{cid}/live")
    m=re.search(r'<link rel="canonical" href="https://www.youtube.com/watch\?v=([\w-]{11})"',t)
    if m: return True, m.group(1)
    # clearly not live only when YouTube sends the channel page back; any other answer = unknown, change nothing
    if re.search(r'<link rel="canonical" href="https://www.youtube.com/(channel/UC|@)',t): return True, None
    return False, None
def main(live_only=False):
    d=json.loads(P.read_text(encoding="utf-8")); changed=0
    for c in d["cats"]:
        for it in c["items"]:
            old=json.dumps(it,sort_keys=True)
            if it["type"]=="live" or it.get("livech"):
                it["livech"]=True; read,v=live_id(it["c"])
                if not read: continue
                ok=embed_ok(v) if v else False
                if ok is None: continue
                if ok:
                    it["type"]="live"; it["v"]=v; it["sub"]=it.get("lsub") or "LIVE"
                else:
                    it["type"]="uploads"; it.pop("v",None); it["sub"]="Taaza videos"
            elif not live_only and it["type"] in ("v","pl"):
                m=re.search(r"/vi/([\w-]{11})/",it.get("img",""))
                vid=it["v"] if it["type"]=="v" else (m.group(1) if m else first_in_playlist(it["pl"]))
                ok=embed_ok(vid) if vid else None
                if ok is False: it["yt"]=True
                elif ok is True: it.pop("yt",None)
            changed+=old!=json.dumps(it,sort_keys=True); time.sleep(0.4)
    if not changed: print("no change"); return
    d["updated"]=time.strftime("%Y-%m-%d",time.gmtime())
    P.write_text(json.dumps(d,ensure_ascii=False,indent=1)+"\n",encoding="utf-8")
    print("items changed:",changed)
if __name__=="__main__": main("--live-only" in sys.argv)
