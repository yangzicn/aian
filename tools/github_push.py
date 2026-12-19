#!/usr/bin/env python3
"""用 GitHub Git Data API 推送本地仓库到远端（绕过不稳定的 git smart HTTP）。

用法：
  python tools/github_push.py --repo yangzicn/aian --dir . --branch main --token-file ../.secrets/github_token.txt
  python tools/github_push.py --repo yangzicn/aian --dir . --branch main   # 自动读 GITHUB_TOKEN

只创建：
  1) 新 tree（基于当前分支最新 tree，增量更新）
  2) 新 commit（parent = 当前分支 head）
  3) 更新 refs/heads/<branch>
支持只推送相对远端有变化的文件；本地 .git 被忽略，node_modules 等由 .gitignore 排除。
"""
from __future__ import annotations

import argparse
import base64
import fnmatch
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://api.github.com"


class Gh:
    def __init__(self, token: str):
        self.token = token

    def request(self, method: str, path: str, body=None, raw=False, timeout=90):
        url = path if path.startswith("http") else API + path
        data = None if body is None else json.dumps(body).encode("utf-8")
        req = urllib.request.Request(url, data=data, method=method)
        req.add_header("Authorization", f"Bearer {self.token}")
        req.add_header("Accept", "application/vnd.github+json")
        req.add_header("User-Agent", "aion-control-pusher")
        if data is not None:
            req.add_header("Content-Type", "application/json")
        last = None
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=timeout) as resp:
                    payload = resp.read()
                    if raw:
                        return payload
                    return json.loads(payload.decode("utf-8")) if payload else {}
            except urllib.error.HTTPError as e:
                detail = e.read().decode("utf-8", "replace")[:400]
                if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                    last = e
                    time.sleep(2 * (attempt + 1))
                    continue
                raise RuntimeError(f"{method} {url} -> HTTP {e.code}: {detail}") from e
            except (urllib.error.URLError, TimeoutError) as e:
                last = e
                if attempt < 3:
                    time.sleep(2 * (attempt + 1))
                    continue
                raise
        raise RuntimeError(f"{method} {url} failed: {last}")


def git(args, cwd, check=True):
    p = subprocess.run(["git", *args], cwd=cwd, capture_output=True)
    out = p.stdout.decode("utf-8", "replace")
    if check and p.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} failed: {p.stderr.decode('utf-8', 'replace')[:400]}")
    return out


