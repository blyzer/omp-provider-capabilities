# 2026-11-28T04:25:53Z
curl -sS -X GET -D docs/research/evidence/ai-horde-native/23-find-user-anon.headers -o docs/research/evidence/ai-horde-native/23-find-user-anon.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'apikey: 0000000000' -H 'Client-Agent: omp-anon-research:0:research' https://aihorde.net/api/v2/find_user
# result: code=200 ttfb=0.298856s total=0.299369s size=941 ip=172.67.146.248 http=2 wall=0.32s stderr=
