<script>
  import { loadWorkspace } from './register.js'
  import '@c2n/components/theme.css'
  import './cedar.css'
  import { goto, beforeNavigate } from '$app/navigation'
  import { onMount, tick } from 'svelte'
  import { routes, allowed, stages, courses, rooms } from '#lib/constants.js'
  let { data } = $props()
  let user = $derived(data.user),
    path = $derived(data.path),
    params = $derived(new URLSearchParams(data.query)),
    staff = $derived(user?.role !== 'learner')
  let nav = $derived(
    Object.keys(routes).filter((k) => k !== 'login' && allowed(k, user?.role)),
  )
  async function showDay(day) {
    date = day
    events = await api('schedule?date=' + day)
  }
  // Expose the semantic stage through the table's public cell parts.
  function stagePart({ column, row }) {
    return column.field === 'stage' ? 'stage-' + row.stage : undefined
  }
  let commands = $state()
  let conflict = $state.raw(null)
  let error = $state(''),
    busy = $state(false),
    loading = $state(false),
    notice = $state(''),
    undo = $state(),
    palette = $state(false),
    discard = $state(false),
    next,
    dirty = $state(false)
  let prefs = $state({ live: true, ordering: 'recent' }),
    program = $state({ goal: 85, bands: [] }),
    profile,
    inbox = $state.raw([]),
    totals = $state.raw([]),
    total = $derived(totals.reduce((n, r) => n + r.count, 0)),
    pct = $derived(
      Math.round(
        (100 * (totals.find((r) => r.stage === 'Complete')?.count || 0)) /
          (total || 1),
      ),
    )
  let rows = $state.raw([]),
    count = $state(0),
    selected = $state.raw([]),
    record = $state.raw(),
    events = $state.raw([]),
    ready = $state(false),
    serial = 0,
    controller,
    timer,
    grid = $state()
  let workspace = $state(''),
    rendered = $state(false),
    lastList = '',
    optimistic = $state(false)
  function openRow(row) {
    record = row
    optimistic = true
    queue({ id: row.id })
  }
  let pendingQuery, pendingOrder
  const queueColumns = [
    { field: 'title', header: 'Topic', width: 'minmax(144px,1fr)' },
    { field: 'stage', header: 'Stage', width: '120px' },
    { field: 'mark', header: 'Pin', width: '55px' },
    { field: 'course', header: 'Course', width: '145px' },
  ]
  let q = $state(''),
    order = $state('recent'),
    num = $state(1),
    title = $state(''),
    course = $state(''),
    minutes = $state(30),
    date = $state(new Date().toISOString().slice(0, 10)),
    time = $state('14:00'),
    detail = $state(''),
    review = $state(false),
    key = crypto.randomUUID(),
    guide = $state(true)
  let email = $state(''),
    password = $state(''),
    name = $state(''),
    mode = $state('Sign in'),
    room = $state('Maple'),
    editor = $state(),
    goal = $state(),
    tiers = $state(),
    upload = $state(),
    file = $state.raw(),
    preview = $state(''),
    progress = $state(0)
  const colors = ['#B45309', '#1D4ED8', '#7E22CE', '#15803D']
  const opts = (values) => values.map((value) => ({ value, label: value }))
  const schema = {
    type: 'object',
    properties: {
      goal: {
        type: 'integer',
        title: 'Completion goal (%)',
        minimum: 1,
        maximum: 100,
      },
    },
  }
  const link = (area, id) => '/' + area + '?id=' + id
  function go(href) {
    palette = false
    return goto(href)
  }
  function queue(change = {}) {
    clearTimeout(timer)
    pendingQuery = change.q ?? pendingQuery ?? q
    pendingOrder = change.order ?? pendingOrder ?? order
    const s = new URLSearchParams({
      q: pendingQuery,
      order: pendingOrder,
      page: String(num),
      ...change,
    })
    return go('/requests?' + s)
  }
  async function api(endpoint, body, signal) {
    const res = await fetch('/api/' + endpoint, {
      signal,
      ...(body
        ? {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          }
        : {}),
    })
    const v = await res.json().catch(() => ({}))
    if (res.status === 401 && path !== 'login') {
      sessionStorage.setItem(
        'draft:' + user.id,
        JSON.stringify({ title, course, minutes, date, time, detail, key }),
      )
      location.assign(
        '/login?expired=1&next=' +
          encodeURIComponent(location.pathname + location.search),
      )
    }
    if (res.status === 409 && endpoint === 'notes')
      conflict = await api('record?id=' + body.id)
    if (!res.ok) throw Error(v.message || 'Service unavailable. Try again.')
    return v
  }
  async function run(fn) {
    if (busy) return
    busy = true
    error = ''
    notice = ''
    undo = null
    try {
      await fn()
    } catch (e) {
      error = e.message
    } finally {
      busy = false
    }
  }
  async function login() {
    await run(async () => {
      if (mode === 'Email reset link') {
        await api('auth/request-password-reset', {
          email,
          redirectTo: location.origin + '/login',
        })
        notice = 'Check your email for a reset link.'
        mode = 'Sign in'
        return
      }
      if (mode === 'Reset password') {
        await api('auth/reset-password', {
          token: params.get('token'),
          newPassword: password,
        })
        location.assign('/login')
        return
      }
      await api(
        mode === 'Register' ? 'auth/sign-up/email' : 'auth/sign-in/email',
        { email, password, name },
      )
      const target = params.get('next')
      location.assign(/^\/[a-z]+(\?|$)/.test(target || '') ? target : '/home')
    })
  }
  async function poll() {
    if (user) inbox = await api('inbox')
  }
  async function refresh() {
    conflict = null
    const ticket = ++serial
    controller?.abort()
    controller = new AbortController()
    const get = (a) => api(a, null, controller.signal)
    error = ''
    loading = true
    ready = false
    try {
      if (!user) {
        if (params.has('error'))
          error = 'Reset link expired. Request a new link.'
        return
      }
      const requestedPath = path
      const needsProfile =
        !profile || ['settings', 'admin', 'home'].includes(requestedPath)
      // Fetch shared context and chart totals concurrently with any workspace code.
      const [, context, counts] = await Promise.all([
        loadWorkspace(requestedPath),
        needsProfile ? get('profile') : null,
        requestedPath === 'home' ? get('home') : null,
      ])
      if (ticket !== serial) return
      if (context) {
        profile = context
        prefs = { ...context.prefs }
        program = structuredClone(context.program)
      }
      if (counts) totals = counts
      workspace = requestedPath
      const id = params.get('id')
      if (path !== 'requests') {
        optimistic = false
        pendingQuery = undefined
        pendingOrder = undefined
      }

      if (
        ['requests', 'board', 'notes', 'activity', 'schedule'].includes(path)
      ) {
        q = params.get('q') || ''
        order = params.get('order') || prefs.ordering
        num = Number(params.get('page') || 1)
        if (q === pendingQuery && order === pendingOrder) {
          pendingQuery = undefined
          pendingOrder = undefined
        }
        const listKey = JSON.stringify([path, q, order, num])
        if (
          !(optimistic && path === 'requests') ||
          lastList !== listKey ||
          !rows.length
        ) {
          if (lastList !== listKey) selected = []
          lastList = listKey
          const result = await get(
            path === 'requests'
              ? 'requests?' + new URLSearchParams({ q, order, page: num })
              : staff
                ? 'board'
                : 'requests',
          )
          rendered = false
          rows = result.rows.map((row) => ({
            ...row,
            mark: row.pinned ? '★' : '',
          }))
          count = result.total
          await tick()
          if (grid) {
            await grid.updateComplete
            rendered = true
          }
        }
        const target =
          id || (!['requests', 'board'].includes(path) && rows[0]?.id)
        record = target
          ? (path === 'requests'
              ? rows.find((r) => String(r.id) === target)
              : null) || (await get('record?id=' + target))
          : null
        optimistic = false
        if (path === 'schedule') {
          events = await get(
            'schedule?date=' +
              (params.get('date') || new Date().toISOString().slice(0, 10)) +
              '&id=' +
              record?.id,
          )
          const current = events.find((e) => e.request === record?.id)
          if (!current) {
            date = params.get('date') || new Date().toISOString().slice(0, 10)
            time = record?.preferred?.split('T')[1] || '14:00'
          }
          if (current) {
            room = current.room
            date = current.starts.slice(0, 10)
            time = current.starts.slice(11, 16)
          }
        }
      }
      if (path === 'inbox') await poll()
      if (path === 'new' && sessionStorage.getItem('draft:' + user.id)) {
        const d = JSON.parse(sessionStorage.getItem('draft:' + user.id))
        ;({ title, course, minutes, date, time, detail, key } = d)
      }
      if (ticket === serial) ready = true
    } catch (e) {
      if (e.name !== 'AbortError') {
        error = e.message
        if (path === 'requests' && params.has('id')) record = null
      }
    } finally {
      if (ticket === serial) loading = false
    }
  }
  $effect(() => {
    const url = data.query + data.path
    queueMicrotask(refresh)
    return () => clearTimeout(timer)
  })
  onMount(() => {
    if (params.has('token')) mode = 'Reset password'
    if (params.has('error')) error = 'Reset link expired. Request a new link.'
    guide = !localStorage.getItem('guide:' + user?.id)
    poll().catch(() => {})
    const i = setInterval(() => {
      if (prefs.live) poll().catch(() => {})
    }, 2500)
    return () => clearInterval(i)
  })
  beforeNavigate((n) => {
    if (dirty) {
      n.cancel()
      next = n.to?.url.href
      discard = true
    }
  })
  function keyboard(e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      palette = true
    }
    if (
      e.key === 'Enter' &&
      path === 'login' &&
      e.target.closest('c2-password-field,c2-text-field')
    )
      login()
  }
  async function pin(ids, on) {
    const prior = rows
    const added = rows
      .filter((r) => ids.includes(r.id) && !r.pinned)
      .map((r) => r.id)
    rows = rows.map((r) =>
      ids.includes(r.id) ? { ...r, pinned: on, mark: on ? '★' : '' } : r,
    )
    try {
      await api('pin', { ids, on })
      notice = on ? 'Requests pinned' : 'Pins removed'
      undo = on ? () => pin(added, false) : null
    } catch (e) {
      rows = prior
      throw e
    }
  }
  async function move(id, stage, previous) {
    await api('stage', { id, stage })
    await refresh()
    notice = 'Moved to ' + stage
    if (previous) undo = () => move(id, previous)
  }
  function book(id, room, start, end) {
    return run(async () => {
      await api('booking', { id, room, start, end })
      await refresh()
      notice = 'Room reserved'
    })
  }
  async function send() {
    await run(async () => {
      const result = await api('new', {
        title,
        course,
        minutes,
        preferred: date + 'T' + time,
        detail,
        key,
      })
      sessionStorage.removeItem('draft:' + user.id)
      review = false
      title = course = detail = ''
      key = crypto.randomUUID()
      await go(link('requests', result.id))
    })
  }
  function readFile(e) {
    file = e.detail.files[0]
    progress = 0
    const reader = new FileReader()
    reader.onprogress = (e) => (progress = (100 * e.loaded) / e.total)
    reader.onload = () => {
      preview = String(reader.result)
      progress = 100
    }
    reader.readAsText(file)
  }
