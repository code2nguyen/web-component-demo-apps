<script>
  import { api, events } from './client.js'
  let { h, user, working, run, load, notify } = $props()
  let marks = $state([]),
    dialog = $state()
  $effect(() => {
    marks = h.marks
  })
  let editable = $derived(user.role === 'operator' && h.state === 'Open')
  function decide(state) {
    run(async () => {
      await api('decide', { id: h.id, state })
      await load()
      notify('Batch ' + state.toLowerCase())
    })
  }
</script>

<div class="row between">
  <div class="row">
    <span class="kicker">{h.press} / #{h.id}</span><c2-copy-button
      reveal="always"
      label="Copy hold ID"
      value={String(h.id)}
    ></c2-copy-button>{h.state}
  </div>
  <c2-link-button href={'/trace?id=' + h.id}>Inspect trace →</c2-link-button>
</div>
<h2>{h.title}</h2>
<div class="split">
  <div class="panel">
    <c2-image-annotator
      src="/proof.svg"
      alt="Upland tea sleeve"
      shapes={marks}
      tool="rect"
      readonly={!editable}
      selectable
      use:events={{ 'annotation-change': (e) => (marks = e.detail.shapes) }}
    ></c2-image-annotator>
    {#each marks as mark, i (mark.id)}
      <div class="row">
        <span>#{i + 1}</span>
        {#if editable}
          <c2-text-field
            class="grow"
            aria-label="Region label"
            placeholder="Describe defect"
            value={mark.label || ''}
            oninput={(e) =>
              (marks = marks.map((m) => (m.id === mark.id ? { ...m, label: e.target.value } : m)))}
          ></c2-text-field>
          <c2-button onclick={() => (marks = marks.filter((m) => m.id !== mark.id))}>Remove</c2-button>
        {:else}{mark.label || mark.type}{/if}
      </div>
    {/each}
    {#if editable}
      <p class="muted">Draw on the proof or add a box, then label the defect.</p>
      <div class="row between">
        <c2-button
          onclick={() =>
            (marks = [
              ...marks,
              {
                id: crypto.randomUUID(),
                type: 'rect',
                x: 370,
                y: 120,
                w: 100,
                h: 80,
                stroke: 5,
                color: '#ff6633',
              },
            ])}
        >
          Add box
        </c2-button>
        <c2-button
          variant="primary"
          disabled={working}
          onclick={() =>
            run(async () => {
              await api('marks', { id: h.id, marks })
              notify('Proof saved')
            })}
        >
          Save proof
        </c2-button>
      </div>
    {/if}
  </div>
  <div class="panel">
    <h2>Batch {h.month}</h2>
    <div class="row between">
      <span>{h.defects} defects</span><span>{h.sheets.toLocaleString()} sheets</span>
    </div>
    <c2-document-checklist
      disabled
      requirements={[
        { id: 'proof', label: 'Label proof', status: 'uploaded' },
        { id: 'log', label: 'Press log', status: 'uploaded' },
      ]}
    ></c2-document-checklist>
    {#if user.role === 'lead' && h.state === 'Open'}
      <div class="row">
        <c2-button variant="primary" onclick={() => decide('Released')}>Release batch</c2-button><c2-button
          onclick={() => dialog.show()}
        >
          Reject
        </c2-button>
      </div>
      <c2-confirm-dialog
        bind:this={dialog}
        destructive
        heading="Reject batch?"
        confirmLabel="Reject"
        use:events={{ confirm: () => decide('Rejected') }}
      ></c2-confirm-dialog>
    {/if}
  </div>
</div>
