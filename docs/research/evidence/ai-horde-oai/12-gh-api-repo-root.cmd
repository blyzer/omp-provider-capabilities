# 2026-11-28T04:24:34Z
curl -sS -X GET -D docs/research/evidence/ai-horde-oai/12-gh-api-repo-root.headers -o docs/research/evidence/ai-horde-oai/12-gh-api-repo-root.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Accept: application/vnd.github+json' https://api.github.com/repos/Haidra-Org/AI-Horde/contents/
# result: code=200 ttfb=0.972009s total=1.281644s size=38675 ip=140.82.112.5 http=2 wall=1.31s stderr=
