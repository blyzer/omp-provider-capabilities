# 2026-11-28T04:29:05Z
curl -sS -X POST -D docs/research/evidence/ai-horde-oai/30-chat-noauth-nonstream.headers -o docs/research/evidence/ai-horde-oai/30-chat-noauth-nonstream.body -m 170 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Content-Type: application/json' --data-binary '{"model": "koboldcpp/L3-8B-Stheno-v3.2", "messages": [{"role": "user", "content": "Reply with the single word: ok"}], "max_tokens": 16}' https://oai.aihorde.net/v1/chat/completions
# result: code=200 ttfb=7.198111s total=7.198525s size=623 ip=5.189.169.230 http=1.1 wall=7.25s stderr=
