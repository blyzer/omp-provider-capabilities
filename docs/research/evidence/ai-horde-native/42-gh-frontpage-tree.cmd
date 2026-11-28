# 2026-11-28T04:27:55Z
curl -sS -X GET -D docs/research/evidence/ai-horde-native/42-gh-frontpage-tree.headers -o docs/research/evidence/ai-horde-native/42-gh-frontpage-tree.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Accept: application/vnd.github+json' 'https://api.github.com/repos/Haidra-Org/AiHordeFrontpage/git/trees/HEAD?recursive=1'
# result: code=200 ttfb=0.429470s total=0.807273s size=385134 ip=140.82.114.6 http=2 wall=0.84s stderr=
