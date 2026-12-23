# The games feed's old files, one line each ("id name"): every version of a game but its newest 3, and never one that games.json names.
# In: the release's files (a list of pages). --slurpfile now: games.json.
($now[0].games | map(.file)) as $named
| add | map(select(.name | endswith(".orlis")))
| group_by(.name | sub("-[0-9.]+orlis$"; ""))[]
| sort_by(.created_at) | .[:-3][]
| select(.name as $n | $named | index($n) | not)
| "\(.id) \(.name)"
