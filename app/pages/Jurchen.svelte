<script>
  // The Jurchen side of the comparison: all cited Khitan–Jurchen correspondences from the shared
  // table, the four directions Kiyose leaves without a Khitan counterpart, and what the sources show.
  import { db } from '../lib/db.svelte.js'
  import { ix, jurchenLink } from '../lib/data.js'
  import { go, link } from '../lib/route.svelte.js'
  import { t } from '../lib/i18n.svelte.js'

  const ready = $derived(db.status === 'ready')
  const pairs = $derived(ready ? ix.jurchenPairs : [])
  const nine = $derived(pairs.filter(item => item.items.some(rel => rel.w === 'kiyose')))

  const WORKS = /** @type {Record<string, { label: string, url: string }>} */ ({
    kiyose: { label: 'jurchen.cite.kiyose', url: 'https://www.chikyukotobamura.org/muse/wr_easia_9.html' },
    jinjin1980_p57: { label: 'jurchen.cite.jinjin1980_p57', url: 'https://archive.org/download/Khitan-et-Jurchen-languages/%E5%A5%B3%E7%9C%9F%E8%AF%AD%E8%A8%80%E6%96%87%E5%AD%97%E7%A0%94%E7%A9%B6.pdf#page=68' },
    jinjin1980_p58: { label: 'jurchen.cite.jinjin1980_p58', url: 'https://archive.org/download/Khitan-et-Jurchen-languages/%E5%A5%B3%E7%9C%9F%E8%AF%AD%E8%A8%80%E6%96%87%E5%AD%97%E7%A0%94%E7%A9%B6.pdf#page=69' },
  })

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