def list_files(root: Path) -> list[str]:
    git_dir = root / ".git"
    has_git = git_dir.exists()
    if has_git:
        try:
            out = git(["ls-files", "-co", "--exclude-standard", "-z"], str(root))
            files = [f for f in out.split("\0") if f]
            return sorted(set(files))
        except Exception:
            pass
    ignore_names = {".git", "node_modules", ".tools", ".secrets", "build", "DerivedData", "AionControl/Web", "AionControl.xcodeproj"}
    out = []
    for dirpath, dirnames, filenames in os.walk(root):
        rel_dir = Path(dirpath).relative_to(root)
        dirnames[:] = [
            d for d in dirnames
            if d not in ("node_modules", ".git", "build", "DerivedData")
            and not (rel_dir == Path("ios/AionControl") and d == "Web")
        ]
        for fn in filenames:
            if fn.endswith((".ipa", ".xcresult", ".DS_Store", ".log")):
                continue
            rel = (rel_dir / fn).as_posix()
            if rel.startswith("docs/screenshots/debug-") or rel.startswith("docs/screenshots/smoke-fail-"):
                continue
            out.append(rel)
    return sorted(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True)
    ap.add_argument("--dir", default=".")
    ap.add_argument("--branch", default="main")
    ap.add_argument("--token-file", default="")
    ap.add_argument("--message", default="feat: 埃安车控 v1 — 单台 AION RT 纯电车控")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    token = os.environ.get("GITHUB_TOKEN", "").strip()
    if not token and args.token_file:
        token = Path(args.token_file).read_text(encoding="utf-8").strip()
    if not token:
        sys.exit("no token (use --token-file or GITHUB_TOKEN)")

    gh = Gh(token)
    root = Path(args.dir).resolve()
    repo = gh.request("GET", f"/repos/{args.repo}")
    full = repo["full_name"]
    print(f"repo: {full} private={repo['private']} admin={repo.get('permissions', {}).get('admin')}")

    # 当前分支头（空仓库时 404）
    ref = None
    try:
        ref = gh.request("GET", f"/repos/{full}/git/ref/heads/{args.branch}")
    except RuntimeError as e:
        if "HTTP 404" not in str(e):
            raise
    parent_sha = ref["object"]["sha"] if ref else None
    remote_files: dict[str, str] = {}
    base_tree = None
    if parent_sha:
        commit = gh.request("GET", f"/repos/{full}/git/commits/{parent_sha}")
        base_tree = commit["tree"]["sha"]
        tree = gh.request("GET", f"/repos/{full}/git/trees/{base_tree}?recursive=1")
        if tree.get("truncated"):
            print("warning: remote tree truncated; will rebuild from scratch without base_tree")
            base_tree = None
        for item in tree.get("tree", []):
            if item["type"] == "blob":
                remote_files[item["path"]] = item["sha"]
    print(f"remote head: {parent_sha or '(empty)'} files={len(remote_files)}")

    local_files = [f for f in list_files(root) if (root / f).is_file() and ".secrets" not in Path(f).parts]
    print(f"local files: {len(local_files)}")

    def blob_sha(path: Path) -> str:
        # git blob sha1：sha1("blob <len>\\0" + content)
        import hashlib
        data = path.read_bytes()
        h = hashlib.sha1()
        h.update(f"blob {len(data)}\0".encode())
        h.update(data)
        return h.hexdigest()

    entries = []
    deleted = [p for p in remote_files if p not in set(local_files)]
    for rel in local_files:
        p = root / rel
        sha = blob_sha(p)
        if remote_files.get(rel) == sha:
            continue
        mode = "100755" if rel.startswith("scripts/") and rel.endswith(".sh") else "100644"
        content = base64.b64encode(p.read_bytes()).decode("ascii")
        created = gh.request("POST", f"/repos/{full}/git/blobs", {"content": content, "encoding": "base64"})
        entries.append({"path": rel, "mode": mode, "type": "blob", "sha": created["sha"]})
    for rel in deleted:
        entries.append({"path": rel, "mode": "100644", "type": "blob", "sha": None})

    print(f"changed: {len(entries)} (deleted {len(deleted)})")
    if not entries:
        print("nothing to push")
        return

    tree_body = {"tree": entries}
    if base_tree:
        tree_body["base_tree"] = base_tree
    new_tree = gh.request("POST", f"/repos/{full}/git/trees", tree_body)
    commit_body = {"message": args.message, "tree": new_tree["sha"]}
    if parent_sha:
        commit_body["parents"] = [parent_sha]
    new_commit = gh.request("POST", f"/repos/{full}/git/commits", commit_body)
    print(f"new commit: {new_commit['sha']}")

    if ref:
        gh.request("PATCH", f"/repos/{full}/git/refs/heads/{args.branch}", {"sha": new_commit["sha"], "force": bool(args.force)})
    else:
        gh.request("POST", f"/repos/{full}/git/refs", {"ref": f"refs/heads/{args.branch}", "sha": new_commit["sha"]})
    print(f"pushed {args.branch} -> {new_commit['sha']}")

    # 本地 .git 同步指针，方便后续本地查看/二次提交
    try:
        if (root / ".git").exists():
            head = git(["rev-parse", "HEAD"], str(root)).strip()
            if head != new_commit["sha"]:
                git(["fetch", "https://github.com/%s.git" % full, args.branch], str(root), check=False)
                git(["update-ref", f"refs/heads/{args.branch}", new_commit["sha"]], str(root), check=False)
    except Exception as e:
        print("local git sync skipped:", e)


if __name__ == "__main__":
    main()
