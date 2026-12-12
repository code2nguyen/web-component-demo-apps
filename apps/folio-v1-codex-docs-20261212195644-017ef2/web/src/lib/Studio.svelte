<script>
  import { activate } from "#lib/client.js";
  import { onMount, tick } from "svelte";
  import { api, accession, go } from "./client.js";
  let { id, edit, director, refresh } = $props();
  let show = $state(),
    remote = $state(),
    notes = $state(""),
    reason = $state(""),
    error = $state(""),
    busy = $state(false);
  let room = $state(""),
    offset = $state(0),
    drag = -1,
    viewport = $state();
  let items = $derived(show?.rooms[room] || []);
  let writable = $derived(edit && show?.status === "Draft");
  let start = $derived(Math.max(0, Math.floor(offset / 84) - 2));
  let editing = $state(null),
    label = $state("");
  /** @param {import("./domain").Exhibition} data */
  function accept(data) {
    show = data;
    remote = null;
    notes = data.notes;
    editing = null;
    error = "";
    if (!room) room = Object.keys(data.rooms)[0];
  }
  async function load() {
    try {
      const data = await api("show?id=" + id);
      if (!show || data.version > show.version) {
        if (show && (notes !== show.notes || editing || busy)) {
          if (!remote || data.version > remote.version) remote = data;
        } else accept(data);
      }
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      error = e.message;
    }
  }
  onMount(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  });
  /** @param {string} action @param {{notes?:string,[key:string]:unknown}} [extra] */
  async function save(action, extra = {}) {
    if (busy) return;
    busy = true;
    error = "";
    try {
      const result = await api(action, {
        id,
        version: show.version,
        room,
        ...extra,
      });
      if (action === "notes") {
        // Preserve edits made during the request.
        if (notes === extra.notes) accept(result);
        else show = result;
      } else {
        show = result;
        editing = null;
      }
      refresh();
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      error = e.message;
      if ("status" in e && e.status === 409) await load();
    } finally {
      busy = false;
    }
  }
  /** @param {number} from @param {number} to */
  async function move(from, to) {
    if (from === to || busy) return;
    await save("move", { from, to });
    await tick();
    document.getElementById("item" + to)?.scrollIntoView({ block: "nearest" });
  }
</script>

{#if error}<p role="alert" class="error">
    {error} <c2-button use:activate={load}>Retry</c2-button>
  </p>{/if}
{#if show}
  <div class="between">
    <h1>{show.title}</h1>
    <small>{show.status} · Version {show.version}</small>
  </div>
  <p>{show.starts} — {show.ends}</p>
  {#if show.reason}<p class="error">Returned · {show.reason}</p>{/if}
  <div class="studio">
    <section class="panel stack">
      <div class="between">
        <h2>Exhibition notes</h2>
        <c2-button use:activate={load}>Refresh</c2-button>
      </div>
      {#if writable}
        <c2-textarea
          data-revision={show.version}
          aria-label="Notes"
          value={notes}
          oninput={(e) => (notes = e.currentTarget.value)}
        ></c2-textarea>
        <c2-button
          disabled={busy}
          use:activate={() => save("notes", { notes })}
        >
          Save notes
        </c2-button>
      {:else}<p>{show.notes || "No notes"}</p>{/if}
      {#if remote}<div role="alert">
          <h3>New version available</h3>
          <p>Server notes · {remote.notes}</p>
          <c2-button use:activate={() => accept(remote)}>
            Accept server copy
          </c2-button>
        </div>{/if}
      {#if writable}
        <c2-button use:activate={() => go({})}>Browse catalog</c2-button>
        <c2-button
          class="primary"
          disabled={busy ||
            !Object.values(show.rooms).flat().length ||
            notes !== show.notes}
          use:activate={() => save("submit")}
        >
          Submit for approval
        </c2-button>
      {:else if director && show.status === "Submitted"}
        <c2-button
          class="primary"
          disabled={busy}
          use:activate={() => save("approve")}
        >
          Approve
        </c2-button>
        <div class="field">
          Return reason<c2-text-field
            aria-label="Return reason"
            value={reason}
            oninput={(e) => (reason = e.currentTarget.value)}
          ></c2-text-field>
        </div>
        <c2-button
          disabled={busy}
          use:activate={() =>
            reason.trim()
              ? save("return", { reason })
              : (error = "A reason is required.")}
        >
          Return to draft
        </c2-button>
      {/if}
    </section>
    <section class="panel stack">
      <div class="row">
        {#each Object.keys(show.rooms) as name}
          <c2-button
            class={room === name ? "active" : ""}
            use:activate={() => {
              room = name;
              viewport.scrollTop = 0;
              offset = 0;
              editing = null;
            }}
          >
            {name} · {show.rooms[name].length}
          </c2-button>{/each}
      </div>
      <div
        class="viewport"
        bind:this={viewport}
        onscroll={(e) => (offset = e.currentTarget.scrollTop)}
      >
        <div style:height={items.length * 84 + "px"} style:position="relative">
          {#each items.slice(start, start + 12) as item, j (item.id)}
            {@const index = start + j}
            <div
              class="piece"
              id={"item" + index}
              style:top={index * 84 + "px"}
              role="group"
              aria-label={accession(item.id)}
              draggable={writable}
              ondragstart={(e) => {
                drag = index;
                e.dataTransfer?.setData("text/plain", String(index));
              }}
              ondragover={(e) => e.preventDefault()}
              ondrop={(e) => {
                e.preventDefault();
                if (writable && drag >= 0) move(drag, index);
                drag = -1;
              }}
            >
              {#if editing === item.id}
                <c2-text-field
                  aria-label="Object label"
                  value={label}
                  oninput={(e) => (label = e.currentTarget.value)}
                ></c2-text-field>
                <c2-button
                  disabled={busy}
                  use:activate={() => save("label", { object: item.id, label })}
                >
                  Save label
                </c2-button>
                <c2-button use:activate={() => (editing = null)}>
                  Cancel
                </c2-button>
              {:else}
                <div class="clip" title={item.label}>
                  {accession(item.id)}<br />{item.label || "—"}
                </div>
                {#if writable}
                  <c2-button
                    use:activate={() => {
                      editing = item.id;
                      label = item.label;
                    }}
                  >
                    Edit
                  </c2-button>
                  <c2-button
                    disabled={busy || index === 0}
                    use:activate={() => move(index, index - 1)}
                  >
                    Up
                  </c2-button>
                  <c2-button
                    disabled={busy || index === items.length - 1}
                    use:activate={() => move(index, index + 1)}
                  >
                    Down
                  </c2-button>
                {/if}
              {/if}
            </div>
          {:else}<p>Add objects from the catalog to start planning.</p>
          {/each}
        </div>
      </div>
    </section>
  </div>
{:else if !error}<p>Loading exhibition…</p>{/if}
