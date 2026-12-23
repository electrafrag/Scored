# Builds src/data/values.json (market values) from the open transfermarkt-datasets project. Run by CI.
import csv, datetime, gzip, io, json, unicodedata, urllib.request

URL = 'https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/players.csv.gz'

def norm(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return ''.join(c if c.isalnum() else ' ' for c in s).strip()

req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0 (scored-build)'})
raw = urllib.request.urlopen(req, timeout=120).read()
out = {}
for r in csv.DictReader(io.TextIOWrapper(gzip.GzipFile(fileobj=io.BytesIO(raw)), encoding='utf-8')):
    if r['market_value_in_eur'] and r['date_of_birth'] and r['last_season'] >= '2025':
        out.setdefault(r['date_of_birth'][:10], []).append([norm(r['name']), int(r['market_value_in_eur'])])
assert len(out) > 1000, 'dataset looks broken'
with open('src/data/values.json', 'w') as f:
    json.dump({'asOf': datetime.date.today().isoformat(), 'v': out}, f, separators=(',', ':'))
print('market values:', sum(map(len, out.values())))
