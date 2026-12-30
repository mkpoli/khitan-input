<script>
  // A Khitan word connected with Turkic: what each scholar says of it, then the Turkic word in other Turkic languages.
  import { ix, turkicDisputed } from '../lib/data.js'
  import { i18n, t } from '../lib/i18n.svelte.js'
  import Block from './Block.svelte'

  /** @type {{ w: any, label?: boolean }} */
  let { w, label = true } = $props()
  let open = $state(false)
  let noteOpen = $state(false)

  const LOCALE_ORDER = ['en', 'zh-Hant', 'zh-Hans', 'ja', 'ko']
  /** @type {Record<string, string>} */
  const TAGS = { Chv: 'cv', Tur: 'tr', Uig: 'ug', Uzb: 'uz', Kaz: 'kk', Yak: 'sah' }
  const LANGUAGES = ['OT', 'OUy', 'Kar', 'Chv', 'Tur', 'Uig', 'Uzb', 'Kaz', 'Yak']
  /** @type {Record<string, { name: string, licence: string, url: string }>} */
  const LICENCES = {
    wiktionary_turkic: { name: 'Wiktionary', licence: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
    savelyev2020: { name: 'Savelyev & Robbeets 2020', licence: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  }

  /** A meaning or remark in the page's language. @param {string[]} texts */
  const local = texts => texts[LOCALE_ORDER.indexOf(i18n.locale)] ?? texts[0]
  const spellings = $derived((w.sp ?? '').split('~').map((/** @type {string} */ s) => s.split('/').map(x => x.trim()).filter(Boolean)).filter((/** @type {string[]} */ s) => s.length))
  const disputed = $derived(turkicDisputed(w))
  const forms = $derived(w.fm ?? [])
  const sources = $derived(Object.keys(LICENCES).filter(id => forms.some((/** @type {any} */ f) => f.s === id)))
  const languages = $derived(LANGUAGES.filter(l => forms.some((/** @type {any} */ f) => f.l === l)))

  /** Where the source shows the set the forms were taken from. @param {string} id */
  function setLink(id) {
    const first = forms.find((/** @type {any} */ f) => f.s === id)
    return id === 'wiktionary_turkic' ? `https://en.wiktionary.org/w/index.php?oldid=${first.rev}` : ix.source.get(id)?.url
  }
</script>

<li class="entry">
  <button class="main" type="button" aria-expanded={open} onclick={() => { open = !open }}>
    {#if spellings.length}<span class="blocks">{#each spellings[0] as sp, i (i)}<Block spelling={sp} size={22} />{/each}</span>{/if}
    {#if w.f}<span class="said">{w.f}</span>{/if}
    {#if w.h}<span class="hanzi" lang="zh-Hant">{w.h}</span>{/if}
    <span class="gloss">{local(w.g)}</span>
    <span class="pill"><span class="part">{t('turkic.short')}</span><span class="said">{w.t}</span></span>
    {#if disputed}<span class="tag">{t('turkic.disputed')}</span>{/if}
    {#if label}<span class="kind ui-hint">{t(`turkic.part.${w.k}`)}</span>{/if}
  </button>
  {#if open}
    <div class="more">
      <h3 class="ui-label">{t('turkic.scholars')}</h3>
      {#if spellings.length > 1}<p class="blocks">{#each spellings as words, k (k)}{#if k}<span class="part">~</span>{/if}{#each words as sp, i (i)}<Block spelling={sp} size={22} />{/each}{/each}</p>{/if}
      <ul class="claims">
        {#each w.by as c, i (i)}
          <li>
            <span class="view">{t(`turkic.view.${c.v}`)}</span>
            {#if c.t}<span class="said">{c.t}</span>{/if}
            {#if c.c}<span class="tag">{t(`turkic.certainty.${c.c}`)}</span>{/if}
            <span class="ui-hint">({t(`scholar.${c.s}`)}, p.{c.p}{c.af ? `; ${t('turkic.after', { work: c.af })}` : ''})</span>
            {#if c.nt}<span class="note">{local(c.nt)}</span>{/if}
          </li>
        {/each}
      </ul>
      {#if forms.length}
        <h3 class="ui-label">{t('turkic.forms')} <button class="note-toggle" type="button" aria-expanded={noteOpen} aria-label={t('turkic.formsAbout')} title={t('turkic.formsAbout')} onclick={() => { noteOpen = !noteOpen }}>?</button></h3>
        {#if noteOpen}<p class="ui-hint">{t('turkic.formsNote')}</p>{/if}
        <div class="scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">{t('turkic.language')}</th>
                {#each sources as id (id)}<th scope="col"><a href={setLink(id)} target="_blank" rel="noreferrer">{LICENCES[id].name}{id === 'wiktionary_turkic' ? ` ${forms.find((/** @type {any} */ f) => f.s === id).e}` : ''}</a> <a class="licence" href={LICENCES[id].url} target="_blank" rel="noreferrer license">{LICENCES[id].licence}</a></th>{/each}
              </tr>
            </thead>
            <tbody>
              {#each languages as l (l)}
                <tr>
                  <th scope="row">{t(`cog.lang.${l}`)}</th>
                  {#each sources as id (id)}
                    <td>
                      {#each forms.filter((/** @type {any} */ f) => f.l === l && f.s === id) as f, i (i)}
                        <span class="form"><bdi class="said" lang={id === 'wiktionary_turkic' ? TAGS[l] : undefined}>{f.f}</bdi>{#if f.g}<span class="ui-hint">‘{local(f.g)}’</span>{/if}{#if f.nt}<span class="ui-hint">({local(f.nt)})</span>{/if}</span>
                      {/each}
                    </td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </div>
  {/if}
</li>

<style>
  .entry{min-inline-size:0;border-bottom:1px solid var(--ui-color-border);padding-block:var(--ui-space-xs)}
  .main{inline-size:100%;display:flex;flex-wrap:wrap;align-items:center;gap:var(--ui-space-2xs) var(--ui-space-sm);padding:var(--ui-space-2xs) var(--ui-space-xs);border:0;border-radius:var(--ui-radius-sm);background:none;color:inherit;text-align:start;font:inherit}
  .main:hover{background:var(--ui-color-surface-hover)}
  .blocks{display:inline-flex;align-items:center;gap:var(--ui-space-xs);margin:0}
  .hanzi{font-size:var(--ui-text-md)}
  .gloss{font-size:var(--ui-text-sm);color:var(--ui-color-ink-soft)}
  .pill{display:inline-flex;align-items:baseline;gap:var(--ui-space-2xs);padding:2px var(--ui-space-2xs);border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-xs);background:var(--ui-color-surface-sunken);font-size:var(--ui-text-xs)}
  .part{font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted)}
  .tag{padding:0 4px;border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-xs);font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted)}
  .kind{margin-inline-start:auto;font-size:var(--ui-text-2xs)}
  .more{display:grid;gap:var(--ui-space-xs);margin:var(--ui-space-xs) var(--ui-space-xs) var(--ui-space-sm);font-size:var(--ui-text-xs)}
  .more h3{margin:var(--ui-space-2xs) 0 0}
  .more p{margin:0}
  .claims{display:grid;gap:var(--ui-space-2xs);margin:0;padding:0;list-style:none}
  .claims li{display:flex;flex-wrap:wrap;align-items:baseline;gap:var(--ui-space-2xs) var(--ui-space-xs)}
  .note{color:var(--ui-color-ink-soft)}
  .note-toggle{display:inline-grid;place-items:center;inline-size:24px;block-size:24px;margin-block:-4px;padding:0;border:1px solid var(--ui-color-border);border-radius:50%;background:none;color:var(--ui-color-ink-muted);font:inherit;font-size:var(--ui-text-2xs)}
  .note-toggle:hover,.note-toggle[aria-expanded='true']{background:var(--ui-color-surface-hover);color:inherit}
  .scroll{overflow-x:auto;scrollbar-width:thin;scrollbar-color:var(--ui-color-border) transparent}
  table{border-collapse:collapse;font-size:var(--ui-text-xs)}
  th,td{padding:var(--ui-space-2xs) var(--ui-space-md) var(--ui-space-2xs) 0;border-bottom:1px solid var(--ui-color-border);text-align:start;vertical-align:baseline;font-weight:inherit}
  tbody th{color:var(--ui-color-ink-muted);white-space:nowrap}
  thead a{color:inherit}
  .licence{white-space:nowrap;color:var(--ui-color-ink-muted);font-size:var(--ui-text-2xs)}
  .form .ui-hint{margin-inline-start:var(--ui-space-2xs)}
  .form + .form::before{content:', '}
</style>
