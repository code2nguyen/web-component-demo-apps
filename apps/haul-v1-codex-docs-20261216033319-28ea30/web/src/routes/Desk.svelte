<script>
  import './extras.js'
  import { onMount } from 'svelte'
  import { api } from '../lib/client.js'
  let { page, write, profile, apply, notify } = $props()
  let ready = $state(false),
    err = $state(''),
    messages = $state.raw([]),
    chat,
    shifts = $state.raw([]),
    date = $state(new Date().toISOString().slice(0, 10)),
    title = $state(''),
    start = $state('09:00'),
    active = $state(''),
    cells = $state.raw([]),
    sheet,
    saveQueue = Promise.resolve()
  let stats = $state.raw([]),
    progress = $state(0),
    history = $state.raw([]),
    prefs = $state({ ...profile }),
    dirty = $state(false),
    config = $state.raw({
      depot: 'Central',
      site: '1234',
      labels: { region: 'East' },
    }),
    schema,
    mask,
    pairs,
    editor
  const token = 'haul-demo-local-9246'
  async function init() {
    try {
      err = ''
      if (page === 'Chat') messages = await api('chat')
      if (page === 'Shifts') shifts = (await api('shifts')) || []
      if (page === 'Capacity')
        cells = (await api('sheet')) || [['', '', '=SUM(A1:B1)']]
      if (page === 'Insights') stats = await api('insights')
      if (page === 'Account') history = await api('history')
      if (page === 'Admin') config = (await api('config')) || config
      ready = true
    } catch (e) {
      err = e.message
    }
  }
  onMount(() => {
    init()
    if (page === 'Chat') {
      const t = setInterval(init, 3000)
      return () => clearInterval(t)
    }
  })
  async function save(path, value) {
    try {
      err = ''
      await api(path, value)
      notify('Saved')
      return true
    } catch (e) {
      err = e.message
      return false
    }
  }
  async function shift(item) {
    const next = [...shifts.filter((s) => s.id !== item.id), item]
    if (await save('shifts', next)) {
      shifts = next
      title = active = ''
    }
  }
  function change() {
    const matrix = Array.from({ length: 12 }, (_, i) =>
      Array.from('ABCDEF', (c) => sheet.getInput(c + (i + 1))),
    )
    saveQueue = saveQueue.then(() => save('sheet', matrix))
  }
  async function download() {
    progress = 15
    try {
      const summary = await api('insights')
      progress = 75
      const a = document.createElement('a')
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(summary)], { type: 'application/json' }),
      )
      a.download = 'delays.json'
      a.click()
      progress = 100
    } catch (e) {
      err = e.message
      progress = 0
    }
  }
  function upload(e) {
    const reader = new FileReader()
    reader.onload = () => {
      prefs.portrait = reader.result
      dirty = true
    }
    reader.readAsDataURL(e.detail.files[0])
  }
  async function configure() {
    try {
      const labels = JSON.parse(editor.value.labels)
      const fromPairs = Object.fromEntries(
        pairs.entries.map((v) => [v.key, v.value]),
      )
      const next = {
        depot: schema.value.depot,
        site: mask.rawValue,
        labels:
          editor.value.labels === JSON.stringify(config.labels)
            ? fromPairs
            : labels,
      }
      if (await save('config', next)) config = next
    } catch {
      err = 'Check label JSON'
    }
  }
</script>

