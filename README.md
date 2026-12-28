# Minecraft 全物品数据集与开源数据源调研（Java 26.4.1）

> 采集日期：2026-12-28 ｜ 最新正式版：**Java Edition 26.4.1（Deep Freeze，2026-12-17）**，协议 779，数据包 129.0；基岩版最新 26.63 / 1.26.63.1。
> 本目录已直接生成可投入使用的**中英文对照 + 详细属性**全物品数据集，无需再二次整理。

---

## 一、这次直接给你产出的数据文件

| 文件 | 内容 | 用途 |
| --- | --- | --- |
| `minecraft-items-26.4.1.json` | **1686 个物品**完整结构化数据：中英文名、翻译键、分类、堆叠上限、耐久、稀有度、附魔能力、攻击伤害/攻速、护甲/韧性、装备槽、食物营养与饱和度、熔岩/燃料燃烧秒数、堆肥概率、工具挖掘规则、修复材料、物品标签、图标路径与远程 URL、以及 **70 种原版默认数据组件原始值** | 网页主数据源、AI 知识库 / RAG、插件配置校验 |
| `minecraft-items-26.4.1.csv` | 同一份数据的 27 列扁平表（UTF-8 BOM，Excel 可直接打开） | Excel / 数据分析 / 快速筛选 |
| `minecraft-lang-en-zh-26.4.1.json` | Mojang 官方 `en_us.json` + `zh_cn.json` 全量对照（**8805 条**，含 `item.minecraft.*` 807 条、`block.minecraft.*` 2000 条、`entity.minecraft.*` 220 条、附魔 44 条、状态效果 41 条） | 网页 i18n（Vue I18n 可直接喂 `en_us` / `zh_cn`）、AI 翻译对照 |
| `icons.zip` | 原版物品材质贴图 **1247 张 PNG**，按 `icons/item/*.png`、`icons/block/*.png` 等原版目录结构存放，约 417 KB | 解压后作网页图标；数据里的 `icon.file` 即解压后相对路径 |
| `update_dataset.py` | 一键重采集与合并脚本（自动读 Mojang 版本清单取最新正式版，支持 `--version 26.3` 指定版本） | 版本更新时重新生成全部数据 |

**质量校验结果**：1686 / 1686 有中文名（100%，来自 Mojang 官方 `zh_cn.json`）；1685 / 1686 有图标（仅 `air` 无图标，其中 61 个为特殊模型物品的近似代表贴图并标有 `icon.approximate: true`）；44 种食物、347 种燃料、84 种可损耗耐久物品、77 种可附魔物品；CSV 行数、图标引用完整性均已校验通过。

---

## 二、联网调研到的开源项目 / 数据源清单

### 1. 首选核心组合（本次生成就基于它）

| 来源 | 地址 | 覆盖与特点 | 许可证 / 注意 |
| --- | --- | --- | --- |
| **Mojang 官方版本清单 + 客户端 jar + 资源 CDN** | https://piston-meta.mojang.com/mc/game/version_manifest_v2.json<br>版本 JSON → `downloads.client`、`assetIndex` → https://resources.download.minecraft.net/ | 最权威。`latest.release` 实时给出最新正式版；客户端 jar 内含 `assets/minecraft/lang/en_us.json`、物品定义 `assets/minecraft/items/*.json`、模型与贴图；资源 CDN 按 SHA1 提供 **官方 `zh_cn.json`**（144 种语言）。 | 受 Minecraft EULA 约束；不可把 Mojang 资产当作自有版权再分发，建议仅在自己的服务/站点按 EULA 使用。 |
| **misode/mcmeta** | https://github.com/misode/mcmeta<br>版本标签如 `26.4.1-summary`、`26.4.1-data`、`26.4.1-registries`、`26.4.1-assets`、`26.4.1-atlas` | 由原版服务端 `--reports` 与官方数据生成器自动产出的版本化 JSON 仓库，逐版本打 tag，更新极快（26.4.1 当日即有）。本次用到的关键文件：<br>• `26.4.1-summary/item_components/data.min.json` → 1686 个物品的默认组件（堆叠、耐久、食物、工具速度、攻击/护甲属性、装备槽、燃料引用、修复材料等）<br>• `26.4.1-summary/blocks/data.json` → 方块属性与状态<br>• `26.4.1-summary/data/tag/item/data.json` → 241 个物品标签<br>• `26.4.1-data/data/minecraft/context_*_provider/` → 燃料时间、速度、堆肥概率的真实数值<br>• `26.4.1-assets/assets/minecraft/textures/` → 官方贴图 | 非官方项目，数据归 Mojang；仓库 README 有免责声明。JSON 可直接 raw 链接访问，无需鉴权。 |

