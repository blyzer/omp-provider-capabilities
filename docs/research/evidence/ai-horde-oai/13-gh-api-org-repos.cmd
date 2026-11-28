# 2026-11-28T04:24:42Z
curl -sS -X GET -D docs/research/evidence/ai-horde-oai/13-gh-api-org-repos.headers -o docs/research/evidence/ai-horde-oai/13-gh-api-org-repos.body -m 60 -w 'code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s size=%{size_download} ip=%{remote_ip} http=%{http_version}
' -A 'omp-anon-research/0 (docs research; curl)' -H 'Accept: application/vnd.github+json' 'https://api.github.com/orgs/Haidra-Org/repos?per_page=100&sort=updated'
# result: code=200 ttfb=1.453757s total=2.500560s size=233017 ip=140.82.112.5 http=2 wall=2.54s stderr=
