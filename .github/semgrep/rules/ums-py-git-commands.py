import os
import subprocess

repo = "/x"


def _git_run(*a, **k): ...  # stand-ins for the helper shapes the rules look for
def _run_plugin_git(*a): ...
def _git_ok(*a, **k): ...
def self_git(*a): ...
def _gh(*a): ...
def digit(*a): ...
# ruleid: ums-py-git-stash
subprocess.run(["git", "-C", repo, "stash", "push"])
# ruleid: ums-py-git-stash
os.system("git stash")
# ok: ums-py-git-stash
print("never use git stash here")
# ok: ums-py-git-stash
subprocess.run(["git", "status"])

# ruleid: ums-py-push-main
subprocess.run(["git", "push", "origin", "main"])
# ruleid: ums-py-push-main
cmd = ["git", "-C", repo, "push", "https://github.com/x/y.git", "HEAD:refs/heads/main"]
# ok: ums-py-push-main
subprocess.run(["git", "push", "origin", "HEAD:refs/heads/work/main-fix"])
# ok: ums-py-push-main
subprocess.run(["git", "checkout", "main"])

# ruleid: ums-py-hook-bypass
subprocess.run(["git", "commit", "--no-verify", "-m", "x"])
# ruleid: ums-py-hook-bypass
subprocess.run(["git", "-c", "core.hooksPath=/dev/null", "commit"])
# ok: ums-py-hook-bypass
subprocess.run(["git", "commit", "-m", "x"])

# ruleid: ums-py-bare-gh-write
subprocess.run(["gh", "pr", "merge", "12"])
# ruleid: ums-py-bare-gh-write
subprocess.run(["gh", "issue", "comment", "5", "-b", "hi"])
# ok: ums-py-bare-gh-write
subprocess.run(["gh", "pr", "view", "12"])
# ok: ums-py-bare-gh-write
subprocess.run(["python3", "gh_app.py", "pr", "merge", "12"])
# ruleid: ums-py-push-main
subprocess.run("git push origin main", shell=True)
# ok: ums-py-git-stash
os.system("git stash-helper")


def helpers(git_cmd, cwd, git_exe, target, stash_ref):
    # ruleid: ums-py-git-stash
    _git_run(git_cmd, ["stash", "push", "--include-untracked"], cwd)
    # ruleid: ums-py-git-stash
    _run_plugin_git(git_exe, target, "stash", "apply", stash_ref)
    # ok: ums-py-git-stash
    _git_run(git_cmd, ["rev-parse", "--verify", "refs/stash"], cwd)
    # ok: ums-py-git-stash
    digit(["stash"])
    # ruleid: ums-py-push-main
    _git_ok(git_cmd, ["push", "origin", "main", "--force-with-lease"], cwd)
    # ok: ums-py-push-main
    _git_ok(git_cmd, ["push", "origin", "HEAD:refs/heads/work/x"], cwd)
    # ruleid: ums-py-hook-bypass
    self_git(cwd, ["commit", "--no-verify", "-m", "x"])
    # ruleid: ums-py-bare-gh-write
    _gh(cwd, ["pr", "create", "--fill"])
    # ok: ums-py-bare-gh-write
    _gh(cwd, ["pr", "view", "--json", "url"])


def reads(git_cmd, cwd):
    # ok: ums-py-git-stash
    _git_run(git_cmd, ["stash", "list", "--format=%gd %H"], cwd)
    # ok: ums-py-git-stash
    subprocess.run(["git", "stash", "show", "-p"])


def gaps(r):
    # ruleid: ums-py-hook-bypass
    subprocess.run(["git", "commit", "-n", "-m", "x"])
    # ruleid: ums-py-hook-bypass
    subprocess.run(["git", "config", "core.hooksPath", "/x"])
    # ok: ums-py-hook-bypass
    subprocess.run(["git", "log", "-n", "5"])
    # ruleid: ums-py-push-main
    subprocess.run(["git", "push", "origin", "main:main"])
    # ruleid: ums-py-bare-gh-write
    subprocess.run(["gh", "-R", r, "pr", "merge", "1"])
    # ruleid: ums-py-bare-gh-write
    subprocess.run(["gh", "pr", "-R", r, "comment", "1"])


class Mirror:
    def _git(self, *a): ...

    def push(self, cond):
        # ruleid: ums-py-push-main
        self._git("push", "origin", "HEAD:main")
        # ruleid: ums-py-hook-bypass
        self._git("push", *(["--no-verify"] if cond else []), "origin", "x")
        # ok: ums-py-git-stash
        self.digit("stash")
        # ok: ums-py-hook-bypass
        self._git("log", "-n", "5")


def github_api(*a): ...


# ok: ums-py-git-stash
github_api("stash")


class Watch:
    def _gh_app(self, *a): ...

    def reopen(self, n):
        # ok: ums-py-bare-gh-write
        self._gh_app(["issue", "reopen", str(n), "-R", "x/y"])


def api_writes(org, hook, token):
    # ruleid: ums-py-bare-gh-write
    _gh(["api", "--method", "DELETE", f"orgs/{org}/hooks/{hook}"], token=token)
    # ruleid: ums-py-bare-gh-write
    subprocess.run(["gh", "api", "-XPOST", "repos/x/y/labels"])
    # ruleid: ums-py-bare-gh-write
    subprocess.run(["gh", "api", f"orgs/{org}/hooks", "-X", "post"])
    # ok: ums-py-bare-gh-write
    _gh(["api", f"orgs/{org}/hooks"], token=token)
    # ok: ums-py-bare-gh-write
    subprocess.run(["gh", "api", "--method", "GET", "user"])
    # ruleid: ums-py-bare-gh-write
    subprocess.run(["gh", "-R", org, "api", "-X", "POST", "repos/x/y/labels"])


def api_method(method, write):
    # ruleid: ums-py-bare-gh-write
    subprocess.run(["gh", "api", "-X", method, "repos/x/y/issues"])
    # ruleid: ums-py-bare-gh-write
    subprocess.run(["gh", "api", "-X", "PATCH" if write else "GET", "repos/x/y/issues/1"])
    # ok: ums-py-bare-gh-write
    subprocess.run(["gh", "api", "-X", "GET", "repos/x/y/issues"])
    # ok: ums-py-bare-gh-write
    subprocess.run(["gh", "api", "--method", "head", "repos/x/y"])
