# 2026-11-28T04:25:24Z
curl -sS -X GET -D docs/research/evidence/ai-horde-native/20-heartbeat.headers -o docs/research/evidence/ai-horde-native/20-heartbeat.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Client-Agent: omp-anon-research:0:research' https://aihorde.net/api/v2/status/heartbeat
# result: code=200 ttfb=0.292669s total=0.293179s size=135 ip=172.67.146.248 http=2 wall=0.34s stderr=
