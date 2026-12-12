<script>
  import { onMount, tick } from 'svelte'
  import { goto } from '$app/navigation'
  import '@c2n/components/theme.css'
  import '@c2n/components/button'
  import '@c2n/components/text-field'
  import '@c2n/components/password-field'
  import '@c2n/components/search-field'
  import '@c2n/components/date-input'
  import '@c2n/components/pagination'
  import '@c2n/components/textarea'
  import '@c2n/components/checkbox'
  import '@c2n/components/autocomplete'
  import '@c2n/components/banner'
  import './desk.css'

  let user = $state(),
    email = $state(''),
    password = $state(''),
    busy = $state(false),
    message = $state('')
  let rows = $state.raw(/** @type {any[]} */ ([])),
    count = $state(0),
    page = $state(1),
    query = $state(''),
    status = $state(''),
    sort = $state('asc')
  let loading = $state(false),
    failure = $state(false),
    account = $state(false),
    prices = $state(true),
    revision = $state(0)
  // Pre-mount the mechanic's controls in the closed dialog. Opening it then
  // updates field values without creating a new set of Lit shadow roots.
  const blankDraft = () => ({ label: '', due: '', estimate: '', notes: '', ready: false })
  let selected = $state(/** @type {any} */ (null)),
    draft = $state(/** @type {any} */ (blankDraft())),
    dialog = $state(),
    errors = $state({}),
    saving = $state(false),
    flagging = $state(false)
  let undoTicket = $state()
  let toast = $state(''),
    undo = $state(/** @type {boolean|null} */ (null)),
    timer,
    sequence = 0,
    pendingSearch = false
  let editable = $derived(user?.role === 'mechanic' && selected?.status === 'Open')
  const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
  async function api(path, body, signal) {
    const res = await fetch('/api/' + path, {
      signal,
      ...(body === undefined
        ? {}
        : {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }),
    })
    if (res.status === 401 && user) {
      user = null
      selected = null
      dialog?.close()
      rows = []
      message = 'Session ended. Sign in again.'
    }
    if (!res.ok) throw Error('Request failed')
    return res.json()
  }
  async function login() {
    if (busy) return
    busy = true
    message = ''
    try {
      await api('auth/sign-in/email', { email, password })
      password = ''
      user = await api('me')
      restore()
    } catch {
      message = 'Could not sign in. Check your email and password or try again later.'
    } finally {
      busy = false
    }
  }
  async function logout() {
    try {
      await api('auth/sign-out', {})
      location.replace('/')
    } catch {
      message = 'Could not sign out. Retry.'
    }
  }
  function params() {
    const p = new URLSearchParams({ page: String(page), sort })
    if (query) p.set('q', query)
    if (status) p.set('status', status)
    return p
  }
  function sync(replace = false) {
    const p = params()
    if (account) p.set('view', 'account')
    if (selected) p.set('ticket', selected.id)
    return goto('?' + p, { shallow: true, replace })
  }
  async function load(background = false) {
    const n = ++sequence
    failure = false
    loading = true
    if (!background) rows = []
    try {
      const data = await api('tickets?' + params())
      if (n !== sequence || !user) return
      rows = data.rows
      count = data.count
      revision++
      if (page !== data.page) {
        page = data.page
        sync(true)
      }
    } catch {
      if (n === sequence) failure = true
    } finally {
      if (n === sequence) loading = false
    }
  }
  async function restore() {
    if (!user) return
    pendingSearch = false
    const p = new URLSearchParams(location.search)
    query = p.get('q') || ''
    status = p.get('status') || ''
    sort = p.get('sort') || 'asc'
    page = Number(p.get('page')) || 1
    account = p.get('view') === 'account'
    const id = Number(p.get('ticket'))
    if (selected && selected.id !== id) close(false)
    if (account) {
      sequence++
      return
    }
    await load(true)
    if (id && !selected && Number(new URLSearchParams(location.search).get('ticket')) === id) {
      try {
        openTicket(rows.find((r) => r.id === id) ?? (await api('tickets/' + id)), false)
      } catch {
        failure = true
      }
    }
  }
  onMount(() => {
    api('me')
      .then((u) => {
        user = u
        restore()
      })
      .catch(() => (user = null))
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  })
  function filter(next = 1) {
    pendingSearch = false
    page = next
    sync()
    load()
  }
  function editQuery(e) {
    query = e.target.value
    // Invalidate in-flight responses immediately, before the field's debounce expires.
    sequence++
    pendingSearch = true
  }
  function runSearch(e) {
    if (pendingSearch && e.detail.value === query) filter()
  }
  function navigate(value) {
    pendingSearch = false
    sequence++
    account = value
    sync()
    if (!account) load()
  }
  async function openTicket(row, write = true) {
    selected = { ...row }
    draft = { ...row, ready: false }
    errors = {}
    toast = ''
    undo = null
    if (write) sync()
    await tick()
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
  }
  function close(write = true) {
    const id = selected?.id
    dialog.close()
    selected = null
    draft = blankDraft()
    if (undo === null) toast = ''
    if (write) sync(true)
    document
      .querySelector('#row' + id)
      ?.shadowRoot?.querySelector('button')
      ?.focus({ preventScroll: true })
  }
  function notify(text, reverse = /** @type {boolean|null} */ (null)) {
    clearTimeout(timer)
    toast = text
    undo = reverse
    timer = setTimeout(() => {
      toast = ''
      undo = null
    }, 10000)
  }
  function update(row) {
    rows = rows.map((r) => (r.id === row.id ? row : r))
    if (selected?.id === row.id) selected = { ...row }
  }
  async function flag(value, reverse = false) {
    if (flagging || saving) return
    const previous = { ...(reverse ? undoTicket : selected) }
    undoTicket = { ...previous, flagged: value }
    flagging = true
    update({ ...previous, flagged: value })
    notify(value ? 'Flagged for attention' : 'Flag removed', reverse ? null : !value)
    try {
      update(await api('tickets/' + previous.id + '/flag', { flagged: value }))
    } catch {
      update(previous)
      notify('Flag change failed. Please retry.')
    } finally {
      flagging = false
    }
  }
  function focus(id) {
    const target = document.getElementById(id)
    const control = target?.shadowRoot?.querySelector('button,input,textarea')
    if (control instanceof HTMLElement) control.focus()
    else target?.focus()
  }
  // Keep Tab in the top-layer dialog even when the browser would focus its toolbar.
  function wrap(e) {
    if (e.key !== 'Tab' || !dialog?.open) return
    const stops = Array.from(
      dialog.querySelectorAll(
        'c2-button:not([disabled]),a,c2-date-input,c2-checkbox,c2-autocomplete,c2-text-field,c2-textarea',
      ),
    )
    const first = stops[0],
      last = stops.at(-1)
    if (document.activeElement !== (e.shiftKey ? first : last)) return
    const target = e.shiftKey ? last : first
    const inner = target?.shadowRoot?.querySelector('button,input,textarea') ?? target
    if (inner instanceof HTMLElement) {
      e.preventDefault()
      inner.focus()
    }
  }
  async function save() {
    if (saving || flagging) return
    /** @type {Record<string,string>} */
    const invalid = {}
    if (editable) {
      if (!draft.label || (draft.label !== draft.chosen && draft.label !== selected.label))
        invalid.model = 'Choose a model from the list'
      if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.due)) invalid.due = 'Choose a due date'
      if (!/^\d+(\.\d{1,2})?$/.test(draft.estimate) || Number(draft.estimate) > 9999999.99)
        invalid.estimate = 'Enter $0 to $9,999,999.99 with at most two decimals'
      if (draft.notes.length > 500 || (draft.ready && !draft.notes.trim()))
        invalid.notes = 'Enter work notes (up to 500 characters) before marking ready'
    }
    errors = invalid
    if (Object.keys(invalid).length) {
      await tick()
      focus('summary')
      return
    }
    saving = true
    const { due, estimate, notes, ready } = draft
    try {
      const action = editable ? 'edit' : 'approve'
      const model = draft.label === selected.label ? selected.model : draft.model
      const row = await api('tickets/' + selected.id + '/' + action, {
        model,
        due,
        estimate,
        notes,
        ready,
      })
      update(row)
      if (selected?.id === row.id) {
        draft = { ...row, ready: false }
        notify(action === 'edit' ? 'Changes saved' : 'Pickup approved')
      }
      load(true)
    } catch {
      errors = { save: 'Save failed. Check the ticket and retry.' }
    } finally {
      saving = false
    }
  }
  const models = (q, signal) => api('models?q=' + encodeURIComponent(q), undefined, signal)
