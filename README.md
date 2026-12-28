# Minecraft 全物品总览（生存向）

Java Edition 26.4.1（Deep Freeze）全物品结构化数据集，配套离线查询网页、可嵌入组件与 Vue 3 组件。

- **1686** 个原版物品，官方 `zh_cn.json` 中文名覆盖率 100%
- **1247** 张原版材质贴图，已内联进组件，离线可用
- **27** 列 CSV + **70** 种原版默认数据组件原始值
- 协议 779 · 数据包 129.0 · 数据版本 5141

![查询页预览：搜索「钻石」并查看钻石剑属性](viewer/preview.png)

---

## 核心功能

| 能力         | 说明                                                                                                                               |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| 即时检索     | 中文名、英文名、物品 ID、语言键、原版标签多词组合搜索，`/` 快捷键聚焦                                                              |
| 筛选与排序   | 8 类自动分类；可附魔 / 有耐久 / 不可堆叠 / 近似图标筛选；按 ID、名称、伤害、耐久、燃料、营养、稀有度排序                           |
| 属性详情     | 堆叠、耐久、稀有度、附魔能力、攻击伤害与攻速、护甲与韧性、装备槽、食物、燃料、堆肥、工具规则、修复材料、标签；一键复制 ID 与语言键 |
| 双语与主题   | 中 / EN 切换，浅色 / 深色主题，紧凑布局                                                                                            |
| 三种交付形态 | 独立网页、iframe、零依赖 Web Component、Vue 3 单文件组件                                                                           |
| 离线自包含   | `mc-item-search.js`（约 1.6 MB）内联全部数据与图标，无需后端、构建或附图目录                                                       |

## 快速开始

### 1. 独立网页 / iframe

直接打开 `viewer/index.html`，或嵌入现有页面：

```html
<iframe
  src="viewer/index.html?embed=1"
  style="width:100%;height:680px;border:0;border-radius:10px"
></iframe>
```

URL 参数可预设状态：`?embed=1&lang=zh&category=武器&query=钻石&theme=dark&compact=1`。

### 2. 一行脚本嵌入任意网页

```html
<script src="./mc-item-search.js"></script>
<mc-item-search lang="zh"></mc-item-search>
<script>
  document
    .querySelector('mc-item-search')
    .addEventListener('mc-item-select', e => console.log(e.detail.item))
</script>
```

| 接口     | 说明                                                                                          |
| -------- | --------------------------------------------------------------------------------------------- |
| 属性     | `lang="zh\|en"`、`category="武器"`、`query="钻石"`、`theme="light\|dark"`、`compact`、`embed` |
| 方法     | `search(q)`、`select(item)`、`getSelected()`                                                  |
| 事件     | `mc-item-select`（冒泡，`detail.item` 为选中物品对象）                                        |
| 样式变量 | `--mc-bg`、`--mc-surface`、`--mc-border`、`--mc-text`、`--mc-accent` 等                       |

### 3. Vue 3 项目集成

```vue
<script setup>
import McItemSearch from './viewer/McItemSearch.vue'
import items from './minecraft-items-26.4.1.json'
</script>
<template>
  <McItemSearch
    :items="items.items"
    icon-base="./"
    @select="item => console.log(item)"
  />
</template>
```

`icon-base` 指向 `icons/` 的父目录，组件按 `iconBase + icon.file` 解析贴图。

---

## 数据字段（`minecraft-items-*.json`）

顶层 `meta` 包含版本、发行日期、`data_version`、`protocol_version`、`data_pack_version`、生成时间、物品总数、中文覆盖率、图标数与数据源链接。`items[]` 字段如下：

| 字段                                           | 类型                   | 说明                                                                                   |
| ---------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------- |
| `id` / `name`                                  | string                 | `minecraft:diamond_sword` / `diamond_sword`                                            |
| `name_en` / `name_zh` / `lang_key`             | string                 | 官方英文名、简体中文名、语言键                                                         |
| `categories` / `is_block`                      | string[] / bool        | 食物、武器、工具、盔甲·装备、燃料、方块、刷怪蛋、材料/其他（可多标签）；是否为方块物品 |
| `max_stack_size` / `max_damage`                | int                    | 最大堆叠数 / 最大耐久（0 表示不可损耗）                                                |
| `rarity` / `rarity_zh`                         | string                 | `common` / `uncommon` / `rare` / `epic` 及中文                                         |
| `enchantability`                               | int \| null            | 附魔能力                                                                               |
| `attack_damage` / `attack_speed`               | float \| null          | 主手攻击伤害 / 攻速修正                                                                |
| `armor` / `armor_toughness` / `equipment_slot` | float / string \| null | 护甲值、护甲韧性、装备槽                                                               |
| `food` / `consumable`                          | object \| null         | `{nutrition, saturation, saturation_ratio}` / `{consume_seconds, animation, sound}`    |
| `fuel`                                         | object \| null         | `{burn_time_ticks, burn_time_seconds, speed_multiplier}`，普通熔炉口径                 |
| `compostable`                                  | object \| null         | `{layers, chance}`                                                                     |
| `tool` / `weapon`                              | object \| null         | 挖掘规则与每次挖掘损耗 / 每次攻击损耗                                                  |
| `repairable` / `use_remainder` / `entity_data` | string \| null         | 修复材料 / 使用后返还物品 / 关联实体 ID                                                |
| `tags`                                         | string[]               | 所属原版物品标签，如 `#minecraft:swords`                                               |
| `icon`                                         | object \| null         | `{texture, file, url, approximate?}`，`file` 对应 `icons.zip` 解压后路径               |
| `components`                                   | object                 | 该物品全部原版默认数据组件原始 JSON（70 种组件类型）                                   |

