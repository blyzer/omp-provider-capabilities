# 2026-11-28T04:26:02Z
curl -sS -X GET -D docs/research/evidence/ai-horde-native/30-swagger.headers -o docs/research/evidence/ai-horde-native/30-swagger.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Client-Agent: omp-anon-research:0:research' https://aihorde.net/api/swagger.json
# result: code=200 ttfb=0.370630s total=0.855541s size=283251 ip=172.67.146.248 http=2 wall=0.88s stderr=
