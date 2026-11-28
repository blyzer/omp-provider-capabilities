# 2026-11-28T04:28:59Z
curl -sS -X POST -D docs/research/evidence/ai-horde-oai/34-chat-malformed-auth-header.headers -o docs/research/evidence/ai-horde-oai/34-chat-malformed-auth-header.body -m 170 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Content-Type: application/json' -H 'Authorization: Basic abc' --data-binary '{"model": "koboldcpp/Llama-3.2-3B-Instruct", "messages": [{"role": "user", "content": "Reply with the single word: ok"}], "max_tokens": 16}' https://oai.aihorde.net/v1/chat/completions
# result: code=401 ttfb=0.681918s total=0.682219s size=212 ip=5.189.169.230 http=1.1 wall=0.72s stderr=
