<template>
  <div class="mc-search" :class="[theme, { compact }]" :style="{ height }">
    <div class="toolbar">
      <input v-model="query" class="search" type="search"
             placeholder="搜索中文名 / English / ID / 标签…" @keydown.esc="query = ''">
      <select v-model="sort" class="ctl">
        <option value="id">按 ID 排序</option>
        <option value="name_zh">按中文名</option>
        <option value="damage">攻击伤害 ↓</option>
        <option value="durability">耐久 ↓</option>
        <option value="fuel">燃料秒数 ↓</option>
        <option value="nutrition">食物营养 ↓</option>
      </select>
      <button class="ctl" type="button" @click="lang = lang === 'zh' ? 'en' : 'zh'">
        {{ lang === 'zh' ? '中 / EN' : 'EN / 中' }}
      </button>
    </div>

    <div class="filters">
      <div class="chips">
        <button v-for="c in categories" :key="c" class="chip" :class="{ on: category === c }"
                type="button" @click="category = c">{{ c }}</button>
      </div>
      <div class="toggles">
        <label><input v-model="flags.enchantable" type="checkbox"> 可附魔</label>
        <label><input v-model="flags.durable" type="checkbox"> 有耐久</label>
        <label><input v-model="flags.stack1" type="checkbox"> 不可堆叠</label>
      </div>
    </div>

    <div class="body">
      <div class="list-pane" @scroll="onScroll">
        <div class="count">找到 {{ filtered.length }} / {{ items.length }} 个物品</div>
        <div class="grid">
          <button v-for="(it, i) in visible" :key="it.id" class="card" :class="{ sel: selected?.id === it.id }"
                  type="button" @click="choose(it)">
            <span class="icon"><img v-if="iconSrc(it)" :src="iconSrc(it)" alt="" loading="lazy"></span>
            <span class="info">
              <b>{{ title(it) }}</b>
              <small>{{ it.id }}</small>
              <span v-if="!compact" class="meta">
                <em v-if="it.max_damage > 0">耐久 {{ it.max_damage }}</em>
                <em v-if="it.attack_damage != null">攻击 {{ it.attack_damage }}</em>
                <em v-if="it.fuel">燃料 {{ it.fuel.burn_time_seconds }}s</em>
              </span>
            </span>
          </button>
        </div>
        <div v-if="visible.length < filtered.length" class="more">
          <button type="button" @click="shown += 120">加载更多（还剩 {{ filtered.length - visible.length }} 个）</button>
        </div>
        <div v-else-if="!filtered.length" class="empty">没有匹配的物品</div>
      </div>

      <aside v-if="selected" class="detail">
        <div class="d-head">
          <span class="icon big"><img v-if="iconSrc(selected)" :src="iconSrc(selected)" alt=""></span>
          <div><b>{{ title(selected) }}</b><small>{{ altTitle(selected) }}</small></div>
          <button class="close" type="button" @click="selected = null">×</button>
        </div>
        <div class="copy-row">
          <button type="button" @click="copy(selected.id)">⧉ {{ selected.id }}</button>
          <button type="button" @click="copy(selected.lang_key)">⧉ lang_key</button>
        </div>
        <div class="sec">属性</div>
        <dl class="props">
          <template v-for="[k, v] in propRows(selected)" :key="k">
            <dt>{{ k }}</dt><dd>{{ v }}</dd>
          </template>
        </dl>
        <div v-if="selected.tags?.length" class="sec">标签</div>
        <div v-if="selected.tags?.length" class="tags">
          <span v-for="t in selected.tags" :key="t">{{ t }}</span>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
  iconBase: { type: String, default: '' }, // 例如 './icons/'，拼接 icon.file 使用
  lang: { type: String, default: 'zh' },
  theme: { type: String, default: 'light' },
  compact: Boolean,
  height: { type: String, default: '680px' }
})
const emit = defineEmits(['select'])

