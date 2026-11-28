# 2026-11-28T04:25:11Z
curl -sS -X GET -D docs/research/evidence/ai-horde-oai/20-models-list.headers -o docs/research/evidence/ai-horde-oai/20-models-list.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' https://oai.aihorde.net/v1/models
# result: code=200 ttfb=1.312804s total=1.313215s size=6467 ip=5.189.169.230 http=1.1 wall=1.34s stderr=
