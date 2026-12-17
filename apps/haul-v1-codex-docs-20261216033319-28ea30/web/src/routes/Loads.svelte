<script>
  import { api } from '../lib/client.js'
  import { onMount } from 'svelte'
  let { write, notify } = $props()
  let q = $state(''),
    state = $state(''),
    sort = $state(''),
    list = $state(false),
    offset = $state(0),
    rows = $state.raw([]),
    total = $state(0),
    busy = $state(false),
    failure = $state(''),
    selected = $state([]),
    undo = [],
    toast,
    sequence = 0,
    timer
  let draft = $state(null),
    warning = $state(''),
    review = $state(false),
    saving = $state(false),
    confirm,
    done = $state([]),
    revision = $state(0)
  const options = Array.from({ length: 300 }, (_, i) => 'Depot ' + (i + 1))
  const cols = [
    { field: 'consignee', header: 'Consignee', width: 'minmax(100px,1fr)' },
    { field: 'weight', header: 'kg', width: '85px' },
    { field: 'status', header: 'State', cellSlot: true, width: '90px' },
  ]
  function read() {
    const u = new URLSearchParams(location.search)
    q = u.get('q') || ''
    state = u.get('state') || ''
    sort = u.get('sort') || ''
    list = u.has('list')
    offset = Number(u.get('offset')) || 0
    load(false, false)
  }
  onMount(() => {
    read()
    if (write)
      api('duties').then(
        (v) =>
          (done = v || [
            { id: 'manifest', label: 'Verify manifest' },
            { id: 'gate', label: 'Check gate' },
          ]),
      )
    return () => {
      clearTimeout(timer)
      sequence++
    }
  })
  async function load(push = true, reset = true) {
    clearTimeout(timer)
    const n = ++sequence
    if (reset) offset = 0
    const params = new URLSearchParams({
      q,
      state,
      sort,
      offset,
      ...(list ? { list: 1 } : {}),
    })
    if (push) history.pushState(history.state, '', '/?' + params)
    busy = true
    failure = ''
    if ((push || reset) && selected.length) selected = []
    try {
      const result = await api('loads?' + params)
      if (n !== sequence) return
      rows = result.rows.map((row) => ({
        ...row,
        status: row.flagged ? '⚑ Flagged' : row.state,
      }))
      total = result.total
      revision++
    } catch (e) {
      if (n === sequence) failure = e.message
    } finally {
      if (n === sequence) busy = false
    }
  }
  function search(e) {
    q = e.currentTarget.value
    sequence++
    clearTimeout(timer)
    timer = setTimeout(load, 240)
  }
  function edit(row) {
    draft = { ...row }
    review = false
    warning = ''
  }
  async function save() {
    if (saving) return
    saving = true
    try {
      await api('edit', draft)
      draft = null
      notify('Route saved')
      await load(false, false)
    } catch (e) {
      warning = e.message
      review = false
    } finally {
      saving = false
    }
  }
  async function flag(ids, flagged) {
    if (!ids.length) return
    const before = rows
    rows = rows.map((r) =>
      ids.includes(r.id)
        ? { ...r, flagged, status: flagged ? '⚑ Flagged' : r.state }
        : r,
    )
    selected = []
    try {
      await api('flag', { ids, flagged })
      if (flagged) {
        undo = ids
        toast.show({
          message: 'Flagged for inspection',
          actionLabel: 'Undo',
          duration: 9000,
        })
      }
    } catch (e) {
      rows = before
      notify(e.message)
    }
  }
</script>

<svelte:window onpopstate={read} />
<div
  class="stack"
  data-revision={revision}
  data-flags={rows.filter((r) => r.flagged).length}
