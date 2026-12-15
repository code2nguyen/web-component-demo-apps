<script>
  import { activate } from "#lib/client.js";
  import { api, go, lender, money, accession } from "./client.js";
  /** @type {{params:Record<string,string>,shows:import("./domain").Exhibition[],edit:boolean,refresh:()=>Promise<void>}} */
  let { params, shows, edit, refresh } = $props();
  // Keep the initial option set small. Search covers every lender.
  let lenderQuery = $state("");
  const lenders = Array.from({ length: 600 }, (_, i) => ({
    id: i + 1,
    search: lender(i + 1).toLowerCase(),
  }));
  // Drawer navigation changes params but leaves the lender list intact.
  let lenderId = $derived(params.lender || "");
  let options = $derived.by(() => {
    const query = lenderQuery.toLowerCase();
    /** @type {Set<number>} */
    const matches = new Set();
    if (lenderId && !query) matches.add(Number(lenderId));
    for (const item of lenders) {
      if (item.search.includes(query)) matches.add(item.id);
      if (matches.size === 30) break;
    }
    return [...matches];
  });
  /** @type {import("./domain").CatalogRow[]} */
  let rows = $state.raw([]),
    count = $state(0),
    loading = $state(true),
    error = $state(""),
    retry = $state(0);
  /** @type {import("./domain").ObjectDetail|null} */
  let detail = $state.raw(null),
    events = $state(0),
    detailError = $state("");
  /** @type {number[]} */
  let selected = $state([]),
    choice = $state(""),
    room = $state("Gallery A"),
    busy = $state(false),
    undo = $state(),
    notice = $state(""),
    timer = 0;
  let drafts = $derived(shows.filter((s) => s.status === "Draft"));
  let draft = $derived(
    drafts.find((s) => s.id === choice) ||
      drafts.find((s) => s.title === "Tide") ||
      drafts[0],
  );
  let page = $derived(Number(params.page || 1));
  let query = $derived(
    String(
      new URLSearchParams({
        q: params.q || "",
        page: String(page),
        lender: params.lender || "",
        sort: params.sort || "",
      }),
    ),
  );
  let object = $derived(params.object);
  const record = $derived(
    detail || rows.find((row) => row.id === Number(object)),
  );
  /** @param {Record<string,unknown>} changes */
  function filter(changes, replace = false) {
    go({ ...params, page: null, ...changes }, replace);
  }
  $effect(() => {
    const url = "objects?" + query;
    retry;
    const abort = new AbortController();
    loading = true;
    error = "";
    api(url, null, abort.signal)
      .then((result) => {
        if (!abort.signal.aborted) {
          rows = result.data;
          count = result.count;
        }
      })
      .catch((e) => {
        if (!abort.signal.aborted) error = e.message;
      })
      .finally(() => {
        if (!abort.signal.aborted) loading = false;
      });
    return () => abort.abort();
  });
  $effect(() => {
    const id = object;
    detail = null;
    events = 0;
    detailError = "";
    if (!id) return;
    const abort = new AbortController();
    api("object?id=" + id, null, abort.signal)
      .then((data) => {
        if (!abort.signal.aborted) detail = data;
      })
      .catch((e) => {
        if (!abort.signal.aborted) detailError = e.message;
      });
    return () => abort.abort();
  });
  function close() {
    if (!object) return;
    const id = object;
    go({ ...params, object: null }, true);
    setTimeout(
      () =>
        document
          .getElementById("row" + id)
          ?.shadowRoot?.querySelector("button")
          ?.focus(),
      20,
    );
  }
  async function place(revert = false) {
    if (busy) return;
    busy = true;
    const show = revert ? undo.show : draft;
    const target = revert ? undo.room : room;
    const existing = new Set(
      Object.values(show.rooms)
        .flat()
        .map((x) => x.id),
    );
    const ids = revert ? undo.ids : selected.filter((id) => !existing.has(id));
    clearTimeout(timer);
    undo = null;
    notice =
      show.title +
      " · " +
      (existing.size + (revert ? -ids.length : ids.length)) +
      " objects";
    try {
      if (ids.length) {
        const result = await api(revert ? "remove" : "add", {
          id: show.id,
          version: show.version,
          ids,
          room: target,
        });
        if (!revert) {
          undo = { show: result, room: target, ids };
          timer = window.setTimeout(() => (undo = null), 10000);
        }
        await refresh();
      }
      selected = [];
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      notice = e.message;
      await refresh();
    } finally {
      busy = false;
    }
  }
</script>

<div class="between">
  <h1>Collection</h1>
  <p role="status">
    {loading ? "Loading…" : count.toLocaleString("en-US") + " objects"}
  </p>