> 本次采集的关键直链示例：
> - `https://raw.githubusercontent.com/misode/mcmeta/26.4.1-summary/item_components/data.min.json`
> - `https://raw.githubusercontent.com/misode/mcmeta/26.4.1-summary/blocks/data.json`
> - `https://raw.githubusercontent.com/misode/mcmeta/26.4.1-assets/assets/minecraft/textures/item/apple.png`
> - `https://raw.githubusercontent.com/misode/mcmeta/26.4.1-summary/version.json`

### 2. 开发生态 / 跨版本数据（适合程序调用）

| 项目 | 地址 | 覆盖与特点 | 适配情况 |
| --- | --- | --- | --- |
| **PrismarineJS/minecraft-data** | https://github.com/PrismarineJS/minecraft-data<br>npm: https://www.npmjs.com/package/minecraft-data | 最流行的 Minecraft 多版本数据模块（周下载 15 万+），MIT。含 `items.json`、`blocks.json`、`foods.json`、`recipes.json`、`language.json`、`enchantments.json`、`entities.json`、`protocol.json` 等；有 Node/Python/Rust/Go/Crystal 多语言封装。 | **注意时效**：截至 2026-12-28，master 的 PC 最新目录只到 **1.21.11**；**26.4 数据仍在未合并的 PR #1358**（https://github.com/PrismarineJS/minecraft-data/pull/1358），且 `language.json` 只有英文，中文需另配。做协议/机器人/跨版本兼容很香，做最新网页物品表建议以 mcmeta 为主。 |
| **PrismarineJS/minecraft-data-generator** | https://github.com/PrismarineJS/minecraft-data-generator | 从客户端/服务端提取上述数据的生成器，26.4 支持见 PR #100。 | 想自建自动化数据流水线可参考。 |
| **misode/mcmeta 的 `registries` / `atlas` 分支** | `26.4.1-registries/<registry>/data.json`、`26.4.1-atlas/all/data.min.json` | 全量注册表 ID 与图集 UV 映射，适合做 3D/图集渲染。 | 与上面的 summary 同源，按需取。 |
| **Terila Data Extractor** | https://github.com/melikeymen/terila-data-extractor | 目标 26.4（协议 778，数据包 129.0），提取几乎全部注册表、数据包文件、配方、战利品表、142 种语言、协议表。Gradle 一键跑。 | 需要完整引擎级数据/搭建自己的数据库时可考虑。 |
| **RosegoldMC/minecraft-data.cr** | https://github.com/RosegoldMC/minecraft-data.cr | 自带 `26.4` 精简 schema（`items.json` 含 id/stackSize/maxDurability/enchantCategories），含从 jar 生成的脚本。 | 想看轻量 26.4 数据 schema 的参考。 |
| **Datapack Codex - Every item** | https://elkonia.com/datapack_codex/vanilla-items.html | 26.4 版本 1686 个物品的默认组件汇总网页，可作为人工核对基准。 | 与本次生成的 1686 完全一致，互相印证。 |

### 3. 中英文对照 / 术语与翻译（AI 友好）

