# The games feed's old files, one line each ("id name"): every version of a game but its newest 8, and never one that games.json names, or was put back to.
# And every song, picture or model (<its hash>.bin) it no longer names.
# In: the release's files (a list of pages). --slurpfile now: games.json, and stable.json behind it (the list when Dharmesh last said "stable": its files stay too).
[$now[].games[] | .file, (select(.hold) | "\(.id)-\(.hold).orlis")] as $named
| [$now[].files // {} | .[] | .sha256 + ".bin"] as $files
| add | (.[] | select(.name | endswith(".bin")) | select(.name as $n | $files | index($n) | not) | "\(.id) \(.name)"),
(map(select(.name | endswith(".orlis")))
| group_by(.name | sub("-[0-9.]+orlis$"; ""))[]
| sort_by(.created_at) | .[:-8][]
| select(.name as $n | $named | index($n) | not)
| "\(.id) \(.name)")
