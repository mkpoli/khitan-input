<script>
  // Attested words: cognates, Chinese loans, rhyme words and forms cited in the running text, the glossary of the 遼史, and words connected with Turkic.
  import { db } from '../lib/db.svelte.js'
  import { TURKIC_PARTS, WORD_BRANCH_KEYS, searchLiaoshi, searchTurkic, searchWords } from '../lib/data.js'
  import { route, setQuery } from '../lib/route.svelte.js'
  import { autofocus } from '../lib/ui.svelte.js'
  import { t } from '../lib/i18n.svelte.js'
  import LiaoshiRow from '../ui/LiaoshiRow.svelte'
  import TurkicRow from '../ui/TurkicRow.svelte'
  import WordRow from '../ui/WordRow.svelte'

  let query = $state(route.q)
  let kind = $state('')
  let branch = $state('')
  let identified = $state(false)
  let part = $state('')
  let limit = $state(100)
  const ready = $derived(db.status === 'ready')
  const hits = $derived(ready ? searchWords(query, kind, kind === 'cognate' ? branch : '') : [])
  const entries = $derived(ready && (kind === 'liaoshi' || (!kind && query.trim())) ? searchLiaoshi(query, kind === 'liaoshi' && identified) : [])
  const turkic = $derived(ready && (kind === 'turkic' || (!kind && query.trim())) ? searchTurkic(query, kind === 'turkic' ? part : '') : [])
  $effect(() => { void query; void kind; void branch; void identified; void part; limit = 100 })
</script>

<div class="ui-page" data-width="wide">
  <header class="ui-page-head">
    <h1 class="ui-page-title">{t('nav.words')}</h1>
    <p class="ui-page-intro">{t('words.intro')}</p>
  </header>
  <input class="ui-input" data-size="lg" data-primary value={query} spellcheck="false" autocomplete="off"
    aria-label={t('words.label')} placeholder={t('words.placeholder')}
    oninput={(/** @type {Event & { currentTarget: HTMLInputElement }} */ event) => { query = event.currentTarget.value; setQuery(query) }} use:autofocus />
  <div class="tools">
    {#each ['', 'paired', 'cognate', 'loan', 'rhyme', 'form', 'liaoshi', 'turkic'] as key (key)}
      <button type="button" class="ui-chip" aria-pressed={kind === key} onclick={() => { kind = key; if (key !== 'cognate') branch = ''; if (key !== 'turkic') part = '' }}>{t(key === 'paired' ? 'words.paired' : key ? `kind.${key}` : 'graphemes.all')}</button>
    {/each}
    <span class="ui-count">{hits.length + entries.length + turkic.length}</span>
  </div>
  {#if kind === 'cognate'}
    <div class="tools branches" role="group" aria-label={t('cog.branch.wordsLabel')}>
      {#each ['', ...WORD_BRANCH_KEYS] as key (key)}
        <button type="button" class="ui-chip" aria-pressed={branch === key} onclick={() => { branch = key }}>{t(key ? `cog.branch.${key}` : 'graphemes.all')}</button>
      {/each}
    </div>
  {/if}
  {#if kind === 'liaoshi'}
    <div class="tools branches" role="group" aria-label={t('liaoshi.identification')}>
      {#each [false, true] as only (only)}
        <button type="button" class="ui-chip" aria-pressed={identified === only} onclick={() => { identified = only }}>{t(only ? 'liaoshi.identified' : 'graphemes.all')}</button>
      {/each}
    </div>
  {/if}
  {#if kind === 'turkic'}
    <div class="tools branches" role="group" aria-label={t('turkic.parts')}>
      {#each ['', ...TURKIC_PARTS] as key (key)}
        <button type="button" class="ui-chip" aria-pressed={part === key} onclick={() => { part = key }}>{t(key ? `turkic.part.${key}` : 'graphemes.all')}</button>
      {/each}
    </div>
  {/if}
  {#if !ready}<p class="ui-empty">{t('common.loading')}</p>
  {:else if !hits.length && !entries.length && !turkic.length}<p class="ui-empty">{t('find.none')}</p>
  {:else}
    {#if entries.length}<ul class="list">{#each entries.slice(0, limit) as e (e.n)}<LiaoshiRow {e} label={!kind} />{/each}</ul>{/if}
    {#if turkic.length}<ul class="list">{#each turkic.slice(0, limit) as w (w.n)}<TurkicRow {w} label={kind !== 'turkic' || !part} />{/each}</ul>{/if}
    {#if hits.length}<ul class="list">{#each hits.slice(0, limit) as w, i (`${w.k}${w.f}${i}`)}<WordRow {w} branch={kind === 'cognate' ? branch : ''} />{/each}</ul>{/if}
    {#if Math.max(hits.length, entries.length, turkic.length) > limit}<button class="ui-button" type="button" onclick={() => { limit += 200 }}>{t('common.more')}</button>{/if}
  {/if}
</div>

<style>
  .tools{display:flex;flex-wrap:wrap;align-items:center;gap:var(--ui-space-2xs)}
  .branches{margin-top:calc(var(--ui-space-2xs) * -1)}
  .ui-chip[aria-pressed='true']{background:var(--ui-color-accent-soft);color:var(--ui-color-accent-ink);border-color:var(--ui-color-accent)}
  .list{display:grid;grid-template-columns:minmax(0,1fr);margin:0;padding:0;list-style:none}
</style>