| 项目 | 地址 | 覆盖与特点 | 许可证 |
| --- | --- | --- | --- |
| **Mojang 官方 `zh_cn.json` / `en_us.json`** | 本文已打包为 `minecraft-lang-en-zh-26.4.1.json` | 唯一与游戏内显示 100% 一致的官方译名，覆盖物品/方块/实体/魔咒/效果/提示文本全量 8805 键。 | Mojang 资产，按 EULA 使用 |
| **CFPAOrg/Glossary** | https://github.com/CFPAOrg/Glossary | 我的世界中英术语库：`terms-v1.tsv` 主表 + 生物群系/附魔/效果/颜色/生物/技术 6 张分表 + `STYLE.md` 翻译风格规范（带 `@scope` 注释）+ 每日版本差异 `Vanilla/diffs/`。**特别适合给 LLM 做术语约束与校对上下文**。 | 见仓库（Other）；训练/商用注意授权 |
| **CFPAOrg/Mod-Language-Package 词典（CFPATools/i18n-dict）** | https://github.com/CFPATools/i18n-dict | 模组简中词典，每周发布 `Dict.json` / `Dict-Mini.json` / `Dict-Sqlite.db`（90 万+ 词条），支持英文原文 ↔ 多版本译名查询。 | 词典 CC BY-NC-SA 4.0；代码 MIT |
| **RuanhoR/mcIdList** | https://github.com/RuanhoR/mcIdList | **同时覆盖 Java/基岩**，15 类 ID × `zh/en/ko/ja` 四语，提供静态 `./data` 与在线 API（见 `docs/api.md`）。 | MIT |
| **Light-Beacon/Minecraft-ZH-Translation-Sheet** | https://github.com/Light-Beacon/Minecraft-ZH-Translation-Sheet<br>JSON: https://light-beacon.github.io/Minecraft-ZH-Translation-Sheet/translations.json | 简中译名标准化字典。 | 查看仓库 |
| **toxicity188/all-minecraft-language** | https://github.com/toxicity188/all-minecraft-language/blob/main/zh_cn.json | 各版本 `zh_cn.json` 汇总（较老，约 1.21 时期，只作历史对照）。 | 查看仓库 |
| **HuoHuas001/ItemJson** | https://github.com/HuoHuas001/ItemJson<br>CDN: https://huohuas001.github.io/ItemJson/Item.json | **基岩版**物品 ID → 中文名 + 材质路径对应表，中文社区常用。 | 查看仓库 |
| **ProjectXero/命令助手ID表生成器** | https://gitee.com/projectxero/caidlist | 基岩版 ID 表 +  standardize 译名表 + 在线查询 API，支持 JE/BE 译名差异比对。 | 查看仓库 |

### 4. 在线查询 API（快速查单条，不必下载整包）

| 服务 | 地址示例 | 说明 |
| --- | --- | --- |
| **EndlessPixel 翻译 API** | `https://www.endlesspixel.cn/api/mclang/items?id=item.minecraft.apple`<br>`https://www.endlesspixel.cn/api/mclang/blocks` | 返回物品/方块/实体中文译名（源自官方 `zh_cn.json`，当前示例数据为 26.2）。已实测可用。 |
| **nalo26/Minecraft-Wiki-Data** | `https://mcdata.nalo.dev/item/diamond_sword`<br>`https://mcdata.nalo.dev/block/cobblestone` | 从 Wiki 抓取的 JSON API，含硬度、爆炸抗性、发光度、可燃性、堆叠、Wiki 图标地址，支持 `search?hardness__gt=...` 条件筛选。已实测可用；标注为 pre-release，部分字段为 null。 |
| **JHVIW/MineCatalog** | `https://raw.githubusercontent.com/JHVIW/MineCatalog/main/minecraft-items.json` | 每日自动更新，含物品 ID、堆叠大小、损坏值、Base64 图标（源自 mcutils.com），MIT。 |
| **中文 Wiki API / MCP** | https://zh.minecraft.wiki/api.php<br>https://github.com/Yinxe/mcwiki-mcp<br>https://github.com/rice-awa/minecraft-wiki-fetch-api | 掉落表、配方、历史、百科正文的权威来源；后两者提供 MCP Server，可直接接入 AI 客户端。注意：本次实测该 Wiki API 对常见 UA 返回 403（Cloudflare），程序化调用需使用合规的程序 UA 或自建镜像，别高频抓取。 |

