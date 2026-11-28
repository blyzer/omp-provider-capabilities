# 2026-11-28T04:28:59Z
curl -sS -X POST -D docs/research/evidence/ai-horde-oai/33-chat-wrongkey.headers -o docs/research/evidence/ai-horde-oai/33-chat-wrongkey.body -m 170 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Content-Type: application/json' -H 'Authorization: Bearer wrongkey123' --data-binary '{"model": "koboldcpp/Llama-3.2-3B-Instruct", "messages": [{"role": "user", "content": "Reply with the single word: ok"}], "max_tokens": 16}' https://oai.aihorde.net/v1/chat/completions
# result: code=429 ttfb=0.697532s total=0.697898s size=135 ip=5.189.169.230 http=1.1 wall=0.73s stderr=
