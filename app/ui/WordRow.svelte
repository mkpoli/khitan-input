<script>
  // A word in a list: its block, form and meaning, opening onto its evidence.
  import { choose, copy, put } from '../lib/ui.svelte.js'
  import { cognatePreview, DAGGER_SOURCES, inBranch, isLegacyOtake, quotedSpellings, uncoded } from '../lib/data.js'
  import { go, link } from '../lib/route.svelte.js'
  import { t } from '../lib/i18n.svelte.js'
  import Block from './Block.svelte'

  /** @type {{ w: any, branch?: string }} */
  let { w, branch = '' } = $props()
  let open = $state(false)
  let note = $state('')
  const spellings = $derived((w.sp ?? '').split('~').map((/** @type {string} */ s) => s.trim()))
  const scholar = $derived(t(`scholar.${w.src}`))
  const legacy = $derived(isLegacyOtake(w.src))
  const missing = $derived(uncoded(w.sp))
  const large = $derived(w.large ?? [])
  const preview = $derived(cognatePreview(w.rf, branch))

  /** First variant glyph of a large-script entry, for compact inline display. @param {any} r */
  const leadGlyph = r => (r.char ? [...r.char][0] : '')

  /** How many corpus entries share a lemma; only those need their part of speech shown. @param {string} lemma */
  const sameLemma = lemma => w.hc.filter((/** @type {any[]} */ r) => r[0] === lemma).length

  /** @param {MouseEvent} e @param {string} q */
  function openLarge(e, q) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    go('large', q)
  }

  /** Localized label for a cognate language code. @param {string} code @param {boolean} [short] */
  function langLabel(code, short = false) {
    const key = `${short ? 'cog.short' : 'cog.lang'}.${code}`
    const val = t(key)
    return val === key ? code : val
  }
</script>

