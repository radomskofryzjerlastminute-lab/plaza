#!/usr/bin/env python3
"""Pobiera pogodę i stan morza dla Ustki i zapisuje pogoda.json. GitHub próbuje 3 razy na godzinę.
Prognoza: MET Norway (CC BY 4.0). Pomiar i ostrzeżenia: IMGW-PIB.
Bez prognozy: błąd i zostaje poprzedni plik. Bez IMGW: null, a aplikacja mówi o tym wprost."""
import datetime as D, gzip, json, os, sys, urllib.request
UA = "plaza.naszlastminute.pl kontakt@naszlastminute.pl"   # wymagane przez MET Norway
MET = "https://api.met.no/weatherapi/"
IMGW = "https://danepubliczne.imgw.pl/api/data/"
POWIAT = "2212"      # powiat słupski (Ustka)

def pobierz(u):
    r = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA, "Accept-Encoding": "gzip"}), timeout=40)
    b = r.read()
    return json.loads(gzip.decompress(b) if r.headers.get("Content-Encoding") == "gzip" else b)

def sek(s): return int(D.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp())

def prognoza(lad, morze):
    w = {sek(x["time"]): x["data"]["instant"]["details"] for x in morze["properties"]["timeseries"]}
    out = []
    for x in lad["properties"]["timeseries"]:
        d, i, t = x["data"], x["data"]["instant"]["details"], sek(x["time"])
        n = d.get("next_1_hours") or d.get("next_6_hours")
        if not n: continue
        m = w.get(t, {})
        out.append([t, i["air_temperature"], i.get("apparent_air_temperature"), i["wind_speed"], i.get("wind_speed_of_gust"), round(i["wind_from_direction"]),
                    n["details"].get("precipitation_amount", 0), 1 if "next_1_hours" in d else 6, n["summary"]["symbol_code"], n["details"].get("probability_of_precipitation"),
                    m.get("sea_surface_wave_height"), m.get("sea_water_temperature")])
    if len(out) < 24 or sum(r[10] is not None for r in out[:24]) < 12: raise ValueError("niepełna prognoza")
    return {"akt": lad["properties"]["meta"]["updated_at"], "h": out}

def pomiar(p):
    if p.get("id_stacji") != "12115": raise ValueError("inna stacja")
    # godzina pomiaru w IMGW jest w czasie UTC
    t = int(D.datetime.fromisoformat(p["data_pomiaru"]).replace(hour=int(p["godzina_pomiaru"]), tzinfo=D.timezone.utc).timestamp())
    f = lambda k: None if p.get(k) in (None, "") else float(p[k])
    return {"t": t, "temp": f("temperatura"), "wiatr": f("predkosc_wiatru"), "kier": f("kierunek_wiatru"), "cisn": f("cisnienie")}

def ostrzezenia(l):
    if isinstance(l, dict):
        if "brak ostrze" in str(l.get("message", "")).lower(): return []
        raise ValueError("nieznana odpowiedź")
    out = []
    for o in l:
        if POWIAT not in [str(k) for k in o["teryt"]]: continue
        out.append({"n": o["nazwa_zdarzenia"], "s": int(o["stopien"]), "od": o["obowiazuje_od"], "do": o["obowiazuje_do"], "t": o.get("tresc") or ""})
    return sorted(out, key=lambda o: o["od"])

def swieze():
    """MET Norway prosi, by nie pobierać częściej niż co ok. 30 minut. Ręczne uruchomienie pobiera zawsze."""
    if os.environ.get("GITHUB_EVENT_NAME") != "schedule": return False
    try: return 0 <= D.datetime.now(D.timezone.utc).timestamp() - json.load(open("pogoda.json", encoding="utf-8"))["pobrano"] < 35 * 60
    except Exception: return False

def bezp(f, u):
    try: return f(pobierz(u))
    except Exception as e:
        print("Pominięto", u, repr(e), file=sys.stderr); return None

if __name__ == "__main__":
    if swieze(): print("Dane są świeże, pomijam."); sys.exit()
    p = prognoza(pobierz(MET + "locationforecast/2.0/complete?lat=54.588&lon=16.854&altitude=3"), pobierz(MET + "oceanforecast/2.0/complete?lat=54.60&lon=16.85"))
    d = {"pobrano": int(D.datetime.now(D.timezone.utc).timestamp()), "prog": p,
         "pomiar": bezp(pomiar, IMGW + "synop/id/12115"), "ostrz": bezp(ostrzezenia, IMGW + "warningsmeteo")}
    json.dump(d, open("pogoda.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("Godzin:", len(p["h"]), "| pomiar:", d["pomiar"], "| ostrzeżenia:", d["ostrz"])
