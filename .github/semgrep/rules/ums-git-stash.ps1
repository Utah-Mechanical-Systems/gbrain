# ruleid: ums-git-stash
& git stash push -m wip
# ok: ums-git-stash
Write-Info "Restore manually with: git stash apply $ref"
# ok: ums-git-stash
# (git stash push --include-untracked) deletes untracked files
