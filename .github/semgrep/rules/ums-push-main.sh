# ruleid: ums-push-main
git push origin main
# ruleid: ums-push-main
git push https://github.com/x/y.git HEAD:main
# ok: ums-push-main
git push https://github.com/x/y.git HEAD:refs/heads/work/main-fix
# ok: ums-push-main
git push origin feature
# ok: ums-push-main
echo "never git push origin main"
# ruleid: ums-push-main
cd "$d" && git push -q origin main
# ruleid: ums-push-main
git push origin +main
# ruleid: ums-push-main
git push --force origin +HEAD:main
# ruleid: ums-push-main
  - run: git push origin main