### 5. 基岩版（Bedrock）专项数据

你的服务器是 Java/基岩互通，如果后续还需要**基岩版**物品 ID 对照，优先看这几个：

| 项目 | 地址 | 说明 |
| --- | --- | --- |
| **mc-zuri/bedrock-data** | https://github.com/mc-zuri/bedrock-data | 按 BDS 精确构建号归档 `items.json.gz`、`blocks.json.gz`、`language.json.gz`、`recipes.json.gz`、`enchantments.json.gz` 等，含 JSON Schema，并供给 minecraft-data 基岩数据。已更新到 1.26.x。 |
| **mc-zuri/bedrock-data-generator** | https://github.com/mc-zuri/bedrock-data-generator | 将上述数据转换成 `minecraft-data` 的 `data/bedrock/<version>/*.json`。 |
| **EndstoneMC/bedrock-data** | https://github.com/EndstoneMC/bedrock-data | 已整理成可直接读的 `items.json`、`creative_items.json`、`blocks.json`、`recipes.json` 等，标注 r26_u6 / 1.26.63.1。 |
| **stirante/minecraft-item-db** | https://github.com/stirante/minecraft-item-db | Bedrock `items.json` + `blocks.json`，含 `maxDurability`、`damage`、`armor`、`nutrition`、`fuelDuration`、`maxStackSize`、`tags`、`langKey`、`langName`、`minimumVersion`，字段非常贴近物品总览表。 |

### 6. 贴图 / 资源浏览器

| 项目 | 地址 | 说明 |
| --- | --- | --- |
| **InventivetalentDev/minecraft-assets** | https://github.com/InventivetalentDev/minecraft-assets | 按版本分支存放原版全部资源文件。 |
| **mcasset.cloud** | https://mcasset.cloud/ | 网页版资源浏览器，可按版本浏览/下载贴图与模型。 |
| **mcmeta `assets` / `atlas` 分支** | `https://raw.githubusercontent.com/misode/mcmeta/26.4.1-assets/...` | 本次图标 URL 即指向这里，稳定、按版本冻结、可直接外链。 |

---

## 三、推荐搭配方案

### 做网页（如你的 BlockJournal / 物品总览站）
1. **主数据**：`minecraft-items-26.4.1.json`（`name_zh` / `name_en` 做双语展示，`categories`、`tags` 做筛选，`icon.file` 配 `icons.zip` 解压目录；想省事直接用 `icon.url` 外链 mcmeta）。
2. **i18n**：`minecraft-lang-en-zh-26.4.1.json` 里的 `en_us` 和 `zh_cn` 直接作为 Vue I18n 语言包，覆盖"药水效果/附魔/提示文本"等物品变体译名。
3. **更新**：版本更新后跑一次 `python update_dataset.py`，替换静态 JSON + 图标即可，前端零改动。
4. **方块 3D / 掉落 / 配方扩展**：再从 `26.4.1-summary/blocks/data.json`、`26.4.1-data/data/minecraft/recipe/*.json`、`loot_table/*.json` 取对应子集。

```ts
// Vue 3 / Vite 示例
import items from './minecraft-items-26.4.1.json'
const list = items.items.filter(i => i.categories.includes('食物'))
// i.name_zh, i.name_en, i.food?.nutrition, i.icon?.file
```

