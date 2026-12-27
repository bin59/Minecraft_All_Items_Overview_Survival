#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Minecraft Java Edition 全物品数据采集 / 合并脚本
================================================
从 Mojang 官方版本清单与 misode/mcmeta 自动生成最新版本（可指定版本）的：
  1. minecraft-items-<version>.json   中英文对照 + 详细属性的全物品数据集（供网页 / AI 使用）
  2. minecraft-items-<version>.csv    扁平表格（供 Excel / 数据分析使用）
  3. minecraft-lang-en-zh-<version>.json  官方 en_us + zh_cn 全量语言对照字典
  4. icons.zip                        官方原版物品贴图（836 张 PNG）

用法：
    python update_dataset.py                 # 自动取 Mojang 最新正式版并联网采集
    python update_dataset.py --version 26.3  # 指定版本（如服务器所用的 26.3）
    python update_dataset.py --offline       # 使用 raw/ 目录里已下载的文件重建（调试/复现）

数据来源：
  - Mojang version_manifest_v2.json / client.jar / resources.download.minecraft.net
  - misode/mcmeta <version>-summary / <version>-data / <version>-assets
"""

import argparse
import csv
import io
import json
import os
import sys
import time
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "raw"

MANIFEST_URL = "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json"
MCMETA_RAW = "https://raw.githubusercontent.com/misode/mcmeta"
MCMETA_API = "https://api.github.com/repos/misode/mcmeta/contents"

UA = {"User-Agent": "Mozilla/5.0 (compatible; MCItemDatasetBuilder/1.0)"}

RARITY_ZH = {"common": "普通", "uncommon": "罕见", "rare": "稀有", "epic": "史诗"}
SLOT_ZH = {"head": "头部", "chest": "胸甲", "legs": "护腿", "feet": "靴子", "mainhand": "主手", "offhand": "副手", "any": "任意"}


def fetch_bytes(url: str, retries: int = 4, timeout: int = 90) -> bytes:
    last = None
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:
            last = e
            print(f"  retry {i+1}/{retries}: {url} -> {e}", flush=True)
            time.sleep(2 + i * 2)
    raise RuntimeError(f"下载失败: {url} ({last})")


def fetch_json(url: str, **kw):
    return json.loads(fetch_bytes(url, **kw).decode("utf-8"))


def save_json(path: Path, obj, indent=2):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=indent), encoding="utf-8")


# ---------------------------------------------------------------------------
# 1. 在线采集
# ---------------------------------------------------------------------------

def download_sources(version: str | None = None):
    RAW.mkdir(parents=True, exist_ok=True)
    manifest = fetch_json(MANIFEST_URL)
    if version is None:
        version = manifest["latest"]["release"]
    v_entry = next((v for v in manifest["versions"] if v["id"] == version), None)
    if v_entry is None:
        raise ValueError(f"Mojang 版本清单中找不到 {version}")
    vinfo = fetch_json(v_entry["url"])
    save_json(RAW / f"mojang_version_{version}.json", vinfo)

    # 客户端 jar（en_us.json、物品定义、模型、贴图）
    jar_path = RAW / f"client_{version}.jar"
    if not jar_path.exists():
        print(f"下载客户端 jar ({vinfo['downloads']['client']['size']/1e6:.1f} MB)...", flush=True)
        jar_path.write_bytes(fetch_bytes(vinfo["downloads"]["client"]["url"], timeout=300))

    with zipfile.ZipFile(jar_path) as z:
        names = z.namelist()
        en_name = next(n for n in names if n.endswith("/lang/en_us.json"))
        en = json.loads(z.read(en_name))
        save_json(RAW / "en_us.json", en)

        # 提取物品定义、模型与贴图，供图标映射与离线图标包使用
        for prefix, outdir in [
            ("assets/minecraft/items/", RAW / "items_def"),
            ("assets/minecraft/models/", RAW / "models"),
            ("assets/minecraft/textures/", RAW / "textures_all"),
        ]:
            outdir.mkdir(parents=True, exist_ok=True)
            for n in names:
                if n.startswith(prefix) and not n.endswith("/"):
                    rel = n[len(prefix):]
                    target = outdir / rel
                    target.parent.mkdir(parents=True, exist_ok=True)
                    if not target.exists():
                        target.write_bytes(z.read(n))

    # 官方语言包 zh_cn.json（来自 Mojang 资源 CDN，按 sha1 取文件）
    asset_index = fetch_json(vinfo["assetIndex"]["url"])
    zh_obj = asset_index["objects"]["minecraft/lang/zh_cn.json"]
    h = zh_obj["hash"]
    zh = fetch_json(f"https://resources.download.minecraft.net/{h[:2]}/{h}")
    save_json(RAW / "zh_cn.json", zh)

    # mcmeta：默认组件、方块属性、物品标签、版本元信息
    targets = {
        "mcmeta_version.json": f"{MCMETA_RAW}/{version}-summary/version.json",
        "mcmeta_item_components.json": f"{MCMETA_RAW}/{version}-summary/item_components/data.min.json",
        "mcmeta_blocks.json": f"{MCMETA_RAW}/{version}-summary/blocks/data.json",
        "mcmeta_item_tags.json": f"{MCMETA_RAW}/{version}-summary/data/tag/item/data.json",
    }
    for fname, url in targets.items():
        print(f"下载 {fname} ...", flush=True)
        (RAW / fname).write_bytes(fetch_bytes(url))

    # mcmeta 燃料 / 堆肥 provider 定义（原版数据包）
    prov_root = RAW / "providers"
    for sub in ["context_int_provider/cooking", "context_float_provider/cooking", "context_int_provider/compostable"]:
        arr = fetch_json(f"{MCMETA_API}/data/minecraft/{sub}?ref={version}-data")
        out = prov_root / sub
        out.mkdir(parents=True, exist_ok=True)
        for x in arr:
            if x["name"].endswith(".json"):
                (out / x["name"]).write_bytes(
                    fetch_bytes(f"{MCMETA_RAW}/{version}-data/data/minecraft/{sub}/{x['name']}")
                )
    return version, vinfo, v_entry


# ---------------------------------------------------------------------------
# 2. provider 表达式求解（ burn_time / speed_multiplier / compostable chance ）
# ---------------------------------------------------------------------------

class ProviderEval:
    def __init__(self, root: Path):
        self.root = root

    def load(self, ref: str):
        """ref 形如 minecraft:cooking/time_coal，在 context_*_provider 下查找"""
        rel = ref.replace("minecraft:", "")
        p = rel.split("/")
        candidates = [
            self.root / "context_int_provider" / Path(*p),
            self.root / "context_float_provider" / Path(*p),
            self.root / "context_int_provider" / p[0] / Path(*p[1:]),
            self.root / "context_float_provider" / p[0] / Path(*p[1:]),
        ]
        for f in candidates:
            if f.exists():
                return json.loads(f.read_text(encoding="utf-8"))
            if f.with_suffix(".json").exists():
                return json.loads(f.with_suffix(".json").read_text(encoding="utf-8"))
        return None

    def eval(self, expr, fast: bool = False):
        if isinstance(expr, (int, float)):
            return expr
        if isinstance(expr, str):
            return self.eval(self.load(expr), fast)
        if not isinstance(expr, dict):
            return None
        t = expr.get("type")
        if t == "minecraft:div":
            l, r = self.eval(expr["left"], fast), self.eval(expr["right"], fast)
            return l / r if (l is not None and r) else None
        if t == "minecraft:mul":
            vals = [self.eval(x, fast) for x in expr.get("values", [])]
            out = 1
            for v in vals:
                out *= v if v is not None else 1
            return out
        if t == "minecraft:conditional":
            branch = "on_true" if fast else "on_false"
            return self.eval(expr.get(branch), fast)
        if t == "minecraft:number_dispatcher":
            # 默认情形（非 composter level 0）取 default 的加权期望
            return self.eval(expr.get("default"), fast)
        if t == "minecraft:weighted_list":
            dist = expr.get("distribution", [])
            tw = sum(x.get("weight", 1) for x in dist)
            if not tw:
                return None
            return sum(self.eval(x.get("data"), fast) * x.get("weight", 1) for x in dist) / tw
        return None


# ---------------------------------------------------------------------------
# 3. 图标映射
# ---------------------------------------------------------------------------

def build_icon_map(item_names: list[str]) -> dict[str, dict]:
    """通过原版 items/*.json + models/item/*.json 找到每个物品对应的材质贴图。"""
    defs = RAW / "items_def"
    models = RAW / "models" / "item"
    tex = RAW / "textures_all"

    def first_model_ref(obj):
        """递归从 1.21.4+ 物品定义中找出第一个可直接解析的 model 引用"""
        if isinstance(obj, str):
            return obj
        if not isinstance(obj, dict):
            return None
        t = obj.get("type")
        if t == "minecraft:model":
            return obj.get("model")
        # 按优先级尝试常见分支
        for key in ["fallback", "on_false", "base", "model"]:
            if key in obj:
                r = first_model_ref(obj[key])
                if r:
                    return r
        for key in ["entries", "cases", "models", "values"]:
            arr = obj.get(key)
            if isinstance(arr, list):
                for item in arr:
                    r = first_model_ref(item.get("model") if isinstance(item, dict) else item)
                    if r:
                        return r
        return None

    def model_of(defn):
        return first_model_ref(defn.get("model") if isinstance(defn, dict) else None)

    def texture_of(model_ref):
        if not model_ref:
            return None
        rel = model_ref.replace("minecraft:", "")
        p = models / (rel + ".json")
        if not p.exists():
            # 部分模型位于 block/ 或其它命名空间
            alt = RAW / "models" / (rel + ".json")
            if not alt.exists():
                return None
            p = alt
        try:
            m = json.loads(p.read_text(encoding="utf-8"))
        except Exception:
            return None
        textures = m.get("textures", {})
        # 优先取 layer0 / all，其次取第一个非 particle 贴图；26.x 中贴图值可能是 {"sprite": "...", ...} 字典
        tex_ref = textures.get("layer0") or textures.get("all")
        if not tex_ref:
            tex_ref = next((v for k, v in textures.items() if k != "particle"), None)
        if isinstance(tex_ref, dict):
            tex_ref = tex_ref.get("sprite")
        if not isinstance(tex_ref, str):
            return None
        return tex_ref.replace("minecraft:", "")

    icon_map = {}
    for name in item_names:
        defn = {}
        p = defs / (name + ".json")
        if p.exists():
            defn = json.loads(p.read_text(encoding="utf-8"))
        t = texture_of(model_of(defn))
        # 回退：常见情况贴图名与物品同名
        if not t or not (tex / (t + ".png")).exists():
            cand = "item/" + name
            if (tex / (cand + ".png")).exists():
                t = cand
        icon_map[name] = t
    return icon_map


def special_icon_fallback(name: str, tex_root: Path) -> str | None:
    """1.21.4+ 特殊模型（旗帜/潜影盒/箱子/头颅等）的近似代表贴图"""
    candidates = []
    if name.endswith("_banner"):
        candidates = ["entity/banner/banner_base"]
    elif name.endswith("_shulker_box") or name == "shulker_box":
        candidates = ["block/" + name, "entity/shulker/shulker"]
    elif name.endswith("_chest") or name == "chest":
        if name == "ender_chest":
            candidates = ["entity/chest/ender"]
        elif name == "trapped_chest":
            candidates = ["entity/chest/trapped"]
        elif "copper" in name:
            suffix = name.replace("waxed_", "").replace("copper_chest", "").replace("chest", "").strip("_")
            candidates = ["entity/chest/copper" + ("_" + suffix if suffix else "")]
        else:
            candidates = ["entity/chest/normal"]
    elif name.endswith("_head") or name.endswith("_skull"):
        mob = name.replace("_head", "").replace("_skull", "")
        candidates = [f"entity/{mob}/{mob}", "entity/skeleton/skeleton"]
    elif name == "shield":
        candidates = ["entity/shield/shield_base_nopattern"]
    elif name == "conduit":
        candidates = ["block/conduit"]
    elif name == "big_dripleaf":
        candidates = ["block/big_dripleaf_top"]
    elif name == "small_dripleaf":
        candidates = ["block/small_dripleaf_top"]
    elif name == "decorated_pot":
        candidates = ["entity/decorated_pot/decorated_pot_side"]
    elif name.endswith("copper_golem_statue"):
        suffix = name.replace("waxed_", "").replace("copper_golem_statue", "").replace("exposed", "").replace("oxidized", "").replace("weathered", "").strip("_")
        candidates = ["entity/copper_golem/copper_golem" + ("_" + suffix if suffix else "")]
    for c in candidates:
        if (tex_root / (c + ".png")).exists():
            return c
    return None


# ---------------------------------------------------------------------------
# 4. 生成结构化数据集
# ---------------------------------------------------------------------------

def build_dataset(version: str, vinfo: dict | None = None, v_entry: dict | None = None):
    en = json.loads((RAW / "en_us.json").read_text(encoding="utf-8"))
    zh = json.loads((RAW / "zh_cn.json").read_text(encoding="utf-8"))
    components = json.loads((RAW / "mcmeta_item_components.json").read_text(encoding="utf-8"))
    blocks = json.loads((RAW / "mcmeta_blocks.json").read_text(encoding="utf-8"))
    tags_raw = json.loads((RAW / "mcmeta_item_tags.json").read_text(encoding="utf-8"))
    mcmeta_ver = json.loads((RAW / "mcmeta_version.json").read_text(encoding="utf-8"))

    ev = ProviderEval(RAW / "providers")
    inv_tags: dict[str, list[str]] = {}
    for tag, obj in tags_raw.items():
        for val in obj.get("values", []):
            if isinstance(val, str) and val.startswith("minecraft:") and not val.startswith("minecraft:#"):
                inv_tags.setdefault(val.replace("minecraft:", "", 1), []).append("#minecraft:" + tag)
            elif isinstance(val, str) and val.startswith("#"):
                inv_tags.setdefault("*", []).append(val)  # 仅记录存在

    icon_map = build_icon_map(list(components.keys()))
    tex_dir = RAW / "textures_all"
    icon_files = {}

    items = []
    for name, c in sorted(components.items()):
        lang_key = c.get("minecraft:item_name", {}).get("translate", f"item.minecraft.{name}")
        name_en = en.get(lang_key) or en.get(f"item.minecraft.{name}") or name.replace("_", " ").title()
        name_zh = zh.get(lang_key) or zh.get(f"item.minecraft.{name}") or ""

        tags = sorted(inv_tags.get(name, []))
        tag_set = set(tags)

        # 分类（可多标签；主分类取第一个）
        cats = []
        if name.endswith("_spawn_egg") or "#minecraft:spawn_eggs" in tag_set:
            cats.append("刷怪蛋")
        if "minecraft:equippable" in c:
            cats.append("盔甲/装备")
        if "minecraft:food" in c:
            cats.append("食物")
        if "minecraft:weapon" in c or "#minecraft:swords" in tag_set or "#minecraft:melee_weapons" in tag_set:
            cats.append("武器")
        if "minecraft:tool" in c or "#minecraft:pickaxes" in tag_set or "#minecraft:axes" in tag_set or "#minecraft:shovels" in tag_set or "#minecraft:hoes" in tag_set:
            cats.append("工具")
        if "minecraft:cooking_fuel" in c:
            cats.append("燃料")
        if name in blocks:
            cats.append("方块")
        if not cats:
            cats.append("材料/其他")

        attrs = {}
        for a in c.get("minecraft:attribute_modifiers", []):
            t = a.get("type", "").replace("minecraft:", "")
            # 护甲/韧性来自装备槽位；攻击属性仅取主手/任意槽位
            if t in ("armor", "armor_toughness") or a.get("slot") in ("mainhand", "any", None):
                attrs[t] = round(a.get("amount", 0), 4)
        attack_damage = attrs.get("attack_damage")
        attack_speed = round(attrs["attack_speed"], 4) if "attack_speed" in attrs else None
        armor = attrs.get("armor")
        armor_toughness = attrs.get("armor_toughness")

        food_c = c.get("minecraft:food")
        food = None
        if isinstance(food_c, dict):
            nut = food_c.get("nutrition", 0)
            sat = food_c.get("saturation", 0)
            food = {"nutrition": nut, "saturation": sat, "saturation_ratio": round(sat * 2 / nut, 3) if nut else 0}

        cons_c = c.get("minecraft:consumable")
        consumable = None
        if isinstance(cons_c, dict):
            consumable = {
                "consume_seconds": cons_c.get("consume_seconds", 1.6),
                "animation": cons_c.get("animation", "eat"),
                "sound": cons_c.get("sound"),
            }

        fuel_c = c.get("minecraft:cooking_fuel")
        fuel = None
        if isinstance(fuel_c, dict):
            ticks = ev.eval(fuel_c.get("burn_time"), fast=False)
            speed = ev.eval(fuel_c.get("speed_multiplier"), fast=False)
            fuel = {
                "burn_time_ticks": int(ticks) if ticks is not None else None,
                "burn_time_seconds": round(ticks / 20, 2) if ticks is not None else None,
                "speed_multiplier": speed,
            }

        compost_c = c.get("minecraft:compostable")
        compostable = None
        if isinstance(compost_c, dict):
            chance = ev.eval("minecraft:compostable/" + compost_c["layers"].split("/")[-1])
            compostable = {"layers": compost_c["layers"].replace("minecraft:", ""), "chance": round(chance, 3) if chance is not None else None}

        tool_c = c.get("minecraft:tool")
        tool = None
        if isinstance(tool_c, dict):
            tool = {"damage_per_block": tool_c.get("damage_per_block"), "rules": tool_c.get("rules", [])}

        weapon_c = c.get("minecraft:weapon")
        weapon = {"item_damage_per_attack": weapon_c.get("item_damage_per_attack", 0)} if isinstance(weapon_c, dict) else None

        rep = c.get("minecraft:repairable")
        repairable = None
        if isinstance(rep, dict):
            r = rep.get("items")
            repairable = r.get("items") if isinstance(r, dict) else r

        rem = c.get("minecraft:use_remainder")
        use_remainder = rem.get("id") if isinstance(rem, dict) else None
        ent = c.get("minecraft:entity_data")
        entity_data = ent.get("id") if isinstance(ent, dict) else None
        eq = c.get("minecraft:equippable")
        equipment_slot = eq.get("slot") if isinstance(eq, dict) else None
        rarity = c.get("minecraft:rarity", "common")

        tex_ref = icon_map.get(name)
        approx = False
        if not tex_ref or not (tex_dir / (tex_ref + ".png")).exists():
            fb = special_icon_fallback(name, tex_dir)
            if fb:
                tex_ref, approx = fb, True
        tex_file = (tex_ref + ".png") if tex_ref else None
        if tex_file and (tex_dir / tex_file).exists():
            icon_files[tex_file] = tex_dir / tex_file
            icon = {
                "texture": "minecraft:" + tex_ref,
                "file": "icons/" + tex_file,
                "url": f"https://raw.githubusercontent.com/misode/mcmeta/{version}-assets/assets/minecraft/textures/{tex_ref}.png",
            }
            if approx:
                icon["approximate"] = True
        else:
            icon = None

        items.append({
            "id": "minecraft:" + name,
            "name": name,
            "name_en": name_en,
            "name_zh": name_zh,
            "lang_key": lang_key,
            "categories": cats,
            "is_block": name in blocks,
            "max_stack_size": c.get("minecraft:max_stack_size", 64),
            "max_damage": c.get("minecraft:max_damage", 0),
            "rarity": rarity,
            "rarity_zh": RARITY_ZH.get(rarity, rarity),
            "enchantability": (c.get("minecraft:enchantable") or {}).get("value"),
            "attack_damage": attack_damage,
            "attack_speed": attack_speed,
            "armor": armor,
            "armor_toughness": armor_toughness,
            "equipment_slot": equipment_slot,
            "equipment_slot_zh": SLOT_ZH.get(equipment_slot),
            "food": food,
            "consumable": consumable,
            "fuel": fuel,
            "compostable": compostable,
            "tool": tool,
            "weapon": weapon,
            "repairable": repairable,
            "use_remainder": use_remainder,
            "entity_data": entity_data,
            "tags": tags,
            "icon": icon,
            "components": c,
        })

    meta = {
        "version": version,
        "edition": "Minecraft: Java Edition",
        "release_date": (v_entry or {}).get("releaseTime"),
        "data_version": mcmeta_ver.get("data_version"),
        "protocol_version": mcmeta_ver.get("protocol_version"),
        "data_pack_version": mcmeta_ver.get("data_pack_version"),
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "item_count": len(items),
        "zh_coverage": sum(1 for i in items if i["name_zh"]) / max(len(items), 1),
        "icon_count": len(icon_files),
        "sources": {
            "mojang_version_manifest": MANIFEST_URL,
            "mojang_client_lang": "client.jar -> assets/minecraft/lang/en_us.json",
            "mojang_zh_cn_lang": "assetIndex -> https://resources.download.minecraft.net/<hash>",
            "mcmeta_item_components": f"{MCMETA_RAW}/{version}-summary/item_components/data.min.json",
            "mcmeta_blocks": f"{MCMETA_RAW}/{version}-summary/blocks/data.json",
            "mcmeta_item_tags": f"{MCMETA_RAW}/{version}-summary/data/tag/item/data.json",
            "mcmeta_assets": f"{MCMETA_RAW}/{version}-assets/assets/minecraft/textures/item/",
        },
    }
    dataset = {"meta": meta, "items": items}

    # 输出主 JSON
    save_json(ROOT / f"minecraft-items-{version}.json", dataset)

    # 输出扁平 CSV
    cols = [
        "id", "name", "name_en", "name_zh", "lang_key", "categories", "is_block",
        "max_stack_size", "max_damage", "rarity", "rarity_zh", "enchantability",
        "attack_damage", "attack_speed", "armor", "armor_toughness",
        "equipment_slot", "food_nutrition", "food_saturation", "fuel_seconds",
        "compost_chance", "repairable", "use_remainder", "entity_data",
        "tags", "icon_file", "icon_url",
    ]
    with (ROOT / f"minecraft-items-{version}.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        for it in items:
            w.writerow({
                "id": it["id"], "name": it["name"], "name_en": it["name_en"], "name_zh": it["name_zh"],
                "lang_key": it["lang_key"], "categories": "|".join(it["categories"]), "is_block": it["is_block"],
                "max_stack_size": it["max_stack_size"], "max_damage": it["max_damage"],
                "rarity": it["rarity"], "rarity_zh": it["rarity_zh"], "enchantability": it["enchantability"],
                "attack_damage": it["attack_damage"], "attack_speed": it["attack_speed"],
                "armor": it["armor"], "armor_toughness": it["armor_toughness"],
                "equipment_slot": it["equipment_slot"],
                "food_nutrition": (it["food"] or {}).get("nutrition"),
                "food_saturation": (it["food"] or {}).get("saturation"),
                "fuel_seconds": (it["fuel"] or {}).get("burn_time_seconds"),
                "compost_chance": (it["compostable"] or {}).get("chance"),
                "repairable": it["repairable"], "use_remainder": it["use_remainder"],
                "entity_data": it["entity_data"], "tags": "|".join(it["tags"]),
                "icon_file": (it["icon"] or {}).get("file"), "icon_url": (it["icon"] or {}).get("url"),
            })

    # 输出全量双语语言字典
    lang_doc = {
        "meta": {"version": version, "source": "Mojang official en_us.json & zh_cn.json", "key_count": len(en)},
        "en_us": en,
        "zh_cn": zh,
        "pairs": {k: {"en": v, "zh": zh.get(k, "")} for k, v in en.items()},
    }
    save_json(ROOT / f"minecraft-lang-en-zh-{version}.json", lang_doc)

    # 打包图标
    with zipfile.ZipFile(ROOT / "icons.zip", "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for fname, src in sorted(icon_files.items()):
            z.write(src, arcname="icons/" + fname)

    # 统计摘要
    print("\n=== 生成完成 ===")
    print(f"版本: {version} | 物品数: {len(items)} | 中文覆盖率: {meta['zh_coverage']*100:.2f}% | 图标数: {len(icon_files)}")
    print("分类分布:", {c: sum(1 for i in items if c in i["categories"]) for c in ["食物", "武器", "工具", "盔甲/装备", "燃料", "方块", "刷怪蛋", "材料/其他"]})
    print("有食物属性:", sum(1 for i in items if i["food"]), "有燃料属性:", sum(1 for i in items if i["fuel"]), "有耐久:", sum(1 for i in items if i["max_damage"]))
    return dataset


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--version", default=None, help="MC Java 版本，默认 Mojang 最新正式版")
    ap.add_argument("--offline", action="store_true", help="仅使用 raw/ 中已下载的文件重建")
    args = ap.parse_args()
    if args.offline:
        version = args.version or json.loads((RAW / "mcmeta_version.json").read_text(encoding="utf-8"))["id"]
        vinfo = None
        v_entry = None
    else:
        version, vinfo, v_entry = download_sources(args.version)
    build_dataset(version, vinfo, v_entry)


if __name__ == "__main__":
    main()
