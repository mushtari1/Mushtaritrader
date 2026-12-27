#!/usr/bin/env python3
"""Latest released US data from FRED (public CSV, no key) -> calendar/usd-last.json.
CPI m/m + y/y (CPIAUCSL), Core CPI m/m (CPILFESL), PPI final demand m/m (PPIFID),
NFP change in thousands (PAYEMS), Core PCE m/m + y/y (PCEPILFE)."""
import csv, io, json, datetime, subprocess, time
def series(sid):
    u = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}&cosd=2024-06-01"
    for n in range(4):
        try:
            raw = subprocess.run(["curl", "-sfL", "--max-time", "60", u], capture_output=True, text=True, check=True).stdout
            if raw.strip(): break
        except subprocess.CalledProcessError:
            if n == 3: raise
            time.sleep(5)
    rows = [(r[0], float(r[1])) for r in csv.reader(io.StringIO(raw)) if r and r[0][:2] == "20" and r[1] not in (".", "")]
    return rows
def per(d): return datetime.date.fromisoformat(d).strftime("%b %Y")
def mm(rows, i=-1): return (rows[i][1] / rows[i - 1][1] - 1) * 100
def yy(rows, i=-1): return (rows[i][1] / rows[i - 12][1] - 1) * 100
f = lambda x: f"{x:+.1f}%".replace("+0.0", "0.0").replace("-0.0", "0.0")
out = {"updated": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "source": "FRED (BLS, BEA)"}
cpi = series("CPIAUCSL"); core = series("CPILFESL"); ppi = series("PPIFID"); nfp = series("PAYEMS"); pce = series("PCEPILFE")
out["CPI"] = {"period": per(cpi[-1][0]), "value": f(mm(cpi)), "yoy": f(yy(cpi)), "core": f(mm(core)), "prev": f(mm(cpi, -2))}
out["PPI"] = {"period": per(ppi[-1][0]), "value": f(mm(ppi)), "yoy": f(yy(ppi)), "prev": f(mm(ppi, -2))}
ch = lambda i: round(nfp[i][1] - nfp[i - 1][1])
out["NFP"] = {"period": per(nfp[-1][0]), "value": f"{ch(-1):+,}K".replace("+", "+"), "prev": f"{ch(-2):+,}K"}
out["PCE"] = {"period": per(pce[-1][0]), "value": f(mm(pce)), "yoy": f(yy(pce)), "prev": f(mm(pce, -2)), "note": "Core PCE"}
json.dump(out, open("calendar/usd-last.json", "w"), indent=1)
print(json.dumps(out))