### 给 AI 使用（知识库 / Agent / MCP）
1. **结构化事实**：把 `minecraft-items-26.4.1.json` 的精简字段（去掉 `components` 原始大对象）做成每条 1 行的 Markdown/JSONL 事实卡，或直接作为 RAG 文档；`meta` 里写明版本号，避免 AI 用过时数值回答。
2. **术语一致性**：配合 `CFPAOrg/Glossary` 的 `terms-v1.tsv` + `STYLE.md` 作为术语表与风格约束；物品名称以官方 `zh_cn.json` 为准。
3. **百科正文**：需要"获取方式、历史、冷知识"时接中文 Wiki MCP（如 `Yinxe/mcwiki-mcp`），不要试图把所有正文塞进静态 JSON。
4. **重要口径说明**（建议写进 AI 系统提示词）：
   - 本数据集是 **Java 版 26.4.1 原版默认物品类型**（1686 种），数值为物品默认组件值，不含玩家/插件自定义附魔、NBT 或属性覆盖；
   - 药水、药箭、附魔书、染色旗帜/皮革、烟花、成书、地图、刷怪蛋的**具体变体名与效果**需结合 `minecraft-lang-en-zh-26.4.1.json` 与对应 NBT/注册表，不能把基础物品当成全部变体；
   - 基岩版 ID 与数值不完全等同 Java 版，双端互通场景要明确标注版本。

---

## 四、字段字典（`minecraft-items-*.json`）

`meta`：版本、发行日期、data_version、protocol_version、data_pack_version、生成时间、物品总数、中文覆盖率、图标数、各源直链。

`items[]` 每条字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` / `name` | string | `minecraft:diamond_sword` / `diamond_sword` |
| `name_en` / `name_zh` | string | 官方英文 / 简体中文名 |
| `lang_key` | string | 语言键，如 `item.minecraft.diamond_sword`、`block.minecraft.oak_log` |
| `categories` | string[] | 自动归类：食物 / 武器 / 工具 / 盔甲·装备 / 燃料 / 方块 / 刷怪蛋 / 材料·其他（可多标签） |
| `is_block` | bool | 是否为可放置方块对应的物品 |
| `max_stack_size` | int | 最大堆叠数，默认 64 |
| `max_damage` | int | 最大耐久，0 表示不可损耗 |
| `rarity` / `rarity_zh` | string | common / uncommon / rare / epic 及中文 |
| `enchantability` | int \| null | 附魔能力（来自 `minecraft:enchantable`） |
| `attack_damage` / `attack_speed` | float \| null | 主手基础攻击伤害 / 攻击速度修正（来自属性修饰器） |
| `armor` / `armor_toughness` | float \| null | 护甲值 / 护甲韧性（装备槽属性） |
| `equipment_slot` / `equipment_slot_zh` | string \| null | head / chest / legs / feet |
| `food` | object \| null | `{nutrition, saturation, saturation_ratio}` |
| `consumable` | object \| null | `{consume_seconds, animation, sound}` |
| `fuel` | object \| null | `{burn_time_ticks, burn_time_seconds, speed_multiplier}`（普通熔炉口径，已解析原版 provider，如煤炭 1600 tick = 80 秒） |
| `compostable` | object \| null | `{layers, chance}`（堆肥成功概率，如苹果 0.65、小麦种子 0.30） |
| `tool` | object \| null | `{damage_per_block, rules:[{blocks, speed, correct_for_drops}]}` |
| `weapon` | object \| null | `{item_damage_per_attack}` |
| `repairable` | string \| null | 可修复材料（支持 `#minecraft:*` 标签） |
| `use_remainder` / `entity_data` | string \| null | 使用后返还物品（如药水→玻璃瓶）/ 关联实体 ID（刷怪蛋、船、矿车） |
| `tags` | string[] | 所属原版物品标签（如 `#minecraft:swords`） |
| `icon` | object \| null | `{texture, file, url, approximate?}`，`file` 对应 `icons.zip` 解压后的相对路径 |
| `components` | object | 该物品**全部原版默认数据组件原始 JSON**（1.20.5+ 组件体系，70 种组件类型），需要更细属性时直接用它 |