const lang = ref(props.lang)
watch(() => props.lang, v => { lang.value = v })
const query = ref('')
const category = ref('全部')
const sort = ref('id')
const flags = ref({ enchantable: false, durable: false, stack1: false })
const selected = ref(null)
const shown = ref(120)

const categories = computed(() => ['全部', ...new Set(props.items.flatMap(i => i.categories || []))])
const filtered = computed(() => {
  const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const f = flags.value
  let list = props.items.filter(it => {
    if (category.value !== '全部' && !(it.categories || []).includes(category.value)) return false
    if (f.enchantable && !(it.enchantability > 0)) return false
    if (f.durable && !(it.max_damage > 0)) return false
    if (f.stack1 && it.max_stack_size !== 1) return false
    if (terms.length) {
      const hay = [it.name_zh, it.name_en, it.name, it.id, it.lang_key,
        (it.categories || []).join(' '), (it.tags || []).join(' ')].join(' ').toLowerCase()
      if (!terms.every(t => hay.includes(t))) return false
    }
    return true
  })
  const rank = { common: 0, uncommon: 1, rare: 2, epic: 3 }
  const val = {
    id: i => i.name, name_zh: i => i.name_zh || '',
    damage: i => -(i.attack_damage || 0), durability: i => -(i.max_damage || 0),
    fuel: i => -((i.fuel?.burn_time_seconds) || 0), nutrition: i => -(i.food?.nutrition || 0)
  }[sort.value]
  return list.slice().sort((a, b) => val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : a.name.localeCompare(b.name))
})
const visible = computed(() => filtered.value.slice(0, shown.value))
watch([query, category, sort, flags], () => { shown.value = 120 }, { deep: true })

function onScroll(e) {
  const el = e.currentTarget
  if (el.scrollHeight - el.scrollTop - el.clientHeight < 260 && shown.value < filtered.value.length) shown.value += 120
}
function title(it) { return lang.value === 'zh' ? (it.name_zh || it.name_en) : (it.name_en || it.name_zh) }
function altTitle(it) { return lang.value === 'zh' ? it.name_en : it.name_zh }
function iconSrc(it) { return it.icon?.file ? props.iconBase.replace(/\/?$/, '/') + it.icon.file : '' }
function choose(it) { selected.value = it; emit('select', it) }
function copy(text) { navigator.clipboard?.writeText(text) }
function propRows(it) {
  const rows = [['分类', (it.categories || []).join(' · ')], ['最大堆叠', it.max_stack_size],
    ['最大耐久', it.max_damage > 0 ? it.max_damage : '不可损耗'], ['稀有度', it.rarity_zh || it.rarity]]
  if (it.enchantability != null) rows.push(['附魔能力', it.enchantability])
  if (it.attack_damage != null) rows.push(['攻击伤害', it.attack_damage])
  if (it.attack_speed != null) rows.push(['攻击速度', it.attack_speed])
  if (it.armor != null) rows.push(['护甲值', it.armor])
  if (it.food) rows.push(['食物营养 / 饱和度', `${it.food.nutrition} / ${it.food.saturation}`])
  if (it.fuel) rows.push(['燃料燃烧', `${it.fuel.burn_time_seconds} 秒`])
  if (it.compostable) rows.push(['堆肥概率', `${Math.round(it.compostable.chance * 100)}%`])
  if (it.repairable) rows.push(['修复材料', it.repairable])
  return rows.filter(([, v]) => v !== null && v !== undefined && v !== '')
}
</script>

