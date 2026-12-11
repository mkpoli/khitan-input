<script>
  // Shown when the address matches no page of the app.
  import { go, route } from '../lib/route.svelte.js'
  import { t } from '../lib/i18n.svelte.js'

  /** @param {MouseEvent} event */
  function home(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    go('')
  }
</script>

<div class="ui-page" data-width="narrow">
  <header class="ui-page-head">
    <p class="code">404</p>
    <h1 class="ui-page-title">{t('notFound.title')}</h1>
    <p class="ui-page-intro">{t('notFound.intro', { path: route.path })}</p>
  </header>
  <p class="actions">
    <a class="ui-button" data-variant="primary" href="/" onclick={home}>{t('notFound.home')}</a>
  </p>
</div>

<style>
  .code{margin:0 0 var(--ui-space-xs);font-family:var(--ui-font-mono);font-size:var(--ui-text-xs);font-weight:var(--ui-weight-semibold);letter-spacing:.08em;color:var(--ui-color-ink-soft)}
  .actions{margin-top:var(--ui-space-xl)}
  .actions a{text-decoration:none}
</style>