</script>

<svelte:window onkeydown={wrap} />
<svelte:head><title>Repair Desk · Spoke Works</title></svelte:head>
{#snippet brand()}
  <strong class="brand">
    <svg
      aria-hidden="true"
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      stroke-width="2.6"
    >
      <circle cx="16" cy="16" r="13" /><path d="M5 22 16 4l11 18H5Zm11-6v13m0-13L5 10m11 6 11-6" />
    </svg>Spoke Works
  </strong>
{/snippet}
{#if user === undefined}
  <main>Opening workshop…</main>
{:else if !user}
  <main class="login">
    {@render brand()}
    <h1>Repair Desk</h1>
    <p>Sign in with your workshop account.</p>
    <form
      onsubmit={(e) => {
        e.preventDefault()
        login()
      }}
    >
      <span>Email</span><c2-text-field
        aria-label="Email"
        type="email"
        autocomplete="username"
        value={email}
        oninput={(e) => (email = e.target.value)}
      ></c2-text-field>
      <span>Password</span><c2-password-field
        aria-label="Password"
        name="password"
        autocomplete="current-password"
        value={password}
        oninput={(e) => (password = e.target.value)}
      ></c2-password-field>
      {#if message}<div role="alert"><c2-banner {message}></c2-banner></div>{/if}
      <c2-button type="submit" class="primary" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </c2-button>
    </form>
  </main>
{:else}
  <header>
    <nav>
      {@render brand()}
      <c2-button class:active={!account} onclick={() => navigate(false)}>Queue</c2-button>
      <c2-button class:active={account} onclick={() => navigate(true)}>Account</c2-button>
    </nav>
  </header>
  <main>
    {#if account}
      <section class="panel">
        <small>STAFF PROFILE</small>
        <h1>Account</h1>
        <p>{user.email}</p>
        <p>Role · {user.role}</p>
        <c2-button onclick={logout}>Sign out</c2-button>{message}
      </section>
    {:else}
      <div class="line">
        <div>
          <small>WORKSHOP / {user.role.toUpperCase()}</small>
          <h1>Repair queue</h1>
        </div>
        <c2-button id="refresh" disabled={loading} onclick={() => load(true)}>
          {loading ? 'Updating…' : '↻ Refresh'}
        </c2-button>
      </div>
      <section class="panel queue">
        <div class="filters">
          <c2-search-field
            id="search"
            aria-label="Search tickets"
            placeholder="Search customer or ticket ID"
            debounce={125}
            value={query}
            oninput={editQuery}
            onsearch={runSearch}
          ></c2-search-field>
          <div class="statuses">
            {#each ['', 'Open', 'Ready', 'Approved'] as s}
              <c2-button
                class:active={s === status}
                onclick={() => {
                  status = s
                  filter()
                }}
              >
                {s || 'All'}
              </c2-button>
            {/each}
          </div>
        </div>
        <div class="line meta">
          <b id="count" aria-live="polite" data-rev={revision}>
            {loading && !rows.length ? 'Loading…' : count + ' repairs'}
          </b>
          <c2-checkbox checked={prices} onchange={(e) => (prices = e.target.checked)}>
            Estimate
          </c2-checkbox>
        </div>
        {#if failure}<div role="alert">
            Could not load repairs. <c2-button onclick={restore}>Retry</c2-button>
          </div>{/if}
        <div class="grid" class:compact={!prices}>
          <div class="row heading">
            <span>Ticket</span><span>Customer</span><span>Status</span><c2-button
              id="sort"
              onclick={() => {
                sort = sort === 'asc' ? 'desc' : 'asc'
                filter()
              }}
            >
              Due {sort === 'asc' ? '↑' : '↓'}
            </c2-button>{#if prices}<span>Estimate</span>{/if}
          </div>
          {#each rows as r (r.id)}
            <div
              class="row repair"
              class:chosen={selected?.id === r.id}
              data-id={r.id}
              data-status={r.status}
            >
              <c2-button id={'row' + r.id} class="ticket" onclick={() => openTicket(r)}>
                #{r.id}
              </c2-button>
              <span class="customer" title={r.customer}>{r.flagged ? '⚑ ' : ''}{r.customer}</span>
              <span class={'pill ' + r.status}>{r.status}</span><time>{r.due}</time>
              {#if prices}<span class="price">{dollars.format(r.estimate)}</span>{/if}
            </div>
          {:else}
            {#if loading}{#each Array(20) as _}<div class="row skeleton"></div>{/each}
            {:else if !failure}<div class="empty">
                No repairs found. <c2-button
                  onclick={() => {
                    status = ''
                    query = ''
                    filter()
                  }}
                >
                  Clear filters
                </c2-button>
              </div>{/if}
          {/each}
        </div>
        <div class="footer">
          <c2-pagination
            variant="simple"
            {page}
            page-size="20"
            total-items={count}
            previous-label="Previous"
            next-label="Next"
            disabled={loading}
            onpage-change={(e) => filter(e.detail.page)}
          ></c2-pagination>
        </div>
      </section>
    {/if}
  </main>
  {#if !selected && toast}
    <div class="floating" role="status">
      {toast}
      {#if undo !== null}<c2-button disabled={flagging} onclick={() => flag(undo, true)}>
          Undo
        </c2-button>{/if}
    </div>
  {/if}
  <dialog
    bind:this={dialog}
    aria-label="Repair details"
    oncancel={(e) => {
      e.preventDefault()
      close()
    }}
  >
    {#if selected}
      <div class="line">
        <small>TICKET #{selected.id}</small><c2-button onclick={() => close()}>Close</c2-button>
      </div>
      <h2>{selected.customer}</h2>
      <div class="line">
        <span class={'pill ' + selected.status}>{selected.status}</span>
        {#if selected.status !== 'Approved'}<c2-button
            disabled={saving || flagging}
            onclick={() => flag(!selected.flagged)}
          >
            {selected.flagged ? '⚑ Unflag' : 'Flag for attention'}
          </c2-button>{/if}
      </div>
      <div class="notice" role="status">
        {#if toast}{toast}
          {#if undo !== null}<c2-button disabled={flagging} onclick={() => flag(undo, true)}>
              Undo
            </c2-button>{/if}{/if}
      </div>
      {#if Object.keys(errors).length}<div id="summary" tabindex="-1" role="alert">
          {#each Object.entries(errors) as [key, value]}
            <a
              href={'#' + key}
              onclick={(e) => {
                e.preventDefault()
                focus(key)
              }}
            >
              {value}
            </a>
          {/each}
        </div>{/if}
    {/if}
    {#if editable || (!selected && user.role === 'mechanic')}
      <form
        onsubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <span>Bike model</span>
        <c2-autocomplete
          id="model"
          aria-label="Bike model"
          dataSource={models}
          label-field="label"
          value={draft.label}
          oninput={(e) => (draft.label = e.target.value)}
          onsuggestion-select={(e) => {
            draft.model = e.detail.item.code
            draft.chosen = draft.label = e.detail.item.label
          }}
        ></c2-autocomplete>
        <div class="full">{draft.label}</div>
        <label for="due">Due date</label>
        <c2-date-input
          id="due"
          aria-label="Due date"
          value={draft.due}
          oninput={(e) => (draft.due = e.target.value)}
        ></c2-date-input>
        <span>Estimate (USD)</span><c2-text-field
          id="estimate"
          aria-label="Estimate (USD)"
          value={draft.estimate}
          oninput={(e) => (draft.estimate = e.target.value)}
        ></c2-text-field>
        <span>Work notes</span><c2-textarea
          id="notes"
          aria-label="Work notes"
          rows="3"
          value={draft.notes}
          oninput={(e) => (draft.notes = e.target.value)}
        ></c2-textarea>
        <small id="length">{draft.notes.length} / 500</small>
        <c2-checkbox checked={draft.ready} onchange={(e) => (draft.ready = e.target.checked)}>
          Mark ready
        </c2-checkbox>
        <c2-button id="save" type="submit" class="primary" disabled={saving || flagging}>
          {saving ? 'Saving…' : 'Save changes'}
        </c2-button>
      </form>
    {:else if selected}
      <h3>Bike model</h3>
      {selected.label}
      <h3>Due date</h3>
      {selected.due}
      <h3>Estimate</h3>
      {dollars.format(selected.estimate)}
      <h3>Work notes</h3>
      <p class="notes">{selected.notes || 'No work notes'}</p>
      {#if user.role === 'lead' && selected.status === 'Ready'}<c2-button
          class="primary"
          id="save"
          disabled={saving || flagging}
          onclick={save}
        >
          Approve pickup
        </c2-button>{/if}
    {/if}
  </dialog>
{/if}