<article class="ui-page jurchen" data-width="wide">
  <header class="ui-page-head">
    <h1 class="ui-page-title">{t('jurchen.title')}</h1>
    <p class="ui-page-intro">{t('jurchen.lead')}</p>
  </header>

  <section class="ui-section">
    <h2 class="ui-label">{t('jurchen.pairsTitle')}</h2>
    <div class="ui-table-wrap"><table class="ui-table pairs-table">
      <thead><tr><th>{t('jurchen.gloss')}</th><th>{t('jurchen.khitan')}</th><th>{t('jurchen.jurchen')}</th><th>{t('jurchen.relation')}</th></tr></thead>
      <tbody>
        {#each pairs as item (`${item.pua}:${item.j}`)}
          <tr id={item.pua || `U-${item.j}`}>
            <th scope="row" class="gloss">{item.gloss}</th>
            <td>
              {#if item.khitan}
                <div class="pair-cell">
                  {#if item.lw}
                    <a class="glyph-link" href={link('large', item.pua)} onclick={e => openLarge(e, item.pua)} title={`U+${item.pua} · #${item.lw}`}>
                      <span class="k-glyph">{item.khitan}</span>
                    </a>
                  {:else}
                    <span class="k-glyph" title={`U+${item.pua}`}>{item.khitan}</span>
                  {/if}
                  <span class="pair-meta">
                    <span class="ui-mono cp">U+{item.pua}{#if item.lw} · #{item.lw}{/if}</span>
                    {#if item.khitanReading}<span class="said reading-cell">{item.khitanReading}</span>{/if}
                  </span>
                </div>
              {:else}
                <span class="ui-hint">—</span>
              {/if}
            </td>
            <td>
              <div class="pair-cell">
                <a class="glyph-link" href={jurchenLink(item.j)} target="_blank" rel="noreferrer" title={`U+${item.j} · ${t('app.sites.jurchen')}`}>
                  <span class="j-glyph">{item.jurchen}</span>
                </a>
                <span class="pair-meta">
                  <span class="ui-mono cp">U+{item.j}</span>
                  <span class="said reading-cell">{item.reading}</span>
                </span>
              </div>
            </td>
            <td>
              <ul class="rel-list">
                {#each item.items as rel (`${rel.rel}:${rel.w}`)}
                  <li>
                    <span class="rel-kind">{t(`jurchen.rel.${rel.rel}`)}</span>
                    <a href={WORKS[rel.w].url}>{t(WORKS[rel.w].label)}</a>
                  </li>
                {/each}
              </ul>
            </td>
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
    <h2 class="ui-label">{t('jurchen.nineTitle')}</h2>
    <p class="ui-prose">{t('jurchen.nineLead')}</p>

    <figure class="plate">
      <span class="paper">
        <img src="/figures/kiyose-khitan-nine.png" width="1552" height="280" loading="lazy" decoding="async"
          alt={t('jurchen.nineAlt')} />
      </span>
      <figcaption>{t('jurchen.nineCaption')} <a href="https://www.chikyukotobamura.org/muse/wr_easia_9.html">Kiyose 2022</a></figcaption>
    </figure>

    <ul class="nine">
      {#each nine as item (item.j)}
        <li class="tile">
          <span class="gloss" lang="zh-Hant">{item.gloss}</span>
          <a class="tile-link j-glyph" href={jurchenLink(item.j)} target="_blank" rel="noreferrer" lang="juc" title={`U+${item.j} · ${t('app.sites.jurchen')}`}>{item.jurchen}</a>
          <span class="tile-reading">{item.reading}</span>
        </li>
      {/each}
    </ul>
  </section>

  <section class="ui-section">
    <h2 class="ui-label">{t('jurchen.directionsTitle')}</h2>
    <p class="ui-prose">{t('jurchen.directionsLead')}</p>

    <figure class="plate narrow">
      <span class="paper">
        <img src="/figures/kiyose-directions.png" width="728" height="372" loading="lazy" decoding="async"
          alt={t('jurchen.directionsAlt')} />
      </span>
      <figcaption>{t('jurchen.directionsCaption')} <a href="https://www.chikyukotobamura.org/muse/wr_easia_9.html">Kiyose 2022</a></figcaption>
    </figure>

    <ul class="directions">
      {#each DIRECTIONS as item (item.gloss)}
        <li><span class="gloss">{item.gloss}</span><span class="said">{item.form}</span></li>
      {/each}
    </ul>
    <p class="ui-prose">{t('jurchen.directionsNote')}</p>
  </section>

  <section class="ui-section">
    <h2 class="ui-label">{t('jurchen.showsTitle')}</h2>
    <p class="ui-prose">{t('jurchen.showsKhitan')}</p>
    <p class="ui-prose">{t('jurchen.showsDirections')}</p>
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
  .plate{display:grid;gap:var(--ui-space-xs);margin:0;max-inline-size:100%}
  .plate.narrow{max-inline-size:640px}
  .paper{display:block;padding:var(--ui-space-sm);border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-sm);background:#fff}
  .paper img{display:block;inline-size:100%;block-size:auto}
  .plate figcaption{font-size:var(--ui-text-xs);line-height:1.5;color:var(--ui-color-ink-muted)}
  .plate figcaption a{color:inherit;text-underline-offset:2px}
  .nine{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:var(--ui-space-xs);margin:0;padding:0;list-style:none}
  .tile{display:grid;justify-items:center;gap:1px;padding:var(--ui-space-sm) var(--ui-space-3xs);border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-sm);background:var(--ui-color-surface)}
  .tile-link{padding:0 4px;border-radius:var(--ui-radius-sm);color:inherit;text-decoration:none;font-size:40px;line-height:1.15}
  .tile-link:hover{background:var(--ui-color-surface-hover)}
  .tile-reading{font-family:var(--ui-font-mono);font-size:10px;line-height:1.3;color:var(--ui-color-ink-muted);white-space:nowrap}
  .gloss{font-family:var(--ui-font-serif);font-size:var(--ui-text-sm);font-weight:normal}
  .pair-cell{display:flex;align-items:center;gap:var(--ui-space-xs)}
  .pair-meta{display:grid;gap:1px}
  .glyph-link{display:inline-flex;align-items:center;padding:2px 4px;border-radius:var(--ui-radius-xs);color:inherit;text-decoration:none}
  .glyph-link:hover{background:var(--ui-color-surface-hover)}
  .k-glyph{display:inline-block;inline-size:1.3em;text-align:center;font-family:'BabelStone Khitan Large',serif;font-size:34px;line-height:1.15}
  .j-glyph{font-family:'Alari Xuwasun Jurchen',serif;font-size:34px;line-height:1.15}
  .cp{font-size:var(--ui-text-2xs);color:var(--ui-color-ink-muted);white-space:nowrap}
  .reading-cell{font-size:var(--ui-text-xs);color:var(--ui-color-ink-soft)}
  .rel-list{display:grid;gap:2px;margin:0;padding:0;list-style:none;font-size:var(--ui-text-xs);line-height:1.45}
  .rel-list li{display:flex;flex-wrap:wrap;gap:var(--ui-space-2xs)}
  .rel-kind{color:var(--ui-color-ink-soft)}
  .rel-list a{color:var(--ui-color-ink-muted);text-underline-offset:2px}
  .pairs-table{inline-size:100%}
  .pairs-table td,.pairs-table th{padding-block:var(--ui-space-xs);vertical-align:middle}
  .pairs-table tr:target{background:var(--ui-color-accent-soft)}
  .directions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--ui-space-xs);margin:0;padding:0;list-style:none;max-inline-size:640px}
  .directions li{display:flex;align-items:baseline;gap:var(--ui-space-2xs);padding-block:var(--ui-space-2xs);border-block-start:1px solid var(--ui-color-border)}
  .sources{display:grid;gap:var(--ui-space-xs);margin:0;padding:0;list-style:none;font-size:var(--ui-text-xs);line-height:1.5;color:var(--ui-color-ink-soft)}
  .sources a{color:inherit;text-underline-offset:2px}
  .ui-hint a{color:inherit;text-underline-offset:2px}
  @media (max-width:900px){
    .nine{grid-template-columns:repeat(3,minmax(0,1fr))}
    .directions{grid-template-columns:repeat(2,minmax(0,1fr))}
  }
</style>
