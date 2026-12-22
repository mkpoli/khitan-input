<script>
  // The large script has no Unicode encoding yet, so its characters stand on Private Use code points.
  import { db } from '../lib/db.svelte.js'
  import { COGNATE_BRANCH_KEYS, hasBranch, inBranch, ix, jurchenForLarge, jurchenLink, largeGlyphs, phoneticTable, reflexHead, smallForHanzi, smallForLarge } from '../lib/data.js'
  import { fold } from '../lib/script.js'
  import { go, link, route } from '../lib/route.svelte.js'
  import { copy } from '../lib/ui.svelte.js'
  import { t } from '../lib/i18n.svelte.js'
  import Block from '../ui/Block.svelte'

  let query = $state(route.q)
  $effect(() => { query = route.q })
  let view = $state('list')
  let onlyCognates = $state(false)
  let branch = $state('')
  const ready = $derived(db.status === 'ready')
  const rows = $derived(!ready ? [] : ix.large.filter(r => {
    if (onlyCognates && !r.cg?.length) return false
    if (onlyCognates && branch && !hasBranch((r.cg ?? []).map((/** @type {any} */ c) => c.l), branch)) return false
    const q = query.trim().toLowerCase()
    if (!q) return true
    const folded = fold(q)
    const jurchen = jurchenForLarge(r).flatMap(p => [p.jurchen, p.j, p.reading, p.gloss])
    const cognates = (r.cg ?? []).flatMap((/** @type {any} */ c) => [c.l, c.t, fold(c.t)])
    const hay = [r.r, r.c, r.m, r.pua, ...jurchen, ...cognates].join(' ').toLowerCase()
    return hay.includes(q) || hay.includes(folded)
  }))
  const table = $derived(ready ? phoneticTable(ix.large) : [])
  const COLS = ['initial', 'final', 'medial']

  /** @param {MouseEvent} e @param {string} word */
  function openWords(e, word) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    go('words', word)
  }

  /** Localized label for a cognate language code. @param {string} code @param {boolean} [short] */
  function langLabel(code, short = false) {
    const key = `${short ? 'cog.short' : 'cog.lang'}.${code}`
    const val = t(key)
    return val === key ? code : val
  }

  /** Full tooltip for a large-script cognate item. @param {any} c */
  function cogTitle(c) {
    const src = `${t(`scholar.${c.s}`)}${c.p ? `, p.${c.p}` : ''}`
    return [langLabel(c.l), c.t, c.st === 'uncertain' ? t('cog.uncertain') : '', src, c.nt].filter(Boolean).join(' · ')
  }
</script>

