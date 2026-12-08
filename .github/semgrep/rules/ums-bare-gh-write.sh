# ruleid: ums-bare-gh-write
gh pr merge 12 --squash
# ruleid: ums-bare-gh-write
x=$(gh issue comment 5 -b hi)
# ok: ums-bare-gh-write
python3 /ums/repos/ops/scripts/gh_app.py pr merge 12 --squash
# ok: ums-bare-gh-write
gh pr view 12 --json state
# ok: ums-bare-gh-write
echo "high pr merge"
# ok: ums-bare-gh-write
# use gh pr create only through gh_app.py
# ruleid: ums-bare-gh-write
gh pr -R owner/repo merge 12
# ruleid: ums-bare-gh-write
gh -R owner/repo issue comment 5 -b hi
# ok: ums-bare-gh-write
gh pr -R owner/repo view 12
# ruleid: ums-bare-gh-write
gh api -X POST repos/x/y/issues/1/comments -f body=hi
# ruleid: ums-bare-gh-write
x=$(gh api --method=DELETE "orgs/x/hooks/$id")
# ruleid: ums-bare-gh-write
gh -R x/y api -XPATCH repos/x/y/pulls/1
# ok: ums-bare-gh-write
gh api repos/x/y/pulls/1 --jq .state
# ok: ums-bare-gh-write
gh api -X GET repos/x/y/issues
# ok: ums-bare-gh-write
gh api repos/x/y/contents/post-install.sh
