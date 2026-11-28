# 2026-11-28T04:24:23Z
curl -sS -X GET -D docs/research/evidence/ai-horde-oai/11-openapi.headers -o docs/research/evidence/ai-horde-oai/11-openapi.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' https://oai.aihorde.net/openapi.json
# result: code=200 ttfb=1.466279s total=2.044390s size=56327 ip=5.189.169.230 http=1.1 wall=2.07s stderr=
