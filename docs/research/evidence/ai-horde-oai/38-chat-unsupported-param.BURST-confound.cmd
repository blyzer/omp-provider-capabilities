# 2026-11-28T04:28:59Z
curl -sS -X POST -D docs/research/evidence/ai-horde-oai/38-chat-unsupported-param.headers -o docs/research/evidence/ai-horde-oai/38-chat-unsupported-param.body -m 170 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Content-Type: application/json' -H 'Authorization: Bearer 0000000000' --data-binary '{"model": "koboldcpp/L3-8B-Stheno-v3.2", "messages": [{"role": "user", "content": "Reply with the single word: ok"}], "max_tokens": 16, "logit_bias": {"1": 1}}' https://oai.aihorde.net/v1/chat/completions
# result: code=503 ttfb=0.666266s total=0.667111s size=199 ip=5.189.169.230 http=1.1 wall=0.70s stderr=
