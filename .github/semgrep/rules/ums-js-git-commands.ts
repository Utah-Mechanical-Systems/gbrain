import { execFileSync, spawnSync } from "node:child_process";

declare function git(repo: string, args: string[], config?: string[]): string;
declare function runGit(args: string[]): string;
declare function digit(args: string[]): string;
const repo = "/x";

// ruleid: ums-js-git-stash
execFileSync("git", ["stash", "push"]);
// ruleid: ums-js-git-stash
git(repo, ["stash", "apply"]);
// ok: ums-js-git-stash
git(repo, ["status"]);
// ok: ums-js-git-stash
digit(["stash"]);

// ruleid: ums-js-push-main
spawnSync("git", ["push", "origin", "main"]);
// ruleid: ums-js-push-main
runGit(["push", "origin", "HEAD:main"]);
// ok: ums-js-push-main
runGit(["push", "origin", "HEAD:refs/heads/work/x"]);

// ruleid: ums-js-hook-bypass
git(repo, ["commit", "--no-verify", "-m", "x"]);
// ruleid: ums-js-hook-bypass
Bun.spawn(["git", "-c", "core.hooksPath=/dev/null", "commit"]);
// ok: ums-js-hook-bypass
git(repo, ["commit", "-m", "x"]);

// ruleid: ums-js-bare-gh-write
execFileSync("gh", ["pr", "merge", "12"]);
// ruleid: ums-js-bare-gh-write
Bun.spawn(["gh", "issue", "comment", "5"]);
// ok: ums-js-bare-gh-write
execFileSync("gh", ["pr", "view", "12"]);
// ok: ums-js-git-stash
git(repo, ["stash", "list"]);

declare function runGh(args: string[], cwd: string): string;
declare function remoteGit(root: string, verb: string, args: string[]): string;
declare function githubApi(...a: string[]): string;
const keep = true;
// ruleid: ums-js-bare-gh-write
runGh(["pr", "create", "--fill"], repo);
// ok: ums-js-bare-gh-write
runGh(["pr", "view"], repo);
// ruleid: ums-js-hook-bypass
remoteGit(repo, "push", [...(keep ? ["--no-verify"] : []), "--", "origin"]);
// ruleid: ums-js-hook-bypass
execFileSync("git", ["-c", "core.hooksPath=/dev/null", "commit", "-m", "x"]);
// ok: ums-js-git-stash
githubApi("stash");
declare function runGhApp(args: string[]): string;
// ok: ums-js-bare-gh-write
runGhApp(["pr", "merge", "1"]);
// ruleid: ums-js-bare-gh-write
execFileSync("gh", ["api", "--method", "PATCH", "repos/x/y"]);
// ruleid: ums-js-bare-gh-write
runGh(["api", "-X", "DELETE", "repos/x/y/hooks/1"], repo);
// ok: ums-js-bare-gh-write
runGh(["api", "repos/x/y"], repo);
// ruleid: ums-js-bare-gh-write
runGh(["api", "--method=POST", "repos/x/y/labels"], repo);
// ruleid: ums-js-bare-gh-write
execFileSync("gh", ["-R", repo, "api", "-X", "POST", "repos/x/y/labels"]);
declare const method: string;
// ruleid: ums-js-bare-gh-write
const apiArgs = ["gh", "api", "-X", method, "repos/x/y/issues"];
// ruleid: ums-js-bare-gh-write
const listFirst = ["gh", "api", "-X", "POST", "repos/x/y/labels"];
// ok: ums-js-bare-gh-write
const readArgs = ["gh", "api", "-X", "GET", "repos/x/y/issues"];
