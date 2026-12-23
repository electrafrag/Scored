#!/usr/bin/env bash
# One-off: is the open market-value dataset current, and what are its columns?
curl -sfL -o /tmp/p.csv.gz https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/players.csv.gz || echo "V download failed"
ls -l /tmp/p.csv.gz | awk '{print "V bytes",$5}'
python3 - <<'PY'
import csv,gzip,collections
rows=list(csv.DictReader(gzip.open('/tmp/p.csv.gz','rt',encoding='utf-8')))
print('V columns',','.join(rows[0].keys()))
print('V rows',len(rows),'seasons',sorted(collections.Counter(r['last_season'] for r in rows).items())[-4:])
for n in ('Pavlidis','Trubin','Liavas','Ndoj','Mancha'):
    for r in rows:
        if n in r['name'] and r['market_value_in_eur']: print('V',r['name'],r['date_of_birth'],r['market_value_in_eur'],r['last_season'],r.get('current_club_name'))
PY
