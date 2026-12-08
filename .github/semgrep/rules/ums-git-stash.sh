# ruleid: ums-git-stash
git stash push -m wip
# ruleid: ums-git-stash
git -C "$repo" stash
# ok: ums-git-stash
git status --short
# ok: ums-git-stash
# the update path's `git stash` aborts here
# ok: ums-git-stash
log_info "Restore your changes later with: git stash apply $ref"
# ruleid: ums-git-stash
if out="$(git stash apply "$ref" 2>&1)"; then :; fi
# ruleid: ums-git-stash
[ -n "$x" ] && git stash drop
# ok: ums-git-stash
awk '{ fix = "commit with `gbrain git commit-push` (git stash would hide it)" }'
# ruleid: ums-git-stash
(cd "$d" && git stash)
# ruleid: ums-git-stash
git --no-pager stash pop
# ruleid: ums-git-stash
git --git-dir=/x/.git stash
# ok: ums-git-stash
git stash list --format=%gd
# ok: ums-git-stash
git stash show -p
# ruleid: ums-git-stash
git --git-dir /x/.git stash
