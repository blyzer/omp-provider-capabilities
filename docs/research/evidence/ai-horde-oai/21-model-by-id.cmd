# 2026-11-28T04:25:19Z
curl -sS -X GET -D docs/research/evidence/ai-horde-oai/21-model-by-id.headers -o docs/research/evidence/ai-horde-oai/21-model-by-id.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' https://oai.aihorde.net/v1/models/koboldcpp/L3-8B-Stheno-v3.2
# result: code=200 ttfb=0.612430s total=0.612955s size=485 ip=5.189.169.230 http=1.1 wall=0.64s stderr=
