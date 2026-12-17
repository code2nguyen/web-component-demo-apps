<script>
  import { page } from '$app/state'
  import { goto, beforeNavigate } from '$app/navigation'
  import { untrack } from 'svelte'
  import { html } from 'lit'
  import { api, events } from '#lib/client.js'
  import { plants, presses } from '#lib/press.js'
  import Proof from '#lib/Proof.svelte'
  import Trace from '#lib/Trace.svelte'
  import '#lib/register.js'
  const routes = {
    holds: 'Holds',
    proof: 'Proof',
    trace: 'Trace',
    inbox: 'Inbox',
    settings: 'Settings',
    account: 'Account',
  }
  let screen = $derived(page.params.screen || 'holds'),
    url = $derived(page.url)
  let user = $state(),
    data = $state.raw(),
    queue = $state.raw(),
    loading = $state(false),
    problem = $state(''),
    flash = $state(''),
    problemCode = $state(0),
    working = $state(false)
  let email = $state(''),
    password = $state(''),
    q = $state(''),
    press = $state(''),
    num = $state(1),
    stamp = $state(0),
    seq = 0
  let prepareForm = $state(false),
    drawer = $state(false),
    draftError = $state(''),
    draft = $state(blank()),
    readings = $state(),
    chart = $state(true),
    confirm = $state(),
    leave = $state(''),
    undo = $state(),
    pending = Promise.resolve()
  let dirty = $derived(screen === 'settings' && user && chart !== user.chart)
  beforeNavigate((e) => {
    if (dirty && user && e.to) {
      e.cancel()
      leave = e.to.url.href
      confirm.show()
    }
  })
  function showError(e) {
    if (e.status === 401 && screen !== 'login') {
      if (drawer && user)
        sessionStorage.setItem(
          'holdDraft',
          JSON.stringify({ owner: user.email, draft, readings: readings?.entries || [] }),
        )
      queue = null
      user = null
      sessionStorage.setItem('returnTo', url.pathname + url.search)
      goto('/login?expired=1')
      return
    }
    problem = e.message === 'Failed to fetch' ? 'Press desk offline. Try again.' : e.message
    problemCode = e.status || 503
  }
  let showLoader = $state(false)
  $effect(() => {
    if (!loading) {
      showLoader = false
      return
    }
    if (!queue) {
      showLoader = true
      return
    }
    // Avoid flashing a loading cue on a refresh that completes within a few frames.
    const timer = setTimeout(() => (showLoader = true), 120)
    return () => clearTimeout(timer)
  })
  async function load(reset = false) {
    const ticket = ++seq
    problem = ''
    problemCode = 0
    loading = true
    if (reset && !['holds', 'account'].includes(screen)) {
      prewarm = false
      queue = null
      nextQuery = undefined
    }
    if (reset) {
      data = null
      flash = ''
      undo = null
      if (drawer) draft = blank()
      drawer = false
      if (screen !== 'account' && screen !== 'holds') prepareForm = false
    }
    try {
      if (!page.params.screen) {
        await goto('/login', { replaceState: true })
        return
      }
      if (screen === 'login') {
        queue = null
        if (url.searchParams.has('expired')) problem = 'Session expired. Sign in again.'
        return
      }
      const me = user || (await api('me'))
      if (ticket !== seq) return
      user = me
      chart = user.chart
      const params = url.searchParams
      let path = ''
      if (screen === 'holds') {
        q = params.get('q') || ''
        press = params.get('press') || ''
        num = Number(params.get('page') || 1)
        path = 'holds?' + params
        const restore = sessionStorage.getItem('holdDraft')
        if (restore) {
          sessionStorage.removeItem('holdDraft')
          const saved = JSON.parse(restore)
          if (saved.owner === user.email) {
            draft = { ...saved.draft, entries: saved.readings }
            drawer = true
            draftError = 'Review your draft before saving.'
          }
        }
      } else if (['proof', 'trace'].includes(screen)) path = 'detail?' + params
      else if (screen === 'inbox') path = 'inbox'
      else if (!(screen in routes)) {
        problem = 'Page not found.'
        problemCode = 404
        return
      }
      if (path) {
        const pendingPage = nextQuery
        nextQuery = undefined
        const result = await (pendingPage?.path === path ? pendingPage.result : api(path))
        if (ticket === seq) {
          if (screen === 'holds') {
            if (JSON.stringify(queue) !== JSON.stringify(result)) queue = result
          } else data = result
          stamp++
        }
      }
    } catch (e) {
      if (ticket === seq) showError(e)
    } finally {
      if (ticket === seq) loading = false
    }
  }
  let menuUsed = $state(false),
    side = $state(),
    width = $state(window.innerWidth)
  let previous = ''
  $effect(() => {
    const key = page.url.href
    untrack(() => {
      load(previous !== screen)
      previous = screen
    })
  })
  async function run(fn) {
    if (working) return
    working = true
    problem = ''
    flash = ''
    try {
      await fn()
    } catch (e) {
      showError(e)
    } finally {
      working = false
    }
  }
  function login() {
    run(async () => {
      await api('login', { email, password })
      queue = null
      user = null
      problem = ''
      password = ''
      let next = sessionStorage.getItem('returnTo')
      sessionStorage.removeItem('returnTo')
      await goto(next || '/holds')
    })
  }
  function logout() {
    run(async () => {
      await api('logout', {})
      queue = null
      user = null
      await goto('/login')
    })
  }
  let nextQuery
  function requestPage(params) {
    const path = 'holds?' + params
    if (nextQuery?.path !== path) {
      const result = api(path)
      // A newer choice can supersede an in-flight request before the route subscribes.
      result.catch(() => {})
      nextQuery = { path, result }
    }
    return nextQuery.result
  }
  function filter(query = q, choice = press, n = 1) {
    const p = new URLSearchParams()
    if (query) p.set('q', query)
    if (choice) p.set('press', choice)
    if (n > 1) p.set('page', n)
    if (screen === 'holds' && p.toString() !== url.searchParams.toString()) {
      requestPage(p)
      goto('/holds?' + p, { keepFocus: true, noScroll: true })
    }
  }
  // Account can return to the last inspected queue without remounting every control.
  // On a direct account visit, prepare the filter controls only after navigation intent.
  let prewarm = $state(false)
  $effect(() => {
    if (screen !== 'account' || !user || queue || prewarm || !window.requestIdleCallback) return
    const handle = window.requestIdleCallback(() => prepareQueue('holds'))
    return () => window.cancelIdleCallback(handle)
  })
  function prepareQueue(key) {
    if (screen === 'account' && key === 'holds' && user && !queue && !prewarm) {
      prewarm = true
    }
  }
  let plotVisible = $state(false)
  function observeChart(node) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        plotVisible = true
        observer.disconnect()
      }
    })
    observer.observe(node)
    return {
      destroy() {
        observer.disconnect()
        plotVisible = false
      },
    }
  }
  let chartData = $derived(
    queue?.rows?.map((r) => ({ ...r, age: Math.round((Date.now() - Date.parse(r.created)) / 36e5) })),
  )
  const tones = { Open: 'warning', Released: 'success', Rejected: 'danger', Archived: 'info' }
  const columns = [
    {
      field: 'title',
      header: 'Print hold',
      width: 'minmax(190px, 2fr)',
      renderCell: ({ row, value }) =>
        html`<a
          style="color:#116562;text-decoration:none;font-weight:600;display:block;width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"
          href="/proof?id=${row.id}"
          title=${value}
          >${value.length > 40 ? html`<c2-truncate>${value}</c2-truncate>` : value}</a
        >`,
    },
    {
      field: 'state',
      header: 'State',
      width: '110px',
      renderCell: ({ value }) => html`<c2-badge tone=${tones[value]}>${value}</c2-badge>`,
    },
    { field: 'press', header: 'Press', width: '120px' },
    { field: 'month', header: 'Batch', width: '100px' },
    { field: 'defects', header: 'Defects', align: 'end', width: '90px' },
    {
      field: 'sheets',
      header: 'Sheets',
      align: 'end',
      width: '120px',
      format: 'number',
    },
  ]
  function blank() {
    return {
      title: '',
      press: '',
      month: new Date().toISOString().slice(0, 7),
      sheets: '',
      defects: '',
      key: crypto.randomUUID(),
    }
  }
  // Defer setup of closed controls until the operator intends to create a hold.
  function warmForm() {
    prepareForm = true
  }
  function start() {
    warmForm()
    draftError = ''
    drawer = true
  }
  async function create() {
    if (working) return
    if (
      !draft.title.trim() ||
      draft.title.length > 160 ||
      !presses.some((p) => p.label === draft.press) ||
      !draft.month ||
      !(+draft.sheets >= 1 && +draft.sheets <= 1000000 && +draft.defects >= 1 && +draft.defects <= 100)
    ) {
      draftError = 'Enter a title, press, month, 1–1,000,000 sheets and 1–100 defects.'
      return
    }
    working = true
    try {
      const h = await api('create', {
        ...draft,
        sheets: +draft.sheets,
        defects: +draft.defects,
        readings: readings.entries,
      })
      drawer = false
      await goto('/proof?id=' + h.id)
    } catch (e) {
      draftError = e.message
      if (e.status === 401) showError(e)
    } finally {
      working = false
    }
  }
  function mark({ ids, read }, restore = false) {
    data = data.map((e) => (ids.includes(e.id) ? { ...e, read } : e))
    undo = restore ? null : { ids, read: !read }
    flash = restore ? 'Change undone' : read ? 'Marked read' : 'Marked unread'
    pending = pending
      .then(() => api('read', { ids, read }))
      .catch(async (e) => {
        await load()
        showError(e)
        flash = ''
        undo = null
      })
  }
