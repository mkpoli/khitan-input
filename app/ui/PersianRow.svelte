<script>
  // A Mongolian or Khitan word recorded in Persian or Arabic script, shown with its Roman transliteration,
  // gloss, optional Chinese counterpart, and volume/manuscript citation.
  import { ix } from '../lib/data.js'
  import { t } from '../lib/i18n.svelte.js'

  /** @type {{ e: any, label?: boolean }} */
  let { e, label = true } = $props()
  let open = $state(false)

  const source = $derived(ix.source.get(e.s))
</script>

<li class="entry">
  <button class="main" type="button" aria-expanded={open} onclick={() => { open = !open }}>
    <span class="orig" dir={e.sc === 'fa' || e.sc === 'ar' ? 'rtl' : 'ltr'} lang={e.sc}>{e.o}</span>
    <span class="roman">{e.r}</span>
    <span class="gloss">{e.g}</span>
    {#if e.h}<span class="pill" lang="zh-Hant">{e.h}</span>{/if}
    {#if label}<span class="kind ui-hint">{t(`persian.corpus.${e.co}`)}</span>{/if}
  </button>
  {#if open}
    <dl class="more">
      <dt>{t('persian.corpus')}</dt>
      <dd>{t(`persian.corpus.${e.co}`)}</dd>
      <dt>{t('persian.citation')}</dt>
      <dd>{e.loc}{#if source?.c}{' · '}<span class="ui-hint">{source.c}</span>{/if}</dd>
      {#if e.cf}
        <dt>{t('persian.khitanCf')}</dt>
        <dd><span class="said">{e.cf}</span></dd>
      {/if}
      {#if e.nt}
        <dt>{t('persian.note')}</dt>
        <dd>{e.nt}</dd>
      {/if}
    </dl>
  {/if}
</li>

<style>
  .entry{min-inline-size:0;border-bottom:1px solid var(--ui-color-border);padding-block:var(--ui-space-xs)}
  .main{inline-size:100%;display:flex;flex-wrap:wrap;align-items:baseline;gap:var(--ui-space-2xs) var(--ui-space-sm);padding:var(--ui-space-2xs) var(--ui-space-xs);border:0;border-radius:var(--ui-radius-sm);background:none;color:inherit;text-align:start;font:inherit}
  .main:hover{background:var(--ui-color-surface-hover)}
  .orig{flex:none;min-inline-size:5.5em;font-size:var(--ui-text-lg);line-height:1.4}
  .roman{flex:none;min-inline-size:9em;font-family:var(--ui-font-mono);font-size:var(--ui-text-xs);color:var(--ui-color-ink)}
  .gloss{min-inline-size:0;flex:1 1 16em;font-size:var(--ui-text-sm);color:var(--ui-color-ink-soft)}
  .pill{display:inline-flex;align-items:center;padding:1px var(--ui-space-xs);border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-xs);background:var(--ui-color-surface-sunken);font-size:var(--ui-text-xs);color:var(--ui-color-ink)}
  .kind{margin-inline-start:auto;font-size:var(--ui-text-2xs)}
  .more{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:var(--ui-space-2xs) var(--ui-space-md);margin:var(--ui-space-xs) var(--ui-space-xs) var(--ui-space-sm);font-size:var(--ui-text-xs)}
  .more dt{color:var(--ui-color-ink-muted)}
  .more dd{margin:0;overflow-wrap:anywhere;line-height:1.5}
</style>
