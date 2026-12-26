<script>
  // An entry of the 遼史 glossary: what the book says, how the 1606 print differs, and what scholars identify it with.
  import { t } from '../lib/i18n.svelte.js'
  import Block from './Block.svelte'

  /** @type {{ e: any, label?: boolean }} */
  let { e, label = true } = $props()
  let open = $state(false)

  const identifications = $derived(e.id ?? [])
  /** The spellings given, `~` between alternatives, each as its written words, `/` between words. @param {string} [sp] */
  const split = sp => (sp ?? '').split('~').map(s => s.split('/').map(w => w.trim()).filter(Boolean)).filter(s => s.length)

  /** One pill per word of the entry, with the first spelling given for it and whether the scholar shown doubts it. */
  const pills = $derived([...new Set(identifications.map((/** @type {any} */ i) => i.w))].map(word => {
    const of = identifications.filter((/** @type {any} */ i) => i.w === word)
    const best = of.find((/** @type {any} */ i) => i.sp && !i.st) ?? of.find((/** @type {any} */ i) => i.sp) ?? of[0]
    return { word, spelling: split(best.sp)[0] ?? [], reading: best.r ?? '', uncertain: best.st === 'uncertain' }
  }))

  /** Scholars who give the same spelling for a word share one line. @type {{ word: string, sp: string, by: any[] }[]} */
  const groups = $derived(identifications.reduce((/** @type {{ word: string, sp: string, by: any[] }[]} */ list, /** @type {any} */ i) => {
    const sp = i.sp ?? ''
    const group = list.find(g => g.word === i.w && g.sp === sp)
    if (group) group.by.push(i)
    else list.push({ word: i.w, sp, by: [i] })
    return list
  }, []))
</script>

<li class="entry">
  <button class="main" type="button" aria-expanded={open} onclick={() => { open = !open }}>
    <span class="head" lang="zh-Hant">{e.h}</span>
    <span class="gloss" lang="zh-Hant">{e.g}</span>
    {#each pills as p (p.word)}
      <span class="pill" title={[t('liaoshi.identification'), p.word, p.reading, p.uncertain ? t('cog.uncertain') : ''].filter(Boolean).join(' · ')}>
        {#if p.word !== e.h}<span class="part" lang="zh-Hant">{p.word}</span>{/if}
        {#each p.spelling as sp, i (i)}<Block spelling={sp} size={18} />{:else}<span class="said">{p.reading || t('liaoshi.identified')}</span>{/each}
        {#if p.uncertain}<span class="part" role="img" aria-label={t('cog.uncertain')}>?</span>{/if}
      </span>
    {/each}
    {#if label}<span class="kind ui-hint">{t('kind.liaoshi')}</span>{/if}
  </button>
  {#if open}
    <dl class="more">
      <dt>{t('liaoshi.ming')}</dt>
      <dd><span lang="zh-Hant">『遼史』卷116，{e.sec}</span> <span class="ui-hint">{t('liaoshi.leaf', { leaf: e.a })}</span><p class="text" lang="zh-Hant">{e.g}</p></dd>
      {#if e.nt}<dt>{t('liaoshi.note')}</dt><dd lang="zh-Hant">{e.nt}</dd>{/if}
      <dt>{t('liaoshi.print1606')}</dt>
      <dd>
        <span class="ui-hint">{t('liaoshi.leaf', { leaf: e.b })}</span>
        {#each e.vr ?? [] as v, i (i)}
          <span class="variant"><span lang="zh-Hant">{v.a}</span> → <span lang="zh-Hant">{v.b}</span>{#if v.st}<span class="uncertain">{t('cog.uncertain')}</span>{/if}</span>
        {/each}
      </dd>
      {#each groups as g, n (`${g.word}:${g.sp}`)}
        <dt>{n ? '' : t('liaoshi.identification')}</dt>
        <dd class="identified">
          <span lang="zh-Hant">{g.word}</span>
          {#each split(g.sp) as words, k (k)}{#if k}<span class="part">~</span>{/if}{#each words as sp, j (j)}<Block spelling={sp} size={22} />{/each}{/each}
          <span class="by">
            {#each g.by as i, k (k)}
              <span>{#if i.r}<span class="said">{i.r}</span> {/if}{#if i.st}<span class="uncertain">{t('cog.uncertain')}</span> {/if}<span class="ui-hint">({t(`scholar.${i.s}`)}, p.{i.p})</span></span>
            {/each}
          </span>
        </dd>
      {/each}
    </dl>
  {/if}
</li>

<style>
  .entry :global([lang='zh-Hant']){font-family:'Plangothic Liaoshi',var(--ui-font-sans)}
  .entry{min-inline-size:0;border-bottom:1px solid var(--ui-color-border);padding-block:var(--ui-space-xs)}
  .main{inline-size:100%;display:flex;flex-wrap:wrap;align-items:center;gap:var(--ui-space-2xs) var(--ui-space-sm);padding:var(--ui-space-2xs) var(--ui-space-xs);border:0;border-radius:var(--ui-radius-sm);background:none;color:inherit;text-align:start;font:inherit}
  .main:hover{background:var(--ui-color-surface-hover)}
  .head{flex:none;min-inline-size:6em;font-size:var(--ui-text-md)}
  .gloss{min-inline-size:0;max-inline-size:min(32em,100%);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--ui-text-sm);color:var(--ui-color-ink-soft)}
  .pill{display:inline-flex;align-items:center;gap:var(--ui-space-2xs);padding:2px var(--ui-space-2xs);border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-xs);background:var(--ui-color-surface-sunken);font-size:var(--ui-text-xs)}
  .part{font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted)}
  .kind{margin-inline-start:auto;font-size:var(--ui-text-2xs)}
  .more{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:var(--ui-space-2xs) var(--ui-space-md);margin:var(--ui-space-xs) var(--ui-space-xs) var(--ui-space-sm);font-size:var(--ui-text-xs)}
  .more dt{color:var(--ui-color-ink-muted)}
  .more dd{margin:0;overflow-wrap:anywhere}
  .text{margin:0;font-size:var(--ui-text-sm)}
  .variant{display:inline-block;margin-inline-start:var(--ui-space-sm)}
  .identified{display:flex;flex-wrap:wrap;align-items:center;gap:var(--ui-space-xs)}
  .by > span{display:inline-flex;align-items:baseline;gap:var(--ui-space-2xs)}
  .by{display:flex;flex-wrap:wrap;gap:var(--ui-space-2xs) var(--ui-space-sm)}
  .uncertain{padding:0 4px;border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-xs);font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted)}
  .variant .uncertain{margin-inline-start:var(--ui-space-2xs)}
</style>