</script>

<svelte:window bind:innerWidth={width} />
<svelte:head><title>{routes[screen] || 'Sign in'} · Foil</title></svelte:head>
{#if screen === 'login' || (!user && problemCode === 401)}
  <main class="panel sign">
    <div class="brand">Foil</div>
    <img class="stock" src="/proof.svg" alt="Upland tea sleeve print proof" />
    <div>
      <div class="kicker">Print quality</div>
      <h1>Sign in to the press desk</h1>
    </div>
    {#if problem}<c2-banner variant="danger" message={problem}></c2-banner>{/if}
    <c2-form use:events={{ 'valid-submit': login }}>
      <div class="stack">
        <label>
          Email<c2-text-field
            type="email"
            aria-label="Email"
            name="email"
            autocomplete="username"
            value={email}
            oninput={(e) => (email = e.target.value)}
          ></c2-text-field>
        </label>
        <label>
          Password<c2-password-field
            aria-label="Password"
            name="password"
            autocomplete="current-password"
            oninput={(e) => (password = e.target.value)}
          ></c2-password-field>
        </label>
        <c2-button variant="primary" type="submit" disabled={working} onclick={login}>Sign in</c2-button>
      </div>
    </c2-form>
  </main>
{:else}
  <c2-side-nav bind:this={side} desktop-mode="over">
    <div slot="side-nav-content" class="stack" style="padding:20px;overflow:auto;max-height:100dvh">
      <div class="brand">Foil</div>
      {#each Object.entries(routes) as [key, title]}
        <c2-link-button
          onpointerenter={() => prepareQueue(key)}
          onfocusin={() => prepareQueue(key)}
          href={'/' + key}
          onclick={() => side.toggle(false)}
        >
          {title}
        </c2-link-button>
      {/each}
      {#if menuUsed && screen === 'holds'}
        <c2-separator></c2-separator>
        <c2-button
          onclick={() => {
            side.toggle(false)
            filter(q, '')
          }}
        >
          All presses
        </c2-button>
        <c2-tree
          items={plants}
          expandOnClick
          value={press ? [press] : []}
          use:events={{
            'item-click': (e) => {
              let node = e.detail.node
              if (!node.children) {
                side.toggle(false)
                filter(q, node.value)
              }
            },
          }}
        ></c2-tree>
      {/if}
    </div>
    <c2-app-shell desktop-mode="over" tablet-mode="over" navigationOpened={false}>
      <c2-header slot="header">
        <div class="brand" slot="brand">Foil</div>
        <c2-icon-button
          slot="actions"
          aria-label="Menu"
          tooltip="Routes and presses"
          onclick={() => {
            menuUsed = true
            side.toggle()
          }}
        >
          ☰
        </c2-icon-button>
        {#if width >= 800}
          <c2-navigation-menu aria-label="Press desk" mobile-label="Menu">
            {#each Object.entries(routes) as [key, title]}
              <c2-navigation-menu-item
                onpointerenter={() => prepareQueue(key)}
                onfocusin={() => prepareQueue(key)}
                current={screen === key}
                href={'/' + key}
              >
                {title}
              </c2-navigation-menu-item>
            {/each}
          </c2-navigation-menu>{/if}
        {#if user}<div class="row" slot="actions"><c2-avatar name={user.name}></c2-avatar></div>{/if}
      </c2-header>
      <div class="workspace">
        <c2-page-header>
          <h1>{routes[screen] || 'Press desk'}</h1>
          {#if user?.role === 'operator' && screen === 'holds'}<c2-button
              slot="actions"
              id="new"
              onpointerenter={warmForm}
              onfocus={warmForm}
              variant="primary"
              onclick={start}
            >
              New hold
            </c2-button>{/if}
        </c2-page-header>
        {#if problem}
          <c2-status-panel
            heading={problem}
            description={problemCode === 403
              ? 'Ask your lead to check access.'
              : 'Return to the press desk or try again.'}
          >
            <div class="row" slot="actions">
              <c2-link-button href="/holds">All holds</c2-link-button><c2-button onclick={() => load()}>
                Retry
              </c2-button>
            </div>
          </c2-status-panel>
        {/if}
        {#if user}
          {#if screen === 'holds' || (screen === 'account' && (queue || prewarm))}
            <div class="queue" hidden={screen !== 'holds'}>
              <div class="row">
                <c2-search-field
                  class="grow"
                  aria-label="Search titles"
                  placeholder="Search print holds"
                  value={q}
                  debounce={160}
                  use:events={{ search: (e) => filter(e.target.value) }}
                ></c2-search-field>
                <c2-tree-select
                  class="grow"
                  items={plants}
                  value={press ? [press] : []}
                  leaf-only
                  searchable
                  clearable
                  placeholder="All presses"
                  aria-label={press ? press + ' · Press filter' : 'All presses · Press filter'}
                  onchange={(e) => filter(q, e.target.value[0] || '')}
                ></c2-tree-select>
                <c2-icon-button id="refresh" aria-label="Refresh holds" onclick={() => load()}>
                  ↻
                </c2-icon-button><c2-tooltip for="refresh">Refresh holds</c2-tooltip>
                <div class="row" id="count" data-stamp={stamp}>
                  <c2-format-number value={queue?.count || 0}></c2-format-number> holds
                </div>
              </div>
              {#if showLoader && screen === 'holds'}<c2-skeleton
                  style={queue?.rows?.length
                    ? 'position:absolute; height:3px; width:80%'
                    : 'height:520px;display:block'}
                  aria-label="Loading holds"
                ></c2-skeleton>{/if}
              {#if queue?.rows?.length}
                {#if width < 720}<small>Swipe the grid for batch details and sheet counts →</small>{/if}
                <div class="results">
                  <c2-table
                    id="grid"
                    rows={queue.rows}
                    {columns}
                    rowKey="id"
                    use:events={{
                      'range-change': (e) => {
                        if (e.detail.rows.length) e.target.dataset.ready = 'true'
                      },
                      'row-activate': (e) => goto('/proof?id=' + e.detail.row.id),
                    }}
                  ></c2-table>
                </div>
                <c2-pagination
                  page={num}
                  pageSize={10}
                  totalItems={queue.count}
                  hide-page-size
                  use:events={{ 'page-change': (e) => filter(q, press, e.target.page) }}
                ></c2-pagination>
                {#if user.chart}
                  <div class="panel">
                    <div>
                      <h2>Run exposure</h2>
                      <small>Age in hours × sheets on this page · larger bubbles mean more defects</small>
                    </div>
                    <div class="plot" use:observeChart>
                      {#if plotVisible}<c2-bubble-chart
                          style="height:260px"
                          data={chartData}
                          x-field="age"
                          y-field="sheets"
                          size-field="defects"
                          label-field="title"
                          size-label="Defects"
                          animation="none"
                          lazyRender={true}
                        ></c2-bubble-chart>{/if}
                    </div>
                  </div>
                {/if}
              {:else if !loading && !problem}
                <c2-status-panel
                  heading="No holds yet"
                  description="Record a print issue or clear your filters."
                >
                  <c2-button slot="actions" onclick={() => (q || press ? filter('', '') : start())}>
                    {q || press ? 'Clear filters' : 'Create first hold'}
                  </c2-button>
                </c2-status-panel>
              {/if}
              {#if user.role === 'operator' && (prepareForm || drawer)}
                <c2-sheet
                  open={drawer}
                  side="right"
                  label="New hold"
                  use:events={{
                    close: () => {
                      drawer = false
                      const edited =
                        draft.title ||
                        draft.press ||
                        draft.sheets ||
                        draft.defects ||
                        draft.month !== new Date().toISOString().slice(0, 7) ||
                        readings?.entries.some((row) => row.key || row.value)
                      if (edited) draft = blank()
                    },
                  }}
                >
                  <span slot="title">New hold</span>
                  {#key draft.key}
                    <div class="stack">
                      {#if draftError}<c2-banner message={draftError} variant="danger"></c2-banner>{/if}
                      <label>
                        Title<c2-text-field
                          aria-label="Title"
                          data-length={draft.title?.length || 0}
                          maxLength={160}
                          value={draft.title}
                          oninput={(e) => (draft.title = e.target.value)}
                        ></c2-text-field>
                      </label>
                      <label>
                        Press<c2-autocomplete
                          aria-label="Press"
                          value={draft.press}
                          suggestions={presses}
                          labelField="label"
                          placeholder="Find a press"
                          oninput={(e) => (draft.press = e.target.value)}
                          use:events={{ 'suggestion-select': (e) => (draft.press = e.target.value) }}
                        ></c2-autocomplete>
                      </label>
                      <c2-month-picker
                        label="Batch month"
                        value={draft.month}
                        onchange={(e) => (draft.month = e.target.value)}
                      ></c2-month-picker>
                      <div class="row">
                        Sheets <c2-toggletip label="Sheet limit">Enter 1 to 1,000,000 sheets.</c2-toggletip>
                      </div>
                      <c2-number-input
                        aria-label="Sheets"
                        value={draft.sheets}
                        min={1}
                        max={1000000}
                        oninput={(e) => (draft.sheets = e.target.value)}
                      ></c2-number-input>
                      <label>
                        Defects<c2-number-input
                          aria-label="Defects"
                          value={draft.defects}
                          min={1}
                          max={100}
                          oninput={(e) => (draft.defects = e.target.value)}
                        ></c2-number-input>
                      </label>
                      <c2-key-value-editor
                        bind:this={readings}
                        entries={draft.entries ?? []}
                        label="Machine readings"
                        keyLabel="Reading"
                        valueLabel="Value"
                      ></c2-key-value-editor>
                    </div>
                  {/key}
                  <c2-button slot="footer" variant="primary" disabled={working} onclick={create}>
                    Create hold
                  </c2-button>
                </c2-sheet>{/if}
            </div>
          {/if}
          {#if screen === 'account'}
            <div class="narrow">
              <c2-card>
                <div class="stack" style="padding:24px">
                  <div class="row between">
                    <span class="kicker">Press desk · Account ID</span><span class="inks" aria-hidden="true"
                    ></span>
                  </div>
                  <div class="row">
                    <c2-avatar name={user.name}></c2-avatar>
                    <div>
                      <h2>{user.name}</h2>
                      <c2-badge tone={user.role === 'lead' ? 'info' : 'primary'}>{user.role}</c2-badge>
                    </div>
                  </div>
                  <c2-separator></c2-separator>
                  <div class="row">
                    {user.email}<c2-copy-button reveal="always" value={user.email} label="Copy account ID"
                    ></c2-copy-button>
                  </div>
                  <div class="session">
                    <c2-status-light tone="success">Signed in</c2-status-light>
                    <small>This session expires eight hours after sign-in.</small>
                  </div>
                  <c2-button onclick={logout}>Sign out</c2-button>
                </div>
              </c2-card>
            </div>
          {:else if screen === 'settings'}
            <div class="panel narrow">
              <div class="row between">
                <span class="kicker">Display · {user.name}</span><span class="inks" aria-hidden="true"></span>
              </div>
              <c2-form>
                <c2-fieldset legend="Holds overview" description="Personal display options">
                  <c2-switch
                    checked={chart}
                    label="Show run exposure chart"
                    onchange={(e) => (chart = e.target.checked)}
                  ></c2-switch>
                </c2-fieldset>
              </c2-form>
              <div class="session">
                <h2>{chart ? 'Exposure chart on' : 'Table only'}</h2>
                <p>
                  {chart
                    ? 'Compare the age and size of each print run below the grid. Larger circles flag more defects.'
                    : 'Hide the chart to keep the focus on print runs and decisions.'}
                </p>
                {#if chart}
                  <svg
                    width="100%"
                    height="105"
                    viewBox="0 0 300 105"
                    role="img"
                    aria-label="Example print exposure chart"
                  >
                    <path d="M5 5V99H295 M5 68H295 M5 37H295" stroke="#bfd8d5" fill="none" />
                    {#each [[26, 77, 5], [58, 57, 12], [121, 79, 6], [162, 37, 19], [235, 67, 13], [280, 22, 10]] as point, i}
                      <circle
                        cx={point[0]}
                        cy={point[1]}
                        r={point[2]}
                        fill={i === 3 ? '#956000' : '#116562'}
                        opacity="0.8"
                      />
                    {/each}
                  </svg>
                {/if}
              </div>
              <c2-save-bar
                open={dirty}
                warn-on-leave
                saving={working}
                use:events={{
                  save: () =>
                    run(async () => {
                      await api('settings', { chart })
                      user.chart = chart
                      flash = 'Preference saved'
                    }),
                  discard: () => {
                    leave = ''
                    confirm.show()
                  },
                }}
              ></c2-save-bar>
              <c2-confirm-dialog
                bind:this={confirm}
                heading="Discard changes?"
                message="Your saved chart preference will stay in use."
                confirmLabel="Discard"
                destructive
                use:events={{
                  confirm: () => {
                    chart = user.chart
                    if (leave) goto(leave)
                    leave = ''
                  },
                }}
              ></c2-confirm-dialog>
            </div>
          {:else if screen === 'inbox' && Array.isArray(data)}
            <div class="panel narrow">
              <h2>{data.filter((n) => !n.read).length} unread · Recent handovers</h2>
              {#if data.length}
                <div class="row">
                  {#each ['Opened', 'Released', 'Rejected', 'Archived'] as action}
                    {@const count = data.filter((n) => n.action === action).length}
                    {#if count}<c2-badge tone={tones[action] || 'warning'}>{count} {action}</c2-badge>{/if}
                  {/each}
                </div>
              {:else}<p>New handovers and print decisions will appear here.</p>{/if}
              <c2-notification-center
                notifications={data.map((n) => ({
                  ...n,
                  time: n.at,
                  body: n.actor + ' · ' + n.action,
                  href: '/proof?id=' + n.hold,
                }))}
                use:events={{
                  'read-change': (e) => {
                    e.preventDefault()
                    mark(e.detail)
                  },
                }}
              >
                <c2-link-button slot="empty" href="/holds">Check holds</c2-link-button>
              </c2-notification-center>
            </div>
          {:else if screen === 'proof' || screen === 'trace'}
            {#if data?.id}
              {#key data.id}
                {#if screen === 'proof'}<Proof
                    h={data}
                    {user}
                    {run}
                    {working}
                    {load}
                    notify={(s) => (flash = s)}
                  />
                {:else}<Trace h={data} {user} {run} />{/if}
              {/key}
            {:else if !loading && !problem}<c2-link-button href="/holds">
                Create your first hold
              </c2-link-button>{/if}
          {/if}
        {/if}
        {#if flash}<div class="flash">
            <c2-toast
              message={flash}
              actionLabel={undo ? 'Undo' : ''}
              use:events={{ 'toast-action': () => mark(undo, true), 'toast-close': () => (flash = '') }}
            ></c2-toast>
          </div>{/if}
      </div>
    </c2-app-shell>
  </c2-side-nav>
{/if}
