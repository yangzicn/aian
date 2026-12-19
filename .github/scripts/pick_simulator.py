#!/usr/bin/env python3
"""从 `xcrun simctl list devices available -j` 输出里挑一台合适的 iPhone 模拟器，打印 UDID。

用法：python3 .github/scripts/pick_simulator.py build/sim-devices.json
规则：优先新的 iPhone Pro 机型（Pro Max 次之），再按运行时版本、名称排序；只选 isAvailable 的。
"""
import json
import sys


def main() -> int:
    if len(sys.argv) < 2:
        print("usage: pick_simulator.py <devices.json>", file=sys.stderr)
        return 2
    with open(sys.argv[1], "r", encoding="utf-8") as fh:
        data = json.load(fh)

    cands = []
    for runtime, devices in data.get("devices", {}).items():
        if "iOS" not in runtime:
            continue
        for d in devices:
            if not d.get("isAvailable") or not d.get("udid"):
                continue
            name = d.get("name", "")
            if not name.startswith("iPhone"):
                continue
            cands.append((runtime, name, d["udid"]))

    if not cands:
        return 1

    def score(item):
        runtime, name, _ = item
        # 越新的 Pro 机型越好；没有 Pro 时退到普通机型
        prefer = 0
        for rank, key in enumerate(("iPhone 17 Pro Max", "iPhone 17 Pro", "iPhone 16 Pro Max", "iPhone 16 Pro",
                                    "iPhone 17", "iPhone 16", "iPhone Air")):
            if name == key:
                prefer = rank
                break
        else:
            prefer = 50
        return (prefer, runtime, name)

    cands.sort(key=score)
    sys.stdout.write(cands[0][2])
    return 0


if __name__ == "__main__":
    sys.exit(main())
