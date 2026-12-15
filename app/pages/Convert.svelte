<script>
  // Convert: Khitan Private Use Area text to Unicode and back where a mapping exists.
  // Codes with no counterpart stay in the result and are listed.
  import { analyzeLarge, analyzeSmall, convert, unconverted } from '../lib/convert.js'
  import { KLS_BABELSTONE_RANGE, KLS_ZHZK_RANGE, KSS_BABELSTONE_UNMAPPED } from '../lib/pua-map.js'
  import { route } from '../lib/route.svelte.js'
  import { insert } from '../lib/text.svelte.js'
  import { autofocus, copy, say } from '../lib/ui.svelte.js'
  import { t } from '../lib/i18n.svelte.js'

  function readParams() {
    const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '')
    const saved = typeof history !== 'undefined' && history.state && typeof history.state === 'object' && typeof history.state.convertInput === 'string'
      ? history.state.convertInput
      : ''
    return {
      q: params.get('q') ?? saved,
      script: /** @type {'small' | 'large'} */ (params.get('script') === 'large' ? 'large' : 'small'),
      direction: /** @type {'unicode' | 'babelstone'} */ (params.get('to') === 'babelstone' ? 'babelstone' : 'unicode'),
    }
  }

  const initial = readParams()
  let input = $state(initial.q)
  /** @type {'small' | 'large'} */
  let script = $state(initial.script)
  /** @type {'unicode' | 'babelstone'} */
  let direction = $state(initial.direction)
  let syncedNav = route.nav

  function syncUrl() {
    if (typeof history === 'undefined' || route.page !== 'convert') return
    const nextQ = input.length < 200 ? input : ''
    route.q = nextQ
    const params = new URLSearchParams()
    if (nextQ) params.set('q', nextQ)
    if (script === 'large') params.set('script', 'large')
    if (script === 'small' && direction === 'babelstone') params.set('to', 'babelstone')
    if (route.g) params.set('g', route.g)
    const search = params.toString()
    const state = input.length >= 200 ? { convertInput: input } : null
    history.replaceState(state, '', `/convert${search ? `?${search}` : ''}`)
  }

  function restoreFromUrl() {
    const next = readParams()
    input = next.q
    script = next.script
    direction = next.direction
  }

  $effect(() => {
    if (route.nav !== syncedNav) {
      syncedNav = route.nav
      restoreFromUrl()
    }
  })

  const output = $derived(convert(input, { script, direction }))
  const smallStats = $derived(analyzeSmall(input))
  const largeStats = $derived(analyzeLarge(input))
  const left = $derived(unconverted(output, { script, direction }))

  const isSmallUnicode = $derived(script === 'small' && direction === 'unicode')
  const unmappedSmallCodes = KSS_BABELSTONE_UNMAPPED.map(cp => `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`).join(', ')
  const klsBabelRange = `U+${KLS_BABELSTONE_RANGE[0].toString(16).toUpperCase()}–U+${KLS_BABELSTONE_RANGE[1].toString(16).toUpperCase()}`
  const klsZhzkRange = `U+${KLS_ZHZK_RANGE[0].toString(16).toUpperCase()}–U+${KLS_ZHZK_RANGE[1].toString(16).toUpperCase()}`

  /** @param {import('../lib/convert.js').UnconvertedKind} kind */
  function kindLabel(kind) {
    if (kind === 'no-unicode') return t('convert.kind.noUnicode')
    if (kind === 'no-pua') return t('convert.kind.noPua')
    if (kind === 'babelstone-large') return t('convert.kind.babelstoneLarge')
    if (kind === 'zhzk-large') return t('convert.kind.zhzkLarge')
    return t('convert.kind.unknownPua')
  }
</script>