<style scoped>
.mc-search {
  --bg: #f7f4ec; --surface: #fffdf8; --surface-2: #f0ebdf; --border: #e2dac8;
  --text: #2f2d27; --muted: #7a7568; --accent: #5c9e52; --accent-soft: #e6f1e2;
  display: flex; flex-direction: column; background: var(--bg); color: var(--text);
  border: 1px solid var(--border); border-radius: 10px; overflow: hidden;
  font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif;
}
.mc-search.dark {
  --bg: #1e211c; --surface: #272b25; --surface-2: #30352d; --border: #3c4339;
  --text: #e8e6dc; --muted: #9a9e92; --accent: #7dc06e; --accent-soft: #2e3d2b;
}
button, input, select { font: inherit; color: inherit; }
.toolbar, .filters { background: var(--surface); padding: 11px 14px; border-bottom: 1px solid var(--border); }
.toolbar { display: flex; gap: 8px; flex-wrap: wrap; }
.search { flex: 1; min-width: 200px; padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); outline: none; }
.search:focus { border-color: var(--accent); }
.ctl { padding: 8px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); cursor: pointer; }
.filters { display: flex; flex-direction: column; gap: 8px; }
.chips, .toggles { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.chip { padding: 3px 11px; border: 1px solid var(--border); border-radius: 999px; background: var(--bg); font-size: 12px; color: var(--muted); cursor: pointer; }
.chip.on { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 600; }
.toggles label { font-size: 12px; color: var(--muted); display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.toggles input { accent-color: var(--accent); }
.body { flex: 1; display: flex; min-height: 0; }
.list-pane { flex: 1; overflow-y: auto; padding: 10px 14px 20px; }
.count { font-size: 12px; color: var(--muted); margin-bottom: 8px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 8px; }
.compact .grid { grid-template-columns: repeat(auto-fill, minmax(136px, 1fr)); }
.card { display: flex; gap: 9px; align-items: center; padding: 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); text-align: left; cursor: pointer; min-width: 0; }
.card:hover, .card.sel { border-color: var(--accent); background: var(--accent-soft); }
.icon { width: 40px; height: 40px; flex: none; display: grid; place-items: center; background: var(--surface-2); border: 1px solid var(--border); border-radius: 6px; }
.icon img { width: 32px; height: 32px; image-rendering: pixelated; }
.compact .icon, .icon.big { width: 52px; height: 52px; }
.icon.big img { width: 42px; height: 42px; }
.info { min-width: 0; display: flex; flex-direction: column; }
.info b { font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.info small { font-size: 10px; color: var(--muted); font-family: ui-monospace, Consolas, monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.meta { display: flex; gap: 3px; margin-top: 2px; }
.meta em { font-style: normal; font-size: 10px; padding: 0 5px; border-radius: 4px; background: var(--surface-2); color: var(--muted); }
.more { text-align: center; padding: 14px 0; }
.more button { padding: 7px 16px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); cursor: pointer; font-size: 12px; }
.empty { text-align: center; padding: 50px 0; color: var(--muted); }
.detail { width: 300px; flex: none; border-left: 1px solid var(--border); background: var(--surface); padding: 14px; overflow-y: auto; }
.d-head { display: flex; gap: 10px; align-items: center; margin-bottom: 12px; }
.d-head b { display: block; }
.d-head small { color: var(--muted); font-size: 12px; }
.close { margin-left: auto; align-self: flex-start; border: 0; background: none; font-size: 18px; color: var(--muted); cursor: pointer; }
.copy-row { display: flex; gap: 6px; flex-wrap: wrap; }
.copy-row button { font-size: 11px; padding: 4px 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg); cursor: pointer; font-family: ui-monospace, Consolas, monospace; }
.sec { font-size: 11px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; margin: 16px 0 7px; padding-bottom: 4px; border-bottom: 1px solid var(--border); }
.props { display: grid; grid-template-columns: auto 1fr; gap: 5px 12px; font-size: 12px; margin: 0; }
.props dt { color: var(--muted); }
.props dd { margin: 0; text-align: right; word-break: break-word; }
.tags { display: flex; flex-wrap: wrap; gap: 4px; }
.tags span { font-size: 10px; padding: 1px 6px; border-radius: 4px; background: var(--surface-2); color: var(--muted); font-family: ui-monospace, Consolas, monospace; }
@media (max-width: 760px) { .detail { position: absolute; inset: 0; width: auto; z-index: 3; } }
</style>
