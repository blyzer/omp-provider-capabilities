# 2026-11-28T04:27:37Z
curl -sS -X GET -D docs/research/evidence/ai-horde-native/41-site-faq.headers -o docs/research/evidence/ai-horde-native/41-site-faq.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Client-Agent: omp-anon-research:0:research' -L https://aihorde.net/faq/
# result: code=200 ttfb=0.491996s total=0.847248s size=686366 ip=104.21.95.185 http=2 wall=0.91s stderr=