</script>

<svelte:window onkeydown={keyboard} />
<svelte:head><title>{routes[path] || 'Not found'} · Cedar</title></svelte:head>
{#snippet brand()}<strong class="brand"><span>✳︎</span> Cedar</strong>{/snippet}
{#snippet feedback()}
  {#if error}<c2-banner variant="danger" message={error}>
      {#if !conflict}<c2-button
          slot="actions"
          onclick={() => (review ? send() : refresh())}
        >
          Retry
        </c2-button>{/if}
    </c2-banner>{/if}
  {#if notice}<c2-toast message={notice} ontoast-close={() => (notice = '')}>
      {#if undo}<c2-button slot="action" onclick={() => run(undo)}>
          Undo
        </c2-button>{/if}
    </c2-toast>{/if}
{/snippet}
{#snippet empty()}
  <c2-status-panel
    heading="No requests yet"
    description="Choose a course to get started."
  >
    <c2-button slot="actions" onclick={() => go('/new')}>New request</c2-button>
  </c2-status-panel>
{/snippet}
{#if path === 'login'}
  <div class="login">
    <section>
      {@render brand()}
      <p class="eyebrow">Campus tutoring</p>
      <h1>{mode}</h1>
      {#if params.has('expired')}<p>
          Your session expired. Sign in to resume.
        </p>{/if}
      {@render feedback()}
      {#if mode === 'Register'}<c2-form-field label="Name">
          <c2-text-field
            aria-label="Name"
            oninput={(e) => (name = e.currentTarget.value)}
          />
        </c2-form-field>{/if}
      {#if mode !== 'Reset password'}<c2-form-field label="Email">
          <c2-text-field
            aria-label="Email"
            type="email"
            autocomplete="email"
            oninput={(e) => (email = e.currentTarget.value)}
          />
        </c2-form-field>{/if}
      {#if mode !== 'Email reset link'}<c2-form-field label="Password">
          <c2-password-field
            aria-label="Password"
            oninput={(e) => (password = e.currentTarget.value)}
          />
        </c2-form-field>{/if}
      <c2-button class="primary" running={busy} onclick={login}>
        {mode}
      </c2-button>
      <div class="line">
        {#each ['Sign in', 'Register', 'Email reset link'].filter((m) => m !== mode) as m}<c2-button
            onclick={() => {
              mode = m
              error = ''
            }}
          >
            {m}
          </c2-button>{/each}
      </div>
    </section>
  </div>
{:else}
  <c2-app-shell close-on-navigate desktop-mode="side" tablet-mode="over">
    <c2-header slot="header">
      <div slot="brand" class="line">
        <c2-app-shell-toggle label="Navigation" />{@render brand()}
      </div>
      <div class="line" slot="actions">
        <c2-icon-button
          id="commands"
          aria-label="Commands"
          onclick={() => (palette = true)}
        >
          ⌕
        </c2-icon-button><c2-tooltip for="commands">
          Commands · Ctrl K
        </c2-tooltip>
        <c2-indicator invisible={!prefs.live || !inbox.some((i) => !i.seen)}>
          <a href="/inbox">Inbox</a>
        </c2-indicator>
        <c2-avatar name={user?.name} />
      </div>
    </c2-header>
    <div slot="navigation" class="rail">
      <p class="eyebrow">Study desk</p>
      {#each nav as k, i}
        {#if k === 'inbox'}<c2-separator />{/if}
        <a href={'/' + k} aria-current={path === k ? 'page' : undefined}>
          <span>
            {['⌂', '☷', '＋', '▥', '✎', '◷', '↗', '✉', '⚙', '◇', '?'][
              Object.keys(routes).indexOf(k)
            ]}
          </span>{routes[k]}
        </a>
      {/each}
      <div class="identity">
        {user?.name}<small>{user?.role}</small><c2-button
          onclick={() =>
            run(async () => {
              await api('auth/sign-out', {})
              location.assign('/login')
            })}
        >
          Sign out
        </c2-button>
      </div>
    </div>
    <div class="page">
      {#if data.status !== 200}
        <c2-status-panel
          heading={data.status === 403 ? 'Access restricted' : 'Page not found'}
          description="Return to your study desk."
        >
          <a slot="actions" href="/home">Home</a><a
            slot="actions"
            href="/requests"
          >
            Requests
          </a>
        </c2-status-panel>
      {:else}
        <c2-page-header>
          <h1>{routes[path]}</h1>
          {#if ['home', 'requests', 'board'].includes(path)}<c2-button
              slot="actions"
              id="start-request"
              class="primary"
              onclick={() => go('/new')}
            >
              New request
            </c2-button>{/if}
        </c2-page-header>
        {@render feedback()}
        {#if loading && path === 'requests' && rows.length}
          <div class="refreshing"><c2-skeleton style="height:4px" /></div>
        {:else if loading}<c2-skeleton style="height:48px" />{/if}
        {#if workspace === path}
          {#if path === 'home'}
            {#if ready}
              <div class="hero">
                <div>
                  <p class="eyebrow">All requests</p>
                  <strong class="big">
                    <c2-format-number value={total} />
                  </strong>
                  <p>Across your study desk</p>
                </div>
                <div>
                  <h2>
                    {pct}% complete
                    <c2-toggletip label="Goal help">
                      Complete requests divided by all requests.
                    </c2-toggletip>
                  </h2>
                  <c2-bullet-chart
                    label-field="kpi"
                    target-field="target"
                    bands-field="bands"
                    data={[
                      {
                        kpi: 'Completion',
                        actual: pct,
                        target: program.goal,
                        bands: [50, 75, 100],
                      },
                    ]}
                  >
                    <c2-chart-series field="actual" label="Actual" />
                  </c2-bullet-chart>
                  <p>Program goal · {program.goal}%</p>
                </div>
              </div>
              {#if !total}{#if guide}<c2-button
                    onclick={() => {
                      guide = false
                      localStorage.setItem('guide:' + user.id, 'yes')
                    }}
                  >
                    Dismiss guide
                  </c2-button><c2-beacon
                    ondismiss={() => {
                      guide = false
                      localStorage.setItem('guide:' + user.id, 'yes')
                    }}
                  >
                    <c2-tour-step
                      target="#start-request"
                      heading="Plan your first lesson"
                    >
                      Start with a topic you want to practice. Pick a course and
                      choose a time that works for you.
                    </c2-tour-step>
                  </c2-beacon>{/if}{@render empty()}
              {:else}
                <section>
                  <h2>Requests by stage</h2>
                  <div class="stats">
                    {#each stages as stage, i}<div
                        style:border-color={colors[i]}
                      >
                        <small>{stage}</small><strong>
                          {(
                            totals.find((t) => t.stage === stage)?.count || 0
                          ).toLocaleString()}
                        </strong>
                      </div>{/each}
                  </div>
                  <c2-bar-chart
                    orientation="horizontal"
                    label-field="stage"
                    data={stages.map((stage, i) => ({
                      stage,
                      v0: 0,
                      v1: 0,
                      v2: 0,
                      v3: 0,
                      ['v' + i]:
                        totals.find((t) => t.stage === stage)?.count || 0,
                    }))}
                  >
                    {#each stages as stage, i}<c2-chart-series
                        field={'v' + i}
                        label={stage}
                        color={colors[i]}
                      />{/each}
                  </c2-bar-chart><a href="/requests">Open requests →</a>
                </section>
              {/if}{/if}
          {:else if path === 'requests'}
            <div class="line">
              <c2-search-field
                aria-label="Search titles"
                placeholder="Search titles"
                value={q}
                oninput={(e) => {
                  const value = e.currentTarget.value
                  pendingQuery = value
                  clearTimeout(timer)
                  timer = setTimeout(() => queue({ page: 1, q: value }), 60)
                }}
              />
              <c2-button
                onclick={() =>
                  queue({
                    order: (pendingOrder ?? order) === 'asc' ? 'desc' : 'asc',
                    page: 1,
                  })}
              >
                Title {order === 'asc' ? '↑' : '↓'}
              </c2-button>
              <c2-button onclick={refresh}>Refresh</c2-button>
              <small>{count.toLocaleString()} requests</small>
            </div>
            {#if rows.length}
              <div
                class="queue"
                data-ready={(ready && rendered) || undefined}
                data-query={q}
                data-first={rows[0].id}
                data-page={num}
                data-pinned={rows.filter((r) => r.pinned).length}
              >
                <c2-table
                  bind:this={grid}
                  cellPart={stagePart}
                  onrange-change={() => (rendered = true)}
                  style="height: min(54vh,560px)"
                  row-key="id"
                  virtual="always"
                  overscan={2}
                  selection="multiple"
                  checkbox-selection
                  {rows}
                  value={selected}
                  columns={queueColumns}
                  rowHeight={44}
                  resizable={false}
                  onselection-change={(e) => (selected = e.detail.value)}
                  onrow-activate={(e) => openRow(e.detail.row)}
                />
              </div>
              <c2-pagination
                page={num}
                pageSize={100}
                totalItems={count}
                hide-page-size
                onpage-change={(e) => queue({ page: e.detail.page })}
              />
              <c2-action-bar
                open={!!selected.length}
                count={selected.length}
                onclear={() => (selected = [])}
              >
                <c2-button
                  onclick={() => run(() => pin(selected.map(Number), true))}
                >
                  Pin selected
                </c2-button>
              </c2-action-bar>
            {:else if ready}{#if q}<c2-status-panel
                  heading="No matching titles"
                >
                  <c2-button
                    slot="actions"
                    onclick={() => queue({ q: '', page: 1 })}
                  >
                    Clear search
                  </c2-button>
                </c2-status-panel>{:else}{@render empty()}{/if}{/if}
            {#if record && (params.has('id') || optimistic)}
              <c2-sheet
                open
                label="Request details"
                onclose={() => {
                  if (!record || path !== 'requests') return
                  optimistic = true
                  record = null
                  queue()
                  grid?.focus()
                }}
              >
                <div slot="title">
                  Request #{record.id}
                  <c2-copy-button value={String(record.id)} />
                </div>
                <h2 id="subject">{record.title}</h2>
                <c2-badge>{record.stage}</c2-badge>
                <p>{record.course} · {record.minutes} minutes</p>
                <p>{record.preferred}</p>
                <c2-separator />
                <p>{record.detail || 'No additional detail'}</p>
                <div class="line">
                  {#each ['notes', 'activity', ...(staff ? ['board', 'schedule'] : [])] as area}<a
                      href={link(area, record.id)}
                    >
                      {routes[area]}
                    </a>{/each}
                </div>
              </c2-sheet>{/if}
          {:else if path === 'new'}
            <section>
              <c2-steps
                steps={[{ label: 'Details' }, { label: 'Review' }]}
                current={review ? 1 : 0}
              />
              {#if !review}
                <c2-fieldset legend="What would you like to study?">
                  <c2-form-field label="Title">
                    <c2-text-field
                      aria-label="Title"
                      placeholder="What are you working on?"
                      value={title}
                      maxlength="150"
                      oninput={(e) => (title = e.currentTarget.value)}
                    />
                  </c2-form-field>
                  <c2-form-field label="Course">
                    <c2-autocomplete
                      aria-label="Course"
                      suggestions={courses}
                      value={course}
                      oninput={(e) => (course = e.currentTarget.value)}
                      onsuggestion-select={(e) =>
                        (course = e.currentTarget.value)}
                    />
                  </c2-form-field>
                  <div class="fields">
                    <c2-form-field label="Minutes">
                      <c2-duration-input
                        aria-label="Minutes"
                        unit="m"
                        min={900}
                        max={7200}
                        step={60}
                        value={minutes * 60}
                        onchange={(e) => (minutes = e.currentTarget.value / 60)}
                      />
                    </c2-form-field>
                    <c2-form-field label="Preferred date">
                      <c2-date-input
                        aria-label="Preferred date"
                        value={date}
                        onchange={(e) => (date = e.currentTarget.value)}
                      />
                    </c2-form-field>
                  </div>
                  <c2-time-slot-picker
                    label="Preferred time · UTC"
                    time-zone="UTC"
                    {date}
                    slots={['09:00', '11:00', '14:00', '16:00'].map((t) => ({
                      start: date + 'T' + t + ':00Z',
                    }))}
                    value={date + 'T' + time + ':00Z'}
                    onchange={(e) =>
                      (time = e.currentTarget.value.slice(11, 16))}
                    ondate-change={(e) => (date = e.detail.date)}
                  />
                  <c2-form-field label="Detail (optional)">
                    <c2-textarea
                      aria-label="Detail"
                      value={detail}
                      oninput={(e) => (detail = e.currentTarget.value)}
                    />
                  </c2-form-field>
                </c2-fieldset>
                <c2-button
                  class="primary"
                  onclick={() => {
                    review = !!(
                      title.trim() &&
                      courses.includes(course) &&
                      minutes >= 15 &&
                      minutes <= 120 &&
                      date &&
                      time
                    )
                    error = review
                      ? ''
                      : 'Enter a title, listed course and 15–120 minutes.'
                  }}
                >
                  Review
                </c2-button>
              {:else}<c2-card>
                  <h2>{title}</h2>
                  <p>{course} · {minutes} minutes</p>
                  <p>{date} at {time}</p>
                  <p>{detail}</p>
                </c2-card>
                <div class="line">
                  <c2-button onclick={() => (review = false)}>
                    Edit
                  </c2-button><c2-button
                    class="primary"
                    running={busy}
                    onclick={send}
                  >
                    Submit request
                  </c2-button>
                </div>{/if}
            </section>
          {:else if path === 'board'}
            <p>
              Recent requests · Drag a card or press Space and use the arrow
              keys.
            </p>
            <div class="line">
              {#each stages as stage, i}<c2-button
                  onclick={() =>
                    document
                      .getElementById('lane' + i)
                      ?.scrollIntoView({ block: 'nearest', inline: 'start' })}
                >
                  {stage}
                </c2-button>{/each}
            </div>
            <div class="scroll">
              <c2-kanban
                editable
                item-key="id"
                column-field="stage"
                label-field="title"
                description-field="course"
                items={rows.map((r) => ({ ...r, id: String(r.id) }))}
                oncard-move={(e) => {
                  e.preventDefault()
                  run(() =>
                    move(e.detail.key, e.detail.toColumn, e.detail.fromColumn),
                  )
                }}
              >
                {#each stages as stage, i}<c2-kanban-column
                    id={'lane' + i}
                    column-id={stage}
                    label={stage}
                  >
                    <strong slot="header" style:color={colors[i]}>
                      {stage} · {rows.filter((r) => r.stage === stage).length}
                    </strong>
                  </c2-kanban-column>{/each}
              </c2-kanban>
            </div>
          {:else if ['notes', 'schedule', 'activity'].includes(path)}
            {#if record}
              <section>
                <small>
                  Request #{record.id} ·
                  <strong style:color={colors[stages.indexOf(record.stage)]}>
                    {record.stage}
                  </strong>
                  · {record.course}
                </small><c2-truncate expandable>{record.title}</c2-truncate>
                <c2-native-select
                  aria-label="Request"
                  options={[
                    record,
                    ...rows.filter((r) => r.id !== record.id),
                  ].map((r) => ({ value: String(r.id), label: r.title }))}
                  value={String(record.id)}
                  onchange={(e) => go(link(path, e.currentTarget.value))}
                />
                {#if path === 'notes'}
                  {#if conflict}<c2-card>
                      <h2>Latest saved notes</h2>
                      <p>{conflict.notes || 'No notes'}</p>
                      <p>
                        Your draft remains in the editor. Reload to discard it
                        or compare and merge before saving.
                      </p>
                      <c2-button
                        onclick={() => {
                          record = { ...record, revision: conflict.revision }
                          conflict = null
                          error = ''
                          notice = 'Review the merged draft before saving.'
                        }}
                      >
                        Keep draft for merging
                      </c2-button>
                    </c2-card>{/if}
                  {#key record.id}<c2-rich-text-editor
                      bind:this={editor}
                      aria-label="Lesson notes"
                      label="Lesson notes"
                      value={record.notes}
                      readOnly={!staff}
                      placeholder="Summarize what you practiced…"
                    />{/key}
                  {#if staff}<div class="line">
                      <c2-button
                        class="primary"
                        onclick={() =>
                          run(async () => {
                            await api('notes', {
                              id: record.id,
                              notes: editor.value,
                              revision: record.revision,
                            })
                            await refresh()
                            notice = 'Notes saved'
                          })}
                      >
                        Save notes
                      </c2-button><c2-button
                        onclick={() =>
                          run(async () => {
                            await refresh()
                            editor.value = record.notes
                          })}
                      >
                        Reload notes
                      </c2-button>
                    </div>{/if}
                {:else if path === 'schedule'}
                  <div class="fields">
                    <c2-native-select
                      aria-label="Room"
                      options={opts(rooms)}
                      value={room}
                      onchange={(e) => (room = e.currentTarget.value)}
                    />
                    <c2-date-input
                      aria-label="Booking date"
                      value={date}
                      onchange={(e) =>
                        run(() => showDay(e.currentTarget.value))}
                    />
                    <c2-time-input
                      aria-label="Start time"
                      value={time}
                      onchange={(e) => (time = e.currentTarget.value)}
                    />
                  </div>
                  <c2-button
                    class="primary"
                    onclick={() => {
                      const s = date + 'T' + time
                      book(
                        record.id,
                        room,
                        s,
                        new Date(
                          Date.parse(s) + 60000 * record.minutes,
                        ).toISOString(),
                      )
                    }}
                  >
                    Save booking
                  </c2-button>
                  <div class="scroll">
                    <c2-scheduler
                      editable
                      view="day"
                      scroll-time={time}
                      {date}
                      time-zone="UTC"
                      resources={rooms.map((id) => ({ id, label: id }))}
                      events={events.map((e) => ({
                        id: String(e.request),
                        resource: e.room,
                        title: e.title,
                        color: colors[stages.indexOf(e.stage)],
                        start: e.starts.slice(0, 16),
                        end: e.ends.slice(0, 16),
                      }))}
                      onevent-change={({ detail: d }) =>
                        book(
                          d.event.id,
                          d.resource.id || d.resource,
                          d.start,
                          d.end,
                        )}
                      onrange-select={({ detail: d }) =>
                        book(
                          record.id,
                          d.resource.id || d.resource,
                          d.start,
                          d.end,
                        )}
                      ondate-change={(e) => run(() => showDay(e.detail.date))}
                      onevent-click={(e) => go(link(path, e.detail.event.id))}
                    />
                  </div>
                  <h2>Sessions on {date} · UTC</h2>
                  {#each events
                    .filter((e) => e.starts.startsWith(date))
                    .sort( (a, b) => a.starts.localeCompare(b.starts) ) as session}
                    <div
                      class="session"
                      style:border-color={colors[stages.indexOf(session.stage)]}
                    >
                      <small>
                        {session.starts.slice(11, 16)} · {session.room} · {session.stage}
                      </small><a href={link(path, session.request)}>
                        {session.title}
                      </a>
                    </div>
                  {:else}<p>
                      No rooms reserved yet. Choose a time above.
                    </p>{/each}
                {:else}
                  <c2-state-timeline
                    states={stages.map((value, i) => ({
                      value,
                      tone: ['warning', 'primary', 3, 'success'][i],
                    }))}
                    series={[
                      {
                        label: 'Stage',
                        segments: record.events
                          .filter((e) => stages.includes(e.action))
                          .map((e) => ({ start: e.at, state: e.action })),
                      },
                    ]}
                    end={Date.now()}
                  />
                  <c2-timeline>
                    {#each record.events as event}<c2-timeline-item>
                        <strong>{event.action}</strong>
                        <p>
                          {event.actor} · <c2-relative-time date={event.at} />
                        </p>
                      </c2-timeline-item>{/each}
                  </c2-timeline>
                {/if}
                <a href={link('requests', record.id)}>View request →</a>
              </section>
            {:else if ready}{@render empty()}{/if}
          {:else if path === 'inbox'}
            {#if inbox.length}<section>
                <c2-notification-center
                  notifications={inbox.map((i) => ({
                    id: i.id,
                    title: i.message,
                    time: i.at,
                    read: i.seen,
                    href: link('requests', i.request),
                  }))}
                  onread-change={(e) =>
                    run(async () => {
                      for (const id of e.detail.ids)
                        await api('read', { id, seen: e.detail.read })
                      await poll()
                    })}
                />
              </section>
            {:else if ready}{@render empty()}{/if}
          {:else if path === 'settings' && ready}
            <section>
              <div class="line">
                <c2-avatar name={user.name} />
                <div>
                  <h2>{user.name}</h2>
                  {user.email}
                </div>
              </div>
              <c2-form>
                <c2-switch
                  checked={prefs.live}
                  onchange={(e) => {
                    prefs.live = e.currentTarget.checked
                    dirty = true
                  }}
                >
                  Live inbox indicator
                </c2-switch>
                <c2-form-field label="Default request order">
                  <c2-select
                    aria-label="Default request order"
                    selectedValue={prefs.ordering}
                    onchange={(e) => {
                      prefs.ordering = e.currentTarget.selectedValue
                      dirty = true
                    }}
                  >
                    {#each ['recent', 'asc', 'desc'] as value}<c2-list-item
                        {value}
                      >
                        {{
                          recent: 'Newest requests',
                          asc: 'Title A–Z',
                          desc: 'Title Z–A',
                        }[value]}
                      </c2-list-item>{/each}
                  </c2-select>
                </c2-form-field>
              </c2-form>
              <c2-save-bar
                open={dirty && !discard}
                onsave={() =>
                  run(async () => {
                    await api('settings', prefs)
                    dirty = false
                    await refresh()
                    notice = 'Preferences saved'
                  })}
                ondiscard={() => {
                  next = null
                  discard = true
                }}
              />
            </section>
          {:else if path === 'admin' && ready}
            <div class="fields">
              <section>
                <h2>Scoring</h2>
                <c2-json-form
                  bind:this={goal}
                  {schema}
                  value={{ goal: program.goal }}
                />
                <c2-tier-editor
                  bind:this={tiers}
                  tiers={program.bands.length
                    ? program.bands
                    : [
                        { upTo: 60, value: 'Developing' },
                        { upTo: null, value: 'On track' },
                      ]}
                />
                <c2-button
                  class="primary"
                  onclick={() =>
                    run(async () => {
                      await api('admin', {
                        goal: Number(goal.value.goal),
                        bands: tiers.tiers,
                      })
                      await refresh()
                      notice = 'Program saved'
                    })}
                >
                  Save program
                </c2-button>
              </section>
              <section>
                <h2>Export schema</h2>
                <c2-schema-tree {schema} /><c2-secret-field
                  label="Local example key"
                  value="cedar-example-local-42"
                /><c2-json-viewer data={program} label="Sample export" />
              </section>
            </div>
          {:else if path === 'help'}
            <section>
              <h2>How completion is scored</h2>
              <c2-math value="100 × complete / total" />
              <p>
                The percentage of all requests that have reached Complete. <c2-citation
                  index={1}
                  source-title="Cedar program guide"
                  snippet="A completed lesson counts once."
                  href="/home"
                />
              </p>
              <h2>Keyboard shortcuts</h2>
              <c2-shortcut-sheet
                inline
                shortcuts={[
                  { keys: 'ctrl+k', description: 'Commands' },
                  { keys: 'escape', description: 'Close details' },
                ]}
              />
              <p>
                Press <c2-kbd>Ctrl</c2-kbd> + <c2-kbd>K</c2-kbd> to switch screens.
              </p>
            </section>
            <section>
              <h2>Practice worksheet</h2>
              <p>Preview a text file on this device. Nothing is sent.</p>
              <c2-upload
                bind:this={upload}
                accept=".txt"
                onfiles-selected={readFile}
              />
              {#if file}<c2-progress value={progress} /><c2-attachment
                  name={file.name}
                  size={file.size}
                  removable
                  onattachment-remove={() => {
                    upload.clear()
                    file = null
                  }}
                />
                <pre>{preview}</pre>{/if}
            </section>
          {/if}
        {/if}
      {/if}
    </div>
  </c2-app-shell>
  <c2-modal
    open={palette}
    label="Commands"
    onclose={() => {
      palette = false
      commands?.clear()
    }}
  >
    <c2-command
      bind:this={commands}
      label="Commands"
      oncommand-select={(e) => go('/' + e.detail.value)}
    >
      {#each nav as k}<c2-command-item value={k}>
          {routes[k]}
        </c2-command-item>{/each}
    </c2-command>
  </c2-modal>
  <c2-confirm-dialog
    open={discard}
    heading="Discard changes?"
    message="Your saved preferences will stay in place."
    confirm-label="Discard"
    destructive
    oncancel={() => (discard = false)}
    onconfirm={() => {
      discard = dirty = false
      prefs = { ...profile.prefs }
      if (next) go(next)
    }}
  />
{/if}
