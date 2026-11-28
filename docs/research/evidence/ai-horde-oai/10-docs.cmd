# 2026-11-28T04:24:18Z
curl -sS -X GET -D docs/research/evidence/ai-horde-oai/10-docs.headers -o docs/research/evidence/ai-horde-oai/10-docs.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' https://oai.aihorde.net/docs
# result: code=200 ttfb=0.673205s total=0.673653s size=1031 ip=5.189.169.230 http=1.1 wall=0.69s stderr=