{#snippet prose(/** @type {string} */ text)}
  {#each quotedSpellings(text) as part, i (i)}{#if part.spelling}<Block spelling={part.spelling} size={18} />{:else}{part.text}{/if}{/each}
{/snippet}

{#snippet noteToggle(/** @type {string} */ id, /** @type {string} */ mark, /** @type {string} */ label)}
  <button class="note-toggle" type="button" aria-expanded={note === id} aria-label={label} title={label} onclick={() => { note = note === id ? '' : id }}>{mark}</button>
{/snippet}

<li class="word">
  <div class="line">
    <span class="blocks">{#each spellings as sp, i (i)}<Block spelling={sp} size={22} />{/each}</span>
    <button class="main" type="button" aria-expanded={open} onclick={() => { open = !open }}>
      <span class="form said">{w.f ?? ''}</span>
      {#if w.h}<span class="han">{w.h}</span>{/if}
      {#if large.length}
        <span class="large-pair" title={t('word.large')}>
          {#each large as item (`${item.r.n}:${item.role}`)}
            <span class="large-pill">
              <span class="large-glyph">{leadGlyph(item.r)}</span>
              {#if item.role !== 'whole'}<span class="role">{t(`large.${item.role}`)}</span>{/if}
            </span>
          {/each}
        </span>
      {/if}
      {#if w.g}<span class="gloss">{w.g}</span>{/if}
      {#if preview.length}
        <span class="cog-preview">
          {#each preview as item (`${item.lang}:${item.head}`)}
            <span class="cog-pill" data-active={inBranch(item.lang, branch) || undefined} title={[langLabel(item.lang), item.text, item.uncertain ? t('cog.uncertain') : ''].filter(Boolean).join(' · ')}>
              <span class="cog-lang">{langLabel(item.lang, true)}</span>
              <span class="said">{item.head}</span>
              {#if item.uncertain}<span class="cog-lang" role="img" aria-label={t('cog.uncertain')}>?</span>{/if}
            </span>
          {/each}
        </span>
      {/if}
      {#if legacy}<span class="edition-badge">{scholar}</span>{/if}
      <span class="kind ui-hint">{t(`kind.${w.k}`)}</span>
    </button>
    {#if w.x}<button class="ui-button" data-size="icon-sm" data-variant="quiet" type="button" aria-label={t('card.add')} title={t('card.add')} onclick={() => put(`${w.x} `)}>+</button>{/if}
  </div>
  {#if open}
    <dl class="more">
      {#if missing.length}
        <dt>{t('card.noCodePoint')}</dt>
        <dd class="missing">
          {#each missing as g (g.id)}
            <button class="ui-button" data-size="sm" type="button" aria-label={[g.id.startsWith('x') ? t('card.noCodePoint') : t('card.number', { id: g.id }), g.v].filter(Boolean).join(' · ')} onclick={() => choose(g.id)}>{g.id.startsWith('x') ? '?' : t('card.number', { id: g.id })}{#if g.v}<span class="said">{g.v}</span>{/if}</button>
          {/each}
        </dd>
      {/if}
      {#if large.length}
        <dt>{t('word.large')}</dt>
        <dd class="large-detail">
          {#each large as item (`${item.r.n}:${item.role}`)}
            <span class="large-item">
              <button class="large-copy large-glyph" type="button" title={t('common.copy')} onclick={() => copy(item.r.char)}>{item.r.char}</button>
              <span class="said">{item.r.r}</span>
              {#if item.role !== 'whole'}<span class="ui-hint">{t(`large.${item.role}`)}</span>{/if}
              <a class="large-ref ui-mono" href={link('large', w.h ?? '')} onclick={e => openLarge(e, w.h ?? '')}>#{item.r.n}</a>
            </span>
          {/each}
          <span class="ui-hint">({t('word.largeSource')})</span>
        </dd>
      {/if}
      {#if w.pos}<dt>{t('word.pos')}</dt><dd>{w.pos}</dd>{/if}
      {#if w.sg}<dt>{t('word.segments')}</dt><dd class="said">{w.sg}</dd>{/if}
      {#if w.sec}<dt>{t('word.section')}</dt><dd>{w.sec}</dd>{/if}
      {#each w.rf ?? [] as [language, text, src, page, status], i (i)}
        <dt title={language}>{langLabel(language)}</dt>
        <dd class="reflex">
          <span class="said">{@render prose(text)}</span>
          {#if status === 'uncertain'}<span class="cog-uncertain">{t('cog.uncertain')}</span>{/if}
          {#if src}<span class="ui-hint">({t(`scholar.${src}`)}{page ? `, p.${page}` : ''})</span>{/if}
          {#if DAGGER_SOURCES.has(src) && text.includes('†')}
            {@render noteToggle(`dagger-${i}`, '†', t('cog.daggerAbout'))}
            {#if note === `dagger-${i}`}<p class="note ui-hint">{t(`cog.dagger.${src}`)}</p>{/if}
          {/if}
        </dd>
      {/each}
      {#if w.hc?.length}
        <dt>{t('word.corpus')}</dt>
        <dd>
          {#each w.hc as [lemma, pos, occurrences, texts, url], i (i)}
            <span class="reflex">
              <a class="said" href={url} target="_blank" rel="noreferrer">{lemma}</a>
              {#if sameLemma(lemma) > 1}<span class="ui-hint" lang="en">{pos}</span>{/if}
              <span>{t('word.corpusCount', { occurrences: occurrences.toLocaleString('en'), texts: texts.toLocaleString('en') })}</span>
              <span class="ui-hint">({t('scholar.gruntov2024')})</span>
              {#if !i}{@render noteToggle('corpus', '?', t('word.corpusAbout'))}{/if}
            </span>
          {/each}
          {#if note === 'corpus'}<p class="note ui-hint">{t('word.corpusNote')}</p>{/if}
        </dd>
      {/if}
      {#each w.uses ?? [] as use, i (i)}<dt>{i ? '' : t('word.uses')}</dt><dd>{use}</dd>{/each}
      {#if w.at?.length}<dt>{t('word.attested')}</dt><dd>{w.at.join(', ')}</dd>{/if}
      {#if w.cf}<dt>Cf.</dt><dd>{@render prose(w.cf)}</dd>{/if}
      <dt>{t('word.source')}</dt><dd>{scholar}{w.p ? `, p.${w.p}` : ''}</dd>
    </dl>
  {/if}
</li>

<style>
  .word{border-bottom:1px solid var(--ui-color-border);padding-block:var(--ui-space-xs)}
  .line{display:flex;align-items:center;gap:var(--ui-space-md)}
  .blocks{display:flex;gap:var(--ui-space-xs);flex:none;min-inline-size:52px;justify-content:center}
  .main{flex:1;min-inline-size:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:var(--ui-space-sm);padding:var(--ui-space-2xs) var(--ui-space-xs);border:0;border-radius:var(--ui-radius-sm);background:none;color:inherit;text-align:start;font:inherit}
  .main:hover{background:var(--ui-color-surface-hover)}
  .form{font-size:var(--ui-text-md)}
  .large-pair{display:inline-flex;flex-wrap:wrap;align-items:baseline;gap:var(--ui-space-xs)}
  .large-pill{display:inline-flex;align-items:baseline;gap:2px;padding:0 var(--ui-space-2xs);border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-xs);background:var(--ui-color-surface-sunken);line-height:1.15}
  .large-pill .large-glyph{font-size:20px;line-height:1.1}
  .role{font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted)}
  .gloss{font-size:var(--ui-text-sm);color:var(--ui-color-ink-soft)}
  .cog-preview{display:inline-flex;flex-wrap:wrap;align-items:baseline;gap:var(--ui-space-2xs)}
  .cog-pill{display:inline-flex;align-items:baseline;gap:3px;padding:0 var(--ui-space-2xs);border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-xs);background:var(--ui-color-surface-sunken);font-size:var(--ui-text-xs);line-height:1.35}
  .cog-pill[data-active='true']{background:var(--ui-color-accent-soft);border-color:var(--ui-color-accent);color:var(--ui-color-accent-ink)}
  .cog-pill[data-active='true'] .cog-lang{color:var(--ui-color-accent-ink)}
  .cog-lang{font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted)}
  .kind{margin-inline-start:auto;font-size:var(--ui-text-2xs)}
  .edition-badge{padding:0 5px;border:1px solid var(--ui-color-border-strong);border-radius:var(--ui-radius-xs);background:var(--ui-color-surface-sunken);color:var(--ui-color-ink-soft);font-size:var(--ui-text-2xs);white-space:nowrap}
  .more{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:2px var(--ui-space-md);margin:var(--ui-space-xs) 0 var(--ui-space-sm) 64px;font-size:var(--ui-text-xs)}
  .more dt{color:var(--ui-color-ink-muted)}
  .more dd{margin:0;overflow-wrap:anywhere}
  .missing{display:flex;flex-wrap:wrap;gap:var(--ui-space-2xs)}
  .reflex{display:flex;flex-wrap:wrap;align-items:baseline;gap:var(--ui-space-2xs)}
  .note-toggle{display:inline-grid;place-items:center;inline-size:24px;block-size:24px;margin-block:-4px;padding:0;border:1px solid var(--ui-color-border);border-radius:50%;background:none;color:var(--ui-color-ink-muted);font:inherit;font-size:var(--ui-text-2xs)}
  .note-toggle:hover,.note-toggle[aria-expanded='true']{background:var(--ui-color-surface-hover);color:inherit}
  .note{flex-basis:100%;margin:0}
  .cog-uncertain{padding:0 4px;border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-xs);font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted)}
  .large-detail{display:flex;flex-wrap:wrap;align-items:center;gap:var(--ui-space-xs) var(--ui-space-sm)}
  .large-item{display:inline-flex;align-items:center;gap:var(--ui-space-2xs)}
  .large-copy{padding:0 var(--ui-space-2xs);border:0;border-radius:var(--ui-radius-xs);background:none;color:inherit;font-size:24px;line-height:1.15}
  .large-copy:hover{background:var(--ui-color-surface-hover)}
  .large-ref{color:var(--ui-color-ink-muted);text-decoration:none;font-size:var(--ui-text-2xs)}
  .large-ref:hover{color:var(--ui-color-accent-ink);text-decoration:underline}
</style>