>
  <div class="row">
    <c2-search-field
      data-query={q}
      placeholder="Find consignee"
      aria-label="Find consignee"
      value={q}
      oninput={search}
      onclear={search}
    ></c2-search-field>
    <c2-select
      style="width:138px"
      aria-label="State"
      value={[state || 'all']}
      onchange={(e) => {
        const v = e.currentTarget.value[0]
        state = v === 'all' ? '' : v
        load()
      }}
    >
      {#each ['all', 'open', 'closed'] as v}<c2-list-item value={v}>
          {v}
        </c2-list-item>{/each}
    </c2-select>
    <c2-button
      onclick={() => {
        sort = sort === 'asc' ? 'desc' : 'asc'
        load()
      }}
    >
      Weight {sort === 'asc' ? '↑' : sort === 'desc' ? '↓' : '↕'}
    </c2-button>
    <c2-button
      onclick={() => {
        list = !list
        load()
      }}
    >
      {list ? 'Grid' : 'List'}
    </c2-button>
    <c2-button onclick={() => load(false, false)}>Refresh</c2-button>
    {#if write}<c2-button
        disabled={!selected.length}
        onclick={() => flag(selected, true)}
      >
        Flag selected
      </c2-button>{/if}
  </div>
  <div class="row">
    <c2-format-number value={total}></c2-format-number> loads
    <c2-status-light pulse={busy}>
      {busy ? 'Searching' : state || 'All states'}
    </c2-status-light>
  </div>
  <div class="results">
    {#if failure}<c2-status-panel heading="Search failed" description={failure}>
        <c2-button slot="actions" onclick={() => load()}>Retry</c2-button>
      </c2-status-panel>
    {:else if busy && !rows.length}{#each Array(10) as _}<c2-skeleton
          style="display:block;height:42px"
        ></c2-skeleton>{/each}
    {:else if !rows.length}<c2-status-panel heading="No matches">
        <c2-button
          slot="actions"
          onclick={() => {
            q = state = ''
            load()
          }}
        >
          Clear filters
        </c2-button>
      </c2-status-panel>
    {:else if list}<c2-virtual-list
        style="height:460px;--c2-virtual-list__item--height:56px"
        item-height="56"
        items={rows}
        label-field="consignee"
        description-field="destination"
        item-key="id"
        virtual="always"
        onitem-click={(e) => edit(e.detail.item)}
      ></c2-virtual-list>
    {:else}
      <c2-table
        {rows}
        columns={cols}
        row-key="id"
        selection={write ? 'multiple' : 'none'}
        checkbox-selection={write}
        value={selected.map(String)}
        onselection-change={(e) =>
          (selected = e.detail.rows.filter((r) => !r.flagged).map((r) => r.id))}
        onrow-activate={(e) => edit(e.detail.row)}
      >
        {#each rows as row, i}<c2-badge slot={'cell:' + i + ':status'}>
            {row.status}
          </c2-badge>{/each}
      </c2-table>
    {/if}
    {#if busy && rows.length}<c2-skeleton
        style="position:absolute;inset:0;opacity:.5;pointer-events:none"
      ></c2-skeleton>{/if}
  </div>
  <div class="row">
    <c2-button
      disabled={!offset}
      onclick={() => {
        offset -= list ? 1000 : 10
        load(true, false)
      }}
    >
      Previous
    </c2-button>{offset + 1}–{offset + rows.length}
    <c2-button
      disabled={offset + rows.length >= total}
      onclick={() => {
        offset += list ? 1000 : 10
        load(true, false)
      }}
    >
      Next
    </c2-button>
  </div>
  {#if write}<c2-card>
      <c2-fieldset legend="Dispatch checklist">
        <c2-todo-list
          heading="Duties"
          tasks={done}
          ontasks-change={async (e) => {
            done = e.detail.tasks
            await api('duties', done)
          }}
        ></c2-todo-list>
      </c2-fieldset>
    </c2-card>{/if}
</div>
<c2-toast-region bind:this={toast} ontoast-action={() => flag(undo, false)}
></c2-toast-region>
<c2-sheet label="Route" open={!!draft} hide-close no-backdrop-close no-escape>
  {#if draft}
    <div class="stack route-content">
      <h2>Load #{draft.id}</h2>
      <c2-truncate expandable title={draft.consignee}>
        {draft.consignee}
      </c2-truncate>
      <c2-badge>{draft.status}</c2-badge>
      {#if warning}<c2-banner message={warning}></c2-banner>{/if}
      {#if write}<c2-steps
          steps={[{ label: 'Edit' }, { label: 'Review' }]}
          current={review ? 1 : 0}
        ></c2-steps>{/if}
      {#if review || !write}<p>
          {draft.destination} • {draft.note || 'No note'}
        </p>
        {#if write}<c2-button onclick={() => (review = false)}>
            Back
          </c2-button><c2-button disabled={saving} onclick={save}>
            Save route
          </c2-button>{/if}
      {:else}
        <c2-autocomplete
          aria-label="Destination"
          required
          suggestions={options}
          value={draft.destination}
          oninput={(e) => (draft.destination = e.currentTarget.value)}
          onchange={(e) => (draft.destination = e.currentTarget.value)}
        ></c2-autocomplete>
        <c2-textarea
          data-note={draft.note}
          aria-label="Driver note"
          placeholder="Driver note"
          value={draft.note || ''}
          oninput={(e) => (draft.note = e.currentTarget.value)}
        ></c2-textarea>
        <c2-button
          disabled={!options.includes(draft.destination)}
          onclick={() => (review = true)}
        >
          Review
        </c2-button>{/if}
      <c2-button onclick={() => (write ? confirm.show() : (draft = null))}>
        {write ? 'Discard' : 'Close'}
      </c2-button>
    </div>{/if}
</c2-sheet>
<c2-confirm-dialog
  bind:this={confirm}
  heading="Discard changes?"
  confirm-label="Discard edits"
  onconfirm={() => (draft = null)}
></c2-confirm-dialog>

<style>
  @media (prefers-reduced-motion: no-preference) {
    .route-content {
      animation: arrival 240ms ease-out;
    }
    @keyframes arrival {
      from {
        opacity: 0;
        transform: translateX(12px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }
  }
  c2-card {
    content-visibility: auto;
    contain-intrinsic-size: auto 270px;
  }
  .results {
    min-height: 450px;
    position: relative;
  }
  c2-sheet {
    --c2-sheet--width: min(420px, 100vw);
  }
</style>