---

## 五、更新与复现

```bash
# 联网抓取 Mojang 最新正式版并重建全部产物
python update_dataset.py

# 指定版本（例如你的 Leaf 26.3 服务器对应版本）
python update_dataset.py --version 26.3

# 使用 raw/ 中已下载的文件离线重建（改了解析逻辑后快速验证）
python update_dataset.py --offline
```

脚本只依赖 Python 标准库；中间下载原件放在 `raw/`（客户端 jar、官方语言包、mcmeta 原始 JSON、provider 定义），不会混进最终产物。

---

## 六、注意事项与许可

1. **Java 26.4.1 与 26.4 的物品数据一致**：26.4.1 是 Deep Freeze 的修复补丁，数据包版本同为 129.0；mcmeta 已为 26.4.1 完整打 tag，所以本数据集是真正最新且完整的。
2. **PrismarineJS/minecraft-data 的 26.4 尚未合并进 master**（PR #1358 仍 open），现在直接 `npm install minecraft-data` 拿不到 26.x 物品数据，别被旧教程误导。
3. **这是原版 Java 版物品类型数据**，不含模组物品；模组中文名可用 `CFPATools/i18n-dict` 词典补充。
4. **材质与语言文本版权归 Mojang Studios**，遵循 Minecraft EULA；`mcmeta`、`minecraft-data` 等是社区非官方项目，各自代码/数据许可见其仓库，商用或公开发布前请核对许可要求；`CFPATools/i18n-dict` 词典为 CC BY-NC-SA 4.0。
5. 61 个使用 `minecraft:special` / 动态模型（旗帜、箱子、潜影盒、头颅等）的物品，其图标是原版材质中的近似代表贴图，已在 `icon.approximate` 标注；若网页要 100% 还原这些物品的 3D 外观，需要按原版 item definition 做特殊模型渲染（可参考 `mcmeta` 的 `atlas` 分支或 `misode.github.io` 的实现）。

---

## 七、查询组件与网页（`viewer/`）

一份数据，三种用法；`mc-item-search.js` 已内联 1686 条精简属性 + 1247 张图标，**零依赖、无构建、双击 `index.html` 即可离线使用**。

| 文件 | 用途 |
| --- | --- |
| `viewer/index.html` | 独立查询网页，也可直接作为 iframe 源；页头「嵌入代码」可一键复制 |
| `viewer/mc-item-search.js` | 自包含 Web Component `<mc-item-search>`（约 1.6 MB，含全部数据与图标） |
| `viewer/McItemSearch.vue` | Vue 3 单文件组件，可接入已有 Vue 项目 |
| `viewer/widget.template.js` + `viewer/build.py` | 组件源码与打包脚本；更新数据集后运行 `python viewer/build.py` 重新生成 |

### 1. 独立网页 / iframe 嵌入

```
双击打开 viewer/index.html
iframe: <iframe src="viewer/index.html?embed=1" style="width:100%;height:680px;border:0"></iframe>
```

URL 参数可预设状态：`?embed=1&lang=zh&category=武器&query=钻石&theme=dark&compact=1`。

### 2. 一行脚本嵌入任意网页

```html
<script src="./mc-item-search.js"></script>
<mc-item-search lang="zh"></mc-item-search>
<script>
  document.querySelector('mc-item-search').addEventListener('mc-item-select', e => {
    console.log(e.detail.item); // 选中物品的完整精简对象
  });
</script>
```

属性：`lang="zh|en"`、`category="武器"`、`query="钻石"`、`theme="light|dark"`、`compact`、`embed`。
方法：`el.search('钻石')`、`el.select(item)`、`el.getSelected()`。事件：`mc-item-select`（冒泡，`detail.item`）。

功能：中英文/ID/标签实时搜索、分类与属性筛选、多字段排序、详情面板（附魔/耐久/伤害/燃料/堆肥/标签）、一键复制 ID 与语言键、滚动分批加载、`/` 快捷键聚焦。Shadow DOM 样式隔离，支持通过 `--mc-*` CSS 变量改主题。