数据口径：Java 版 26.4.1 原版默认物品类型，数值为默认组件值，不含模组物品或自定义附魔/NBT 覆盖。药水、附魔书、染色旗帜、烟花、刷怪蛋等具体变体需结合 `minecraft-lang-en-zh-26.4.1.json` 与对应 NBT/注册表。61 个动态模型物品使用近似代表贴图并标记 `icon.approximate: true`。

---

## 更新与复现

```bash
# 抓取 Mojang 最新正式版并重建 JSON / CSV / lang / icons
python update_dataset.py

# 指定版本
python update_dataset.py --version 26.3

# 使用 raw/ 中的原件离线重建
python update_dataset.py --offline

# 数据集更新后重新打包自包含组件（前端零改动）
python viewer/build.py
```

中间下载原件保存在 `raw/`，不混入最终产物。

---

## 数据来源与参考

| 来源                                                                                                                                   | 用途                                                  | 许可 / 说明                    |
| -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------ |
| [Mojang 版本清单与资源 CDN](https://piston-meta.mojang.com/mc/game/version_manifest_v2.json)                                           | 客户端 jar、官方 `en_us.json`、`zh_cn.json`、原版贴图 | Minecraft EULA                 |
| [misode/mcmeta](https://github.com/misode/mcmeta)                                                                                      | 物品默认组件、方块属性、物品标签、数值 provider、材质 | 社区非官方项目，数据归 Mojang  |
| [PrismarineJS/minecraft-data](https://github.com/PrismarineJS/minecraft-data)                                                          | 多版本协议与跨版本兼容（26.x 支持见 PR #1358）        | MIT                            |
| [CFPAOrg/Glossary](https://github.com/CFPAOrg/Glossary)                                                                                | 中英术语表与翻译风格规范                              | 见仓库                         |
| [CFPATools/i18n-dict](https://github.com/CFPATools/i18n-dict)                                                                          | 模组简中词典                                          | 词典 CC BY-NC-SA 4.0，代码 MIT |
| [RuanhoR/mcIdList](https://github.com/RuanhoR/mcIdList)                                                                                | Java / 基岩版多语 ID 对照                             | MIT                            |
| [中文 Minecraft Wiki API](https://zh.minecraft.wiki/api.php)                                                                           | 配方、掉落、历史等百科正文                            | 程序化调用需合规 UA            |
| [mc-zuri/bedrock-data](https://github.com/mc-zuri/bedrock-data)、[EndstoneMC/bedrock-data](https://github.com/EndstoneMC/bedrock-data) | 基岩版数据对照                                        | 见各仓库                       |
| [mcasset.cloud](https://mcasset.cloud/)、[InventivetalentDev/minecraft-assets](https://github.com/InventivetalentDev/minecraft-assets) | 原版贴图与模型浏览                                    | 见各仓库                       |

---

## 同类项目与归属说明

本仓库并非该品类的首创：数据采集自 Mojang 与 `misode/mcmeta`，查询/筛选/详情属通用功能范式；`viewer/` 的组件代码从零独立实现，未引用下列项目代码。本仓库的自建部分为 `update_dataset.py` 采集合并流水线、自动分类、provider 数值解析与 CSV/lang 打包；差异点在于单文件内联全部数据及图标、零依赖离线嵌入、Web Component 与 Vue 3 双形态、官方简中译名优先。

| 项目                                 | 地址                                                   | 定位                                             |
| ------------------------------------ | ------------------------------------------------------ | ------------------------------------------------ |
| Datapack Codex - Every item          | https://elkonia.com/datapack_codex/vanilla-items.html  | Java 26.4 原版默认组件汇总网页，用作人工核对基准 |
| L3-N0X/minecraft-item-list           | https://github.com/L3-N0X/minecraft-item-list          | 交互式物品查询、高级筛选与 schema 编辑器（MIT）  |
| JoakimThorsen/MCPropertyEncyclopedia | https://JoakimThorsen.github.io/MCPropertyEncyclopedia | 按属性筛选与排序方块、实体和物品                 |
| codenius/MinecraftItemsIndex         | https://github.com/codenius/MinecraftItemsIndex        | 物品 ID 与堆叠等属性查询站（GPL-3.0）            |
| JEI-web                              | https://github.com/MicIsHere/jei-web                   | 物品浏览、配方查询与合成规划（MPL-2.0）          |
| MCID                                 | https://www.minebbs.com/threads/mcid-minecraft.25928/  | 中文基岩版物品 ID 查询站                         |

**许可**：材质、语言文本与游戏数据版权归 Mojang Studios，遵循 Minecraft EULA，不可作为自有版权再分发。上表及数据来源中第三方项目的代码与数据许可各自独立，商用或再分发前请核对对应 LICENSE。
