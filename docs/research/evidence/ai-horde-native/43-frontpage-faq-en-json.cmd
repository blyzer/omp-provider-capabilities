# 2026-11-28T04:27:58Z
curl -sS -X GET -D docs/research/evidence/ai-horde-native/43-frontpage-faq-en-json.headers -o docs/research/evidence/ai-horde-native/43-frontpage-faq-en-json.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' https://raw.githubusercontent.com/Haidra-Org/AiHordeFrontpage/HEAD/src/assets/data/faq.en.json
# result: code=200 ttfb=0.708241s total=0.786153s size=38901 ip=185.199.110.133 http=2 wall=0.88s stderr=
