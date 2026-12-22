<script>
  // The Jurchen side of the comparison: cited characters set beside Khitan large-script forms,
  // drawn from the shared Khitan–Jurchen table, and the four directions Kiyose leaves without a
  // Khitan counterpart.
  import { db } from '../lib/db.svelte.js'
  import { ix, jurchenLink } from '../lib/data.js'
  import { go, link } from '../lib/route.svelte.js'
  import { t } from '../lib/i18n.svelte.js'

  const ready = $derived(db.status === 'ready')
  const pairs = $derived(ready ? ix.jurchenPairs : [])

  /** The four directions as Kiyose writes them: a stem and a suffix, two characters in all. */
  const DIRECTIONS = [
    { gloss: '東', form: 'jule-ši' },
    { gloss: '西', form: 'fuli-ši' },
    { gloss: '南', form: 'fan-ti' },
    { gloss: '北', form: 'uli-ti' },
  ]

  /** @param {MouseEvent} e @param {string} pua */
  function openLarge(e, pua) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    go('large', pua)
  }
</script>

<article class="ui-page jurchen" data-width="narrow">
  <header class="ui-page-head">
    <h1 class="ui-page-title">{t('jurchen.title')}</h1>
    <p class="ui-page-intro">{t('jurchen.lead')}</p>
  </header>

  <section class="ui-section">
    <h2 class="ui-label">{t('jurchen.pairsTitle')}</h2>
    <div class="ui-table-wrap"><table class="ui-table">
      <thead><tr><th>{t('jurchen.gloss')}</th><th>{t('jurchen.khitan')}</th><th>{t('jurchen.jurchen')}</th><th>{t('jurchen.reading')}</th></tr></thead>
      <tbody>
        {#each pairs as item (`${item.pua}:${item.j}`)}
          <tr id={item.pua}>
            <th scope="row" class="gloss">{item.gloss}</th>
            <td>
              {#if item.lw}
                <a class="glyph-link" href={link('large', item.pua)} onclick={e => openLarge(e, item.pua)} title={`U+${item.pua} · #${item.lw}`}>
                  <span class="k-glyph">{item.khitan}</span>
                </a>
              {:else}
                <span class="k-glyph" title={`U+${item.pua}`}>{item.khitan}</span>
              {/if}
              <span class="ui-mono cp">U+{item.pua}</span>
            </td>
            <td>
              <a class="glyph-link" href={jurchenLink(item.j)} target="_blank" rel="noreferrer" title={`U+${item.j} · ${t('app.sites.jurchen')}`}>
                <span class="j-glyph">{item.jurchen}</span>
              </a>
              <span class="ui-mono cp">U+{item.j}</span>
            </td>
            <td class="said">{item.reading}</td>
          </tr>
        {/each}
      </tbody>
    </table></div>
    <p class="ui-hint">
      {t('jurchen.note')}
      <a href="https://www.chikyukotobamura.org/muse/wr_easia_9.html">{t('jurchen.figure')}</a> ·
      <a href="https://jurchen.mkpo.li/khitan" target="_blank" rel="noreferrer">{t('app.sites.jurchen')} ↗</a>
    </p>
  </section>

  <section class="ui-section">
    <h2 class="ui-label">{t('jurchen.directionsTitle')}</h2>
    <p class="ui-prose">{t('jurchen.directionsLead')}</p>
    <ul class="directions">
      {#each DIRECTIONS as item (item.gloss)}
        <li><span class="gloss">{item.gloss}</span><span class="said">{item.form}</span></li>
      {/each}
    </ul>
    <p class="ui-prose">{t('jurchen.directionsNote')}</p>
  </section>

  <section class="ui-section">
    <h2 class="ui-label">{t('jurchen.sources')}</h2>
    <ul class="sources">
      <li><a href="https://www.chikyukotobamura.org/muse/wr_easia_9.html">Kiyose Gizaburō Norifu, 「女真文字」, 地球ことば村, 2022</a></li>
      <li><a href="https://archive.org/details/Khitan-et-Jurchen-languages">Kane, <cite>The Sino-Jurchen Vocabulary of the Bureau of Interpreters</cite>, 1989, pp. 22–23</a></li>
      <li><a href="https://archive.org/download/Khitan-et-Jurchen-languages/%E5%A5%B3%E7%9C%9F%E8%AF%AD%E8%A8%80%E6%96%87%E5%AD%97%E7%A0%94%E7%A9%B6.pdf#page=67">Jin Guangping and Jin Qizong, 《女真語言文字研究》, 1980, pp. 56–58</a></li>
      <li><a href="https://babelstone.co.uk/Khitan/LiuWang2004.html">Liu Fengzhu and Wang Yunlong, 2004, Appendix I (transcribed by Andrew West)</a></li>
    </ul>
  </section>
</article>

<style>
  .jurchen{gap:var(--ui-space-2xl)}
  .gloss{font-family:var(--ui-font-serif);font-size:var(--ui-text-sm);font-weight:normal}
  .glyph-link{display:inline-flex;align-items:center;padding:2px 4px;border-radius:var(--ui-radius-xs);color:inherit;text-decoration:none}
  .glyph-link:hover{background:var(--ui-color-surface-hover)}
  .k-glyph{display:inline-block;inline-size:1.4em;text-align:center;font-family:'BabelStone Khitan Large',serif;font-size:38px;line-height:1.15}
  .j-glyph{font-family:'Alari Xuwasun Jurchen',serif;font-size:38px;line-height:1.15}
  .cp{margin-inline-start:var(--ui-space-2xs);font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted)}
  .ui-table{table-layout:fixed;inline-size:100%}
  .ui-table th{white-space:normal}
  .ui-table th:nth-child(1){inline-size:14%}
  .ui-table th:nth-child(2){inline-size:32%}
  .ui-table th:nth-child(3){inline-size:32%}
  .ui-table th:nth-child(4){inline-size:22%}
  .ui-table td,.ui-table th{padding-block:var(--ui-space-xs);vertical-align:middle}
  .ui-table tr:target{background:var(--ui-color-accent-soft)}
  .directions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--ui-space-xs);margin:0;padding:0;list-style:none;max-inline-size:640px}
  .directions li{display:flex;align-items:baseline;gap:var(--ui-space-2xs);padding-block:var(--ui-space-2xs);border-block-start:1px solid var(--ui-color-border)}
  .sources{display:grid;gap:var(--ui-space-xs);margin:0;padding:0;list-style:none;font-size:var(--ui-text-xs);line-height:1.5;color:var(--ui-color-ink-soft)}
  .sources a{color:inherit;text-underline-offset:2px}
  .ui-hint a{color:inherit;text-underline-offset:2px}
  @media (max-width:900px){.directions{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>