### 3. Vue 3 项目集成

```vue
<script setup>
import McItemSearch from './viewer/McItemSearch.vue'
import items from './minecraft-items-26.4.1.json'
</script>
<template>
  <McItemSearch :items="items.items" icon-base="./" @select="item => console.log(item)" />
</template>
```

`iconBase` 指向 `icons/` 的父目录（组件按 `iconBase + icon.file` 拼图标路径）。

### 4. 数据更新联动

```bash
python update_dataset.py        # 重新采集最新正式版 JSON / CSV / lang / icons
python viewer/build.py          # 重新打包 mc-item-search.js（前端零改动）
```

---

## 八、同质项目与原创性说明（2026-12-28 调研）

**结论：品类不是原创，数据不是原创，`viewer/` 代码是独立实现但功能同质。**

| 层面 | 判定 | 说明 |
| --- | --- | --- |
| 「Minecraft 物品查询网页」 | 早有同类，非首创 | 搜索 + 分类 + 筛选 + 属性详情是这类工具的通用功能范式 |
| 数据集 | 原料全部来自上游 | 物品/组件/标签取自 Mojang 官方与 `misode/mcmeta`；中文名取自官方 `zh_cn.json`；贴图为 Mojang 原版材质 |
| 本仓库自建部分 | 加工流水线原创 | `update_dataset.py` 的采集合并、8 类自动归类、燃料/堆肥 provider 解析、27 列 CSV 扁平化、双语 lang 打包 |
| `viewer/` 组件与网页 | 从零独立实现，无代码抄袭 | Web Component、Vue SFC、Shadow DOM、图标内联打包脚本均为本仓库新写，未引用下列项目代码 |

### 已知同类项目

| 项目 | 地址 | 与本项目关系 |
| --- | --- | --- |
| **Datapack Codex - Every item** | https://elkonia.com/datapack_codex/vanilla-items.html | 同为 Java 26.4 的 1686 物品默认组件汇总网页；本仓库数据采集时以其作人工核对基准 |
| **L3-N0X/minecraft-item-list** | https://github.com/L3-N0X/minecraft-item-list | 交互式物品查询 + 高级筛选 + schema 校验编辑器，已支持 26.4（MIT） |
| **JoakimThorsen/MCPropertyEncyclopedia** | https://JoakimThorsen.github.io/MCPropertyEncyclopedia | 按属性查看/筛选/排序方块、实体与物品，长期维护 |
| **codenius/MinecraftItemsIndex** | https://github.com/codenius/MinecraftItemsIndex | 物品 ID / 堆叠等属性查询站（GPL-3.0） |
| **JEI-web** | https://github.com/MicIsHere/jei-web | 物品浏览 + 配方查询与合成规划（MPL-2.0），仅设计灵感来自 JEI |
| **MCID** | https://www.minebbs.com/threads/mcid-minecraft.25928/ | 中文基岩版物品 ID 查询站 |

### 本仓库的差异点（实现取舍，非品类创新）

- **单文件自包含**：`mc-item-search.js` 内联 1686 条精简属性 + 1247 张图标 base64，`file://` 双击、iframe、外站嵌入均离线可用，无需附图目录或后端；
- **双形态交付**：零依赖 Web Component（Shadow DOM 隔离）+ Vue 3 SFC；
- **中文优先**：直接使用 Mojang 官方 `zh_cn.json` 译名，附 `lang_key` 一键复制。

### 许可口径

Mojang 的材质与语言文本版权归 Mojang Studios，按 Minecraft EULA 使用，不可当作自有版权再分发；上表各开源项目的代码许可独立，如需借鉴其代码须遵守各自 LICENSE。若后续要拉开差异，优先扩展配方、掉落表或方块 3D 预览，而非继续堆叠同类查询功能。
