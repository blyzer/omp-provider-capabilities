# 2026-11-28T04:27:08Z
curl -sS -X GET -D docs/research/evidence/ai-horde-native/40-documents-sponsors.headers -o docs/research/evidence/ai-horde-native/40-documents-sponsors.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Client-Agent: omp-anon-research:0:research' https://aihorde.net/api/v2/documents/sponsors
# result: code=200 ttfb=0.352672s total=0.353552s size=784 ip=104.21.95.185 http=2 wall=0.38s stderr=
