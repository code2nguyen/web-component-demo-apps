<script>
  import { untrack } from "svelte";
  import { activate } from "#lib/client.js";
  import { api, go } from "./client.js";
  let { login, refresh } = $props();
  // The wizard is remounted after reauthentication and restores only this user's draft.
  const key = "draft:" + untrack(() => login);
  let draft = $state(
    JSON.parse(sessionStorage.getItem(key) || "null") || {
      id: crypto.randomUUID(),
      title: "",
      notes: "",
      starts: "",
      ends: "",
      rooms: [],
      step: 1,
    },
  );
  let error = $state(""),
    field = $state(""),
    busy = $state(false);
  function focus() {
    document.getElementById(field)?.focus();
  }
  /** @param {string} id @param {string} msg */
  function invalid(id, msg) {
    field = id;
    error = msg;
    focus();
  }
  async function next() {
    if (busy) return;
    error = field = "";
    if (!draft.title.trim() || draft.title.trim().length > 100)
      return invalid("title", "Enter a title of 1–100 characters");
    if (!draft.starts) return invalid("starts", "Choose a start date");
    if (!draft.ends || draft.ends <= draft.starts)
      return invalid("ends", "End must be after start");
    if (draft.step === 2 && !draft.rooms.length)
      return invalid("room", "Choose a room");
    if (draft.step < 3) {
      draft.step++;
      return;
    }
    busy = true;
    sessionStorage.setItem(key, JSON.stringify(draft));
    try {
      const result = await api("create", draft);
      sessionStorage.removeItem(key);
      refresh();
      go({ view: "Studio", id: result.id });
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      error = e.message;
    } finally {
      busy = false;
    }
  }
</script>

<h1>Create exhibition</h1>
<section class="panel stack">
  <small>Step {draft.step} / 3</small>
  {#if error}<div class="error" role="alert">
      {#if field}<c2-button use:activate={focus}>
          {error}
        </c2-button>{:else}{error}{/if}
    </div>{/if}
  {#if draft.step === 1}
    <div class="field">
      Exhibition title<c2-text-field
        id="title"
        data-filled={!!draft.title}
        aria-label="Exhibition title"
        value={draft.title}
        oninput={(e) => (draft.title = e.currentTarget.value)}
      ></c2-text-field>
    </div>
    <div class="row">
      {#each ["starts", "ends"] as key}
        <div class="field">
          {key === "starts" ? "Start" : "End"} date<c2-date-input
            id={key}
            aria-label={key === "starts" ? "Start date" : "End date"}
            value={draft[key]}
            oninput={(e) => (draft[key] = e.currentTarget.value)}
            onchange={(e) => (draft[key] = e.currentTarget.value)}
          ></c2-date-input>
        </div>{/each}
    </div>
    <div class="field">
      Notes<c2-textarea
        aria-label="Notes"
        value={draft.notes}
        oninput={(e) => (draft.notes = e.currentTarget.value)}
      ></c2-textarea>
    </div>
  {:else if draft.step === 2}
    <h2>Choose rooms</h2>
    {#each ["Gallery A", "Gallery B", "Gallery C"] as room, i}
      <c2-checkbox
        id={i === 0 ? "room" : undefined}
        checked={draft.rooms.includes(room)}
        onchange={(e) =>
          (draft.rooms = e.currentTarget.checked
            ? [...draft.rooms, room]
            : draft.rooms.filter((/** @type {string} */ x) => x !== room))}
      >
        {room}
      </c2-checkbox>
    {/each}
  {:else}
    <h2>{draft.title}</h2>
    <p>{draft.starts} — {draft.ends}</p>
    <p>{draft.rooms.join(" · ")}</p>
    <p>{draft.notes}</p>
  {/if}
  <div class="row">
    {#if draft.step > 1}<c2-button
        disabled={busy}
        use:activate={() => {
          draft.step--;
          error = "";
        }}
      >
        Back
      </c2-button>{/if}
    <c2-button class="primary" disabled={busy} use:activate={next}>
      {busy
        ? "Creating…"
        : draft.step === 3
          ? "Create draft"
          : draft.step === 2
            ? "Review"
            : "Continue"}
    </c2-button>
  </div>
</section>