</div>
<div class="filters">
  <c2-search-field
    aria-label="Search collection"
    placeholder="Search title or accession"
    value={params.q || ""}
    oninput={(e) => filter({ q: e.currentTarget.value }, true)}
    onclear={() => filter({ q: null })}
  ></c2-search-field>
  <c2-select
    aria-label={lenderId ? lender(Number(lenderId)) : "All lenders"}
    onsearch-change={(e) => {
      e.preventDefault();
      lenderQuery = e.detail.query;
    }}
    search-placeholder="Find any of 600 lenders"
    placeholder="All lenders"
    searchable
    value={lenderId}
    onchange={(e) => filter({ lender: e.currentTarget.value })}
  >
    {#each options as id}<c2-list-item value={String(id)}>
        {lender(id)}
      </c2-list-item>{/each}
  </c2-select>
  <c2-button
    use:activate={() =>
      filter({ sort: params.sort === "desc" ? "asc" : "desc" })}
  >
    Value {params.sort === "desc" ? "↓" : params.sort === "asc" ? "↑" : "↕"}
  </c2-button>
  <c2-button use:activate={() => go({})}>Clear filters</c2-button>
</div>
{#if edit && selected.length && draft}
  <section class="toolbar row">
    <strong>{selected.length} selected</strong>
    <c2-select
      aria-label={draft.title}
      value={draft.id}
      onchange={(e) => {
        choice = e.currentTarget.value;
        room = Object.keys(draft.rooms)[0];
      }}
    >
      {#each drafts as s}<c2-list-item value={s.id}>
          {s.title}
        </c2-list-item>{/each}
    </c2-select>
    <c2-select
      aria-label={room}
      value={room}
      onchange={(e) => (room = e.currentTarget.value)}
    >
      {#each Object.keys(draft.rooms) as name}<c2-list-item value={name}>
          {name}
        </c2-list-item>{/each}
    </c2-select>
    <c2-button class="primary" disabled={busy} use:activate={() => place()}>
      Add to room
    </c2-button>
    <c2-button use:activate={() => (selected = [])}>Deselect</c2-button>
  </section>
{/if}
{#if notice}
  <c2-toast
    class="toast"
    role="status"
    dismissible
    close-label="Dismiss"
    action-placement="end"
    ontoast-close={() => (notice = "")}
  >
    <span>{notice}</span>
    {#if undo}<c2-button
        slot="action"
        disabled={busy}
        use:activate={() => place(true)}
      >
        Undo
      </c2-button>{/if}
  </c2-toast>
{/if}
<section class="grid" aria-label="Collection objects" aria-busy={loading}>
  <div class="record headings" aria-hidden="true">
    <span></span><span>Accession</span><span>Object</span><span>
      Lender
    </span><span>Insurance</span>
  </div>
  {#if loading}
    {#each Array(20) as _}<div class="placeholder">
        <c2-skeleton></c2-skeleton>
      </div>{/each}
  {:else if error}<div class="panel error" role="alert">
      {error} <c2-button use:activate={() => retry++}>Retry</c2-button>
    </div>
  {:else}
    {#each rows as row (row.id)}
      <div class="record" class:picked={selected.includes(row.id)}>
        <div>
          {#if edit}<c2-checkbox
              aria-label={"Select " + row.accession}
              checked={selected.includes(row.id)}
              onchange={(e) =>
                (selected = e.currentTarget.checked
                  ? [...selected, row.id]
                  : selected.filter((n) => n !== row.id))}
            ></c2-checkbox>{/if}
        </div>
        <c2-button
          class="link"
          id={"row" + row.id}
          use:activate={() => go({ ...params, object: row.id })}
        >
          {row.accession}
        </c2-button>
        <strong dir="auto" title={row.title}>{row.title}</strong><span>
          {lender(row.lender)}
        </span><span>{money(row.price)}</span>
      </div>
    {:else}<div class="panel">
        <h2>No objects found</h2>
        <p>Try a shorter title or clear filters.</p>
      </div>{/each}
  {/if}
</section>
<div class="pager">
  <c2-pagination
    variant="simple"
    show-first-last
    hide-nav-labels
    total-items={count}
    page-size={20}
    {page}
    disabled={loading}
    onpage-change={(e) => filter({ page: e.detail.page })}
  ></c2-pagination>
</div>
{#if object}
  <c2-modal class="drawer" no-scroll-lock open label="Object details" onclose={close}>
    <span slot="title">{accession(object)}</span>
    <div class="drawerBody">
      {#if record}<h2 dir="auto">{record.title}</h2>{/if}
      {#if detail}
        <p>Maker · {detail.maker || "—"}</p>
        <p>Date · {detail.created || "—"}</p>
        <p>{lender(detail.lender)}</p>
        <p>{money(detail.price)}</p>
        <h3>Provenance · {detail.events} events</h3>
        {#each detail.history.slice(events, events + 10) as event}
          <p>
            {new Date(event.occurred)
              .toISOString()
              .slice(0, 16)
              .replace("T", " ")} UTC · Record {event.sequence} · {event.activity}
          </p>
        {:else}<p>No recorded events</p>{/each}
        <div class="row">
          <c2-button disabled={!events} use:activate={() => (events -= 10)}>
            Earlier page
          </c2-button><c2-button
            disabled={events + 10 >= detail.events}
            use:activate={() => (events += 10)}
          >
            More events
          </c2-button>
        </div>
      {:else}{detailError || "Loading…"}{/if}
    </div>
  </c2-modal>
{/if}