<div class="ui-page convert" data-width="wide">
  <header class="ui-page-head">
    <h1 class="ui-page-title">{t('nav.convert')}</h1>
    <p class="ui-page-intro">{t('convert.intro')}</p>
  </header>

  <div class="options">
    <div class="option">
      <span class="ui-label">{t('draw.script')}</span>
      <div class="ui-segmented" role="group" aria-label={t('draw.script')}>
        {#each [['small', 'draw.small'], ['large', 'draw.large']] as [key, label] (key)}
          <button type="button" class="ui-chip" aria-pressed={script === key} onclick={() => { script = /** @type {'small' | 'large'} */ (key); syncUrl() }}>{t(label)}</button>
        {/each}
      </div>
    </div>
    {#if script === 'small'}
      <label class="option">
        <span class="ui-label">{t('convert.direction')}</span>
        <span class="ui-select-wrap">
          <select class="ui-select" bind:value={direction} onchange={syncUrl}>
            <option value="unicode">{t('convert.to.unicode')}</option>
            <option value="babelstone">{t('convert.to.babelstone')}</option>
          </select>
        </span>
      </label>
    {/if}
  </div>

  {#if script === 'large'}
    <p class="ui-notice">{t('convert.largeNotice')}</p>
  {/if}

  <label class="field-block">
    <span class="ui-label">{t('convert.input')}</span>
    <textarea class="ui-textarea" class:large-glyph={script === 'large'} data-primary rows="4" spellcheck="false" autocomplete="off"
      placeholder={script === 'small' ? t('convert.placeholderSmall') : t('convert.placeholderLarge')} value={input}
      oninput={(/** @type {Event & { currentTarget: HTMLTextAreaElement }} */ event) => { input = event.currentTarget.value; syncUrl() }} use:autofocus></textarea>
  </label>

  {#if input}
    <section class="result" aria-label={t('convert.output')}>
      <div class="ui-section-head">
        <h2 class="ui-label">{t('convert.output')}</h2>
        <span class="ui-count" role="status">
          {#if script === 'small'}
            {t('convert.statsSmall', { unicode: smallStats.unicode, babelstone: smallStats.babelstone })}
          {:else}
            {t('convert.statsLarge', { babelstone: largeStats.babelstone, zhzk: largeStats.zhzk })}
          {/if}
        </span>
      </div>
      <output class="out" class:kss={isSmallUnicode} class:large-glyph={script === 'large'} lang={isSmallUnicode ? 'zkt' : undefined}>{output}</output>
      <div class="tools">
        <button class="ui-button" data-variant="primary" data-size="sm" type="button" onclick={() => copy(output, t('convert.result'))}>{t('convert.copy')}</button>
        {#if isSmallUnicode}
          <button class="ui-button" data-size="sm" type="button" onclick={() => { insert(output); say(t('convert.addToText')) }}>{t('convert.addToText')}</button>
        {/if}
      </div>
    </section>

    {#if left.length}
      <section class="ui-section" aria-label={t('convert.left')}>
        <div class="ui-section-head">
          <h2 class="ui-label">{t('convert.left')}</h2>
          <span class="ui-count">{left.length}</span>
        </div>
        <ul class="unconverted-list">
          {#each left as item (item.code)}
            <li class="unconverted-item">
              {#if item.kind === 'babelstone-large'}
                <span class="glyph large-glyph" aria-hidden="true">{item.char}</span>
              {:else if item.kind === 'no-pua'}
                <span class="glyph kss" aria-hidden="true">{item.char}</span>
              {/if}
              <span class="ui-mono">{item.code}</span>
              <span class="ui-tag">{kindLabel(item.kind)}</span>
            </li>
          {/each}
        </ul>
        <p class="ui-hint">{script === 'small' ? t('convert.leftHintSmall') : t('convert.leftHintLarge')}</p>
      </section>
    {/if}
  {:else}
    <p class="ui-empty">{t('convert.empty')}</p>
  {/if}

  <section class="ui-section" aria-label={t('convert.unmappedTitle')}>
    <div class="ui-section-head">
      <h2 class="ui-label">{t('convert.unmappedTitle')}</h2>
    </div>
    <div class="ui-table-wrap">
      <table class="ui-table">
        <thead>
          <tr>
            <th>{t('convert.colEncoding')}</th>
            <th>{t('convert.colRange')}</th>
            <th>{t('convert.colUnmapped')}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{t('convert.enc.kssBabelstone')}</td>
            <td class="ui-mono">U+E000–U+E1C4</td>
            <td class="ui-mono">{unmappedSmallCodes}</td>
          </tr>
          <tr>
            <td>{t('convert.enc.klsBabelstone')}</td>
            <td class="ui-mono">{klsBabelRange}</td>
            <td>{t('convert.allUnmapped')}</td>
          </tr>
          <tr>
            <td>{t('convert.enc.klsZhzk')}</td>
            <td class="ui-mono">{klsZhzkRange}</td>
            <td>{t('convert.allUnmapped')}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="ui-hint">{t('convert.source')}</p>
  </section>
</div>

<style>
  .convert{gap:var(--ui-space-xl)}
  .field-block{display:grid;gap:var(--ui-space-xs)}
  .field-block .ui-textarea{font-size:20px;line-height:1.5}
  .options{display:flex;flex-wrap:wrap;align-items:center;gap:var(--ui-space-md) var(--ui-space-2xl)}
  .option{display:flex;align-items:center;gap:var(--ui-space-sm)}
  .ui-segmented{display:flex;gap:var(--ui-space-2xs)}
  .ui-chip[aria-pressed='true']{background:var(--ui-color-accent-soft);color:var(--ui-color-accent-ink);border-color:var(--ui-color-accent)}
  .result{display:grid;gap:var(--ui-space-sm)}
  .out{display:block;min-block-size:64px;padding:var(--ui-space-md) var(--ui-space-lg);border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-md);background:var(--ui-color-surface);overflow-wrap:anywhere;white-space:pre-wrap;font-size:20px;line-height:1.5}
  .out.kss{font-family:'Noto Serif Khitan Small Script',var(--ui-font-sans);font-size:24px;line-height:2.4;padding-block:1.1em}
  .out.large-glyph{font-size:30px;line-height:1.4}
  .tools{display:flex;flex-wrap:wrap;gap:var(--ui-space-xs)}
  .unconverted-list{display:flex;flex-wrap:wrap;gap:var(--ui-space-xs);list-style:none;margin:0;padding:0}
  .unconverted-item{display:inline-flex;align-items:center;gap:var(--ui-space-xs);padding:var(--ui-space-2xs) var(--ui-space-sm);border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-sm);background:var(--ui-color-surface);font-size:var(--ui-text-sm)}
  .glyph{font-size:22px;line-height:1}
  .glyph.kss{font-family:'Noto Serif Khitan Small Script',var(--ui-font-sans)}
</style>
