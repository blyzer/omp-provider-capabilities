# 2026-11-28T04:24:48Z
curl -sS -X GET -D docs/research/evidence/ai-horde-oai/14-gh-api-aihorde-tree.headers -o docs/research/evidence/ai-horde-oai/14-gh-api-aihorde-tree.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Accept: application/vnd.github+json' 'https://api.github.com/repos/Haidra-Org/AI-Horde/git/trees/HEAD?recursive=1'
# result: code=200 ttfb=1.053284s total=2.114421s size=211041 ip=140.82.112.5 http=2 wall=2.13s stderr=