<div class="stack">
  {#if err}<c2-banner message={err}>
      <c2-button slot="actions" onclick={init}>Retry</c2-button>
    </c2-banner>{/if}
  {#if !ready}<c2-skeleton></c2-skeleton>
  {:else if page === 'Shifts'}
    <c2-date-strip value={date} onchange={(e) => (date = e.currentTarget.value)}
    ></c2-date-strip>
    {#if write}<div class="row">
        <c2-text-field
          placeholder="Shift title"
          aria-label="Shift title"
          value={title}
          oninput={(e) => (title = e.currentTarget.value)}
        ></c2-text-field>
        <c2-time-input
          max="23:00"
          aria-label="Start"
          value={start}
          oninput={(e) => (start = e.currentTarget.value)}
        ></c2-time-input>
        <c2-button
          disabled={!title.trim() || !start || start > '23:00'}
          onclick={() =>
            shift({
              id: active || crypto.randomUUID(),
              date,
              title,
              start,
              end:
                String(+start.slice(0, 2) + 1).padStart(2, '0') +
                start.slice(2),
            })}
        >
          {active ? 'Update shift' : 'Add shift'}
        </c2-button>
      </div>{/if}
    <div style="overflow:auto">
      <c2-week-planner
        style="display:block;min-width:720px"
        {date}
        events={shifts}
        editable={write}
        onevent-change={(e) =>
          shift({ ...e.detail.event, ...e.detail.changes })}
        onevent-click={(e) => {
          const s = e.detail.event
          title = s.title
          active = s.id
          date = s.date
          start = s.start
        }}
      ></c2-week-planner>
    </div>
  {:else if page === 'Chat'}
    <c2-status-light pulse>
      Live • refreshes every 3 seconds
    </c2-status-light><c2-chat-message-list
      label="Handover"
      style="height:300px"
    >
      {#each messages as m (m.id)}<c2-chat-message>
          <b slot="title">{m.actor}</b><span slot="message">
            {m.body}
          </span><c2-relative-time slot="footer-time" date={m.created}
          ></c2-relative-time>
        </c2-chat-message>{/each}
      <p slot="empty">No updates yet</p>
    </c2-chat-message-list>
    {#if messages.length}{@const m = messages.at(-1)}
      <c2-reaction-bar
        readonly={!write}
        reactions={[{ emoji: '👍', count: m.likes.length }]}
        onreaction-change={async () => {
          await save('like', { id: m.id })
          init()
        }}
      ></c2-reaction-bar>{/if}
    {#if write}<c2-chat-input
        bind:this={chat}
        placeholder="Leave a handover"
        enter-behavior="submit"
        onsubmit-message={async (e) => {
          if (await save('chat', { id: crypto.randomUUID(), body: e.detail })) {
            chat.value = ''
            init()
          }
        }}
      ></c2-chat-input>{/if}
    <c2-notification-center
      notifications={messages
        .map((m) => ({
          id: m.id,
          title: m.actor,
          body: m.body,
          time: m.created,
        }))
        .reverse()}
    ></c2-notification-center>
  {:else if page === 'Capacity'}
    <p>Inbound + outbound pallets • Edit A1 and B1 to calculate C1</p>
    <c2-spreadsheet
      bind:this={sheet}
      rows={12}
      columns={6}
      formula-bar
      readonly={!write}
      data={cells}
      oncell-change={change}
    ></c2-spreadsheet>
  {:else if page === 'Insights'}
    <h2>
      Overdue pickups · {stats.reduce((n, r) => n + r.count, 0)}
      <c2-toggletip label="Units">Calendar days since pickup</c2-toggletip>
    </h2>
    <c2-aging-table
      style="--c2-aging-table__as-of--color:#414c60;background:white;padding:12px;border-radius:8px;overflow:auto"
      data={stats.map((r) => ({
        customer: 'Depot',
        amount: r.count,
        dueDate: new Date(Date.now() - r.days * 86400000)
          .toISOString()
          .slice(0, 10),
      }))}
      buckets={[7, 14, 30]}
    ></c2-aging-table>
    <c2-boxplot-chart
      style="height:260px"
      data={[
        {
          label: 'Open',
          days: stats.flatMap((r) => Array(r.count).fill(r.days)),
        },
      ]}
      label-field="label"
    >
      <c2-chart-series field="days"></c2-chart-series>
    </c2-boxplot-chart>
    <c2-details label="Metric definitions">
      Only open loads due before today count. Whiskers summarize delay in days.
    </c2-details>
    <c2-button onclick={download}>Export JSON</c2-button>
    {#if progress}<c2-working-indicator
        label={progress === 100 ? 'Export complete' : 'Exporting'}
        state={progress === 100 ? 'done' : 'running'}
      ></c2-working-indicator><c2-progress max={100} value={progress}
      ></c2-progress>{/if}
    <c2-json-viewer data={stats}></c2-json-viewer>
  {:else if page === 'Account'}
    <c2-form>
      <c2-fieldset legend="Preferences">
        <c2-theme-select
          menu="never"
          show-label
          manual
          value={prefs.theme}
          ontheme-change={(e) => {
            prefs.theme = e.detail.value
            dirty = true
          }}
        ></c2-theme-select>
        {#if prefs.portrait}<img
            src={prefs.portrait}
            width="80"
            alt="Profile"
          />{/if}
        <c2-image-uploader
          accept="image/png"
          max-size="200000"
          onfiles-selected={upload}
        ></c2-image-uploader>
      </c2-fieldset>
    </c2-form>
    <c2-save-bar
      save-label="Save"
      open={dirty}
      warn-on-leave
      onsave={async () => {
        if (await save('account', prefs)) {
          apply({ ...prefs })
          dirty = false
        }
      }}
      ondiscard={() => {
        prefs = { ...profile }
        dirty = false
      }}
    ></c2-save-bar>
    <h2>Route history</h2>
    <c2-timeline>
      {#each history as h}<c2-timeline-item
          label={h.actor}
          timestamp={new Date(h.changed).toLocaleString()}
        >
          <c2-json-viewer data={h}></c2-json-viewer>
        </c2-timeline-item>{/each}
    </c2-timeline>
  {:else}
    <c2-json-form
      bind:this={schema}
      schema={{
        type: 'object',
        properties: { depot: { type: 'string', title: 'Depot name' } },
      }}
      value={{ depot: config.depot }}
    >
      <c2-json-field scope="depot"></c2-json-field>
    </c2-json-form>
    <c2-mask-input
      bind:this={mask}
      mask="9999"
      aria-label="Site"
      value={config.site}
    ></c2-mask-input>
    <c2-key-value-editor
      bind:this={pairs}
      entries={Object.entries(config.labels).map(([key, value]) => ({
        key,
        value,
      }))}
    ></c2-key-value-editor>
    <c2-json-form
      bind:this={editor}
      schema={{
        type: 'object',
        properties: {
          labels: { type: 'string', title: 'Labels JSON override' },
        },
      }}
      value={{ labels: JSON.stringify(config.labels) }}
    >
      <c2-json-field scope="labels" options={{ widget: 'textarea' }}
      ></c2-json-field>
    </c2-json-form>
    <c2-button onclick={configure}>Save integration</c2-button>
    <c2-secret-field label="Demo token" value={token}
    ></c2-secret-field><c2-copy-button
      value={token}
      oncopied={() => notify('Token copied')}
    ></c2-copy-button>
    <c2-json-viewer label="Export preview" data={config}></c2-json-viewer>
    <c2-code-viewer language="json" code={JSON.stringify(config, null, 2)}
    ></c2-code-viewer>
  {/if}
</div>