<div class="ui-page" data-width="wide">
  <header class="ui-page-head">
    <h1 class="ui-page-title">{t('nav.large')}</h1>
    <p class="ui-page-intro">{t('large.intro')}</p>
  </header>
  <div class="tools">
    <div class="ui-segmented" role="group" aria-label={t('large.view')}>
      {#each [['list', 'large.list'], ['table', 'large.table']] as [key, label] (key)}
        <button type="button" class="ui-chip" aria-pressed={view === key} onclick={() => { view = key }}>{t(label)}</button>
      {/each}
    </div>
    {#if view === 'list'}
      <button type="button" class="ui-chip" aria-pressed={onlyCognates} onclick={() => { onlyCognates = !onlyCognates; if (!onlyCognates) branch = '' }}>{t('large.cognatesOnly')}</button>
      <input class="ui-input" data-size="lg" data-primary bind:value={query} spellcheck="false" autocomplete="off" aria-label={t('large.label')} placeholder={t('large.placeholder')} />
      <span class="ui-count">{rows.length}</span>
    {/if}
  </div>
  {#if view === 'list' && onlyCognates}
    <div class="branches" role="group" aria-label={t('cog.branch.label')}>
      {#each ['', ...COGNATE_BRANCH_KEYS] as key (key)}
        <button type="button" class="ui-chip" aria-pressed={branch === key} onclick={() => { branch = key }}>{t(key ? `cog.branch.${key}` : 'graphemes.all')}</button>
      {/each}
    </div>
  {/if}
  {#if view === 'list'}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="ui-table-wrap" tabindex="0" role="region" aria-label={t('nav.large')}><table class="ui-table">
      <thead><tr><th>{t('large.number')}</th><th>{t('large.glyph')}</th><th>{t('large.reconstruction')}</th><th>{t('large.chinese')}</th><th>{t('large.small')}</th><th>{t('large.cognates')}</th><th>{t('large.jurchen')}</th><th>{t('large.meaning')}</th><th>PUA</th></tr></thead>
      <tbody>
        {#each rows as r (r.n)}
          {@const paired = smallForLarge(r)}
          {@const jurchen = jurchenForLarge(r)}
          {@const cognates = r.cg ?? []}
          <tr>
            <td>{r.n}</td>
            <td><button class="glyph large-glyph" type="button" title={t('common.copy')} onclick={() => copy(largeGlyphs(r.pua))}>{largeGlyphs(r.pua)}</button></td>
            <td class="said">{r.r}</td>
            <td>{r.c ?? ''}</td>
            <td>
              {#if paired.length}
                <div class="small-pairs">
                  {#each paired as group (`${group.word}:${group.role}`)}
                    <a class="small-pair" href={link('words', group.word)} onclick={e => openWords(e, group.word)} title={`${group.word} · ${group.words.map(w => w.f).join(', ')}`}>
                      {#if paired.length > 1}<span class="pair-han">{group.word}</span>{/if}
                      <Block spelling={group.words[0].sp.split('~')[0]} size={18} />
                      <span class="said">{group.words[0].f}</span>
                      {#if group.words.length > 1}<span class="ui-hint">+{group.words.length - 1}</span>{/if}
                    </a>
                  {/each}
                </div>
              {/if}
            </td>
            <td>
              {#if cognates.length}
                <div class="cog-list">
                  {#each cognates as c, i (`${c.l}:${i}`)}
                    <span class="cog-item" data-active={inBranch(c.l, onlyCognates ? branch : '') || undefined} title={cogTitle(c)}>
                      <span class="cog-lang">{langLabel(c.l, true)}</span>
                      <span class="said">{reflexHead(c.t)}</span>
                      {#if c.st === 'uncertain'}<span class="cog-uncertain" aria-label={t('cog.uncertain')}>?</span>{/if}
                    </span>
                  {/each}
                </div>
              {/if}
            </td>
            <td>
              {#if jurchen.length}
                <div class="jurchen-pairs">
                  {#each jurchen as pair (pair.j)}
                    <div class="jurchen-pair">
                      <a class="small-pair" href={jurchenLink(pair.j)} target="_blank" rel="noreferrer" title={`U+${pair.j} · ${pair.gloss} · ${t('app.sites.jurchen')}`}>
                        <span class="j-glyph">{pair.jurchen}</span>
                        <span class="said">{pair.reading}</span>
                      </a>
                      <span class="jurchen-rel">{pair.items.map(it => `${t(`jurchen.rel.${it.rel}`)} (${t(`jurchen.cite.${it.w}`)})`).join(' · ')}</span>
                    </div>
                  {/each}
                </div>
              {/if}
            </td>
            <td>{r.m ?? ''}</td>
            <td class="ui-mono">{r.pua}</td>
          </tr>
        {/each}
      </tbody>
    </table></div>
    <p class="ui-hint">{t('large.source')}</p>
  {:else}
    <p class="ui-hint">{t('large.tableNote')}</p>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="ui-table-wrap" tabindex="0" role="region" aria-label={t('large.table')}><table class="ui-table">
      <thead><tr><th>{t('large.word')}</th><th>{t('large.initial')}</th><th>{t('large.final')}</th><th>{t('large.medial')}</th><th>{t('large.small')}</th></tr></thead>
      <tbody>
        {#each table as row (row.word)}
          {@const small = smallForHanzi(row.word)}
          <tr>
            <th>{row.word}</th>
            {#each COLS as role (role)}
              <td>{#each row[role] as r (r.n)}
                <span class="cell"><button class="glyph large-glyph" type="button" title={t('common.copy')} onclick={() => copy(largeGlyphs(r.pua))}>{largeGlyphs(r.pua)}</button><span class="said">{r.r}</span></span>
              {/each}</td>
            {/each}
            <td>
              {#if small.length}
                <a class="small-pair" href={link('words', row.word)} onclick={e => openWords(e, row.word)} title={`${row.word} · ${small.map(w => w.f).join(', ')}`}>
                  <Block spelling={small[0].sp.split('~')[0]} size={18} />
                  <span class="said">{small[0].f}</span>
                  {#if small.length > 1}<span class="ui-hint">+{small.length - 1}</span>{/if}
                </a>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table></div>
    <p class="ui-hint">{t('large.source')}</p>
  {/if}
</div>

<style>
  .tools{display:flex;flex-wrap:wrap;align-items:center;gap:var(--ui-space-sm) var(--ui-space-md)}
  .tools .ui-input{flex:1;min-inline-size:220px}
  .branches{display:flex;flex-wrap:wrap;align-items:center;gap:var(--ui-space-2xs)}
  .ui-segmented{display:flex;gap:var(--ui-space-2xs)}
  .ui-chip[aria-pressed='true']{background:var(--ui-color-accent-soft);color:var(--ui-color-accent-ink);border-color:var(--ui-color-accent)}
  .glyph{padding:0 var(--ui-space-xs);border:0;border-radius:var(--ui-radius-xs);background:none;color:inherit;font-size:30px;line-height:1.2}
  .glyph:hover{background:var(--ui-color-surface-hover)}
  .cell{display:inline-flex;align-items:center;gap:var(--ui-space-2xs);margin-right:var(--ui-space-sm)}
  .small-pairs{display:flex;flex-wrap:wrap;gap:var(--ui-space-xs)}
  .small-pair{display:inline-flex;align-items:center;gap:var(--ui-space-2xs);padding:2px var(--ui-space-xs);border-radius:var(--ui-radius-xs);color:inherit;text-decoration:none;white-space:nowrap}
  .small-pair:hover{background:var(--ui-color-surface-hover)}
  .pair-han{color:var(--ui-color-ink-muted);font-size:var(--ui-text-xs)}
  .cog-list{display:flex;flex-wrap:wrap;gap:3px;min-inline-size:130px;max-inline-size:220px}
  .cog-item{display:inline-flex;align-items:baseline;gap:3px;padding:1px 5px;border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-xs);background:var(--ui-color-surface-sunken);font-size:var(--ui-text-xs);line-height:1.35}
  .cog-item[data-active='true']{background:var(--ui-color-accent-soft);border-color:var(--ui-color-accent);color:var(--ui-color-accent-ink)}
  .cog-item[data-active='true'] .cog-lang{color:var(--ui-color-accent-ink)}
  .cog-lang{font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted)}
  .cog-uncertain{font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted)}
  .jurchen-pairs{display:grid;gap:var(--ui-space-2xs)}
  .jurchen-pair{display:flex;flex-wrap:wrap;align-items:center;gap:var(--ui-space-2xs)}
  .jurchen-rel{font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted)}
  .j-glyph{font-family:'Alari Xuwasun Jurchen',serif;font-size:24px;line-height:1.1}
</style>
