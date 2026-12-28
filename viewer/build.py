#!/usr/bin/env python3
"""把 minecraft-items-*.json + icons/ 打包成零依赖自包含组件 mc-item-search.js。

用法：python viewer/build.py
数据源更新后（python update_dataset.py）重跑一次即可，前端无需改动。
"""
import base64
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
VIEWER = ROOT / "viewer"

DROP = {"components", "icon"}


def main():
    src = ROOT / "minecraft-items-26.4.1.json"
    data = json.loads(src.read_text(encoding="utf-8"))
    meta = data["meta"]

    # 精简字段：详情展示所需属性全部保留，去掉 70 种原始组件大对象
    items = []
    icon_files = set()
    for it in data["items"]:
        slim = {k: v for k, v in it.items() if k not in DROP}
        icon = it.get("icon")
        if icon and icon.get("file"):
            slim["icon"] = {"file": icon["file"]}
            if icon.get("approximate"):
                slim["icon"]["approximate"] = True
            icon_files.add(icon["file"])
        items.append(slim)

    # 图标内联为 data URI，保证单文件双击可用 / 任意页面嵌入无需附带图片目录
    icons = {}
    missing = 0
    for rel in sorted(icon_files):
        p = ROOT / rel
        if not p.exists():
            missing += 1
            continue
        b64 = base64.b64encode(p.read_bytes()).decode("ascii")
        icons[rel] = "data:image/png;base64," + b64

    payload = {"meta": {k: meta.get(k) for k in ("version", "item_count", "icon_count", "generated_at", "edition")},
               "icons": icons, "items": items}
    blob = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

    tpl = (VIEWER / "widget.template.js").read_text(encoding="utf-8")
    out = (tpl.replace("__VERSION__", str(meta.get("version")))
              .replace("__COUNT__", str(len(items)))
              .replace("__MC_ITEM_DATA__", blob))
    target = VIEWER / "mc-item-search.js"
    target.write_text(out, encoding="utf-8")
    print(f"OK: {target.name}  {target.stat().st_size / 1024:.0f} KB  "
          f"items={len(items)}  icons={len(icons)}  missing_icons={missing}")


if __name__ == "__main__":
    main()
