# 2026-11-28T04:25:39Z
curl -sS -X GET -D docs/research/evidence/ai-horde-native/22-workers-text.headers -o docs/research/evidence/ai-horde-native/22-workers-text.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Client-Agent: omp-anon-research:0:research' 'https://aihorde.net/api/v2/workers?type=text'
# result: code=200 ttfb=0.435037s total=0.445817s size=31814 ip=172.67.146.248 http=2 wall=0.48s stderr=
