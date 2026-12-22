#!/usr/bin/env bash
for u in \
 "https://a.espncdn.com/i/headshots/soccer/players/full/158626.png" \
 "https://a.espncdn.com/i/headshots/soccer/players/full/173896.png" \
 "https://a.espncdn.com/combiner/i?img=/i/headshots/soccer/players/full/173896.png&w=200&h=200" ; do
  echo "$(curl -s -o /dev/null -w '%{http_code} %{content_type}' -A 'Mozilla/5.0' "$u") $u"
done
curl -s -A 'Mozilla/5.0' "https://site.web.api.espn.com/apis/common/v3/search?query=haaland&limit=1&type=player" | python3 -c "
import json,sys; j=json.load(sys.stdin); i=j['items'][0]; print({k:(v if not isinstance(v,(list,dict)) else json.dumps(v)[:200]) for k,v in i.items()})"
curl -s -A 'Mozilla/5.0' "https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/teams/363/roster" | python3 -c "
import json,sys; j=json.load(sys.stdin); a=j['athletes'][3]; print(json.dumps(a.get('headshot')), a['id'])"
