# ruleid: ums-hook-bypass
git commit --no-verify -m x
# ruleid: ums-hook-bypass
git -c core.hooksPath=/dev/null push
# ok: ums-hook-bypass
git commit -m "x"
# ruleid: ums-hook-bypass
git commit -n -m x
# ruleid: ums-hook-bypass
git config core.hooksPath /dev/null
# ok: ums-hook-bypass
git log -n 5
# ruleid: ums-hook-bypass
git commit -nm x
