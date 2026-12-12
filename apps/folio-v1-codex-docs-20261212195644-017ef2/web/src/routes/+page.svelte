<script>
  import { activate } from "#lib/client.js";
  import { onMount, tick } from "svelte";
  import { api, go, accession } from "#lib/client.js";
  import Catalog from "#lib/Catalog.svelte";
  import Studio from "#lib/Studio.svelte";
  import Wizard from "#lib/Wizard.svelte";
  import "./folio.css";
  let params = $state(Object.fromEntries(new URLSearchParams(location.search)));
  let view = $derived(params.view || "Catalog");
  let me = $state(),
    loading = $state(true),
    error = $state(""),
    message = $state(""),
    pending = $state(false);
  let email = $state(""),
    password = $state(""),
    forgot = $state(false),
    invite = $state("");
  /** @type {import("../lib/domain").Exhibition[]} */
  let shows = $state([]),
    palette = $state(false),
    term = $state(""),
    commandInput = $state();
  let director = $derived(me?.role === "director"),
    edit = $derived(me && me.role !== "viewer");
  let tabs = $derived([
    "Catalog",
    "Exhibitions",
    "Overview",
    ...(edit ? ["Create"] : []),
    ...(director ? ["Team"] : []),
  ]);
  let target = $derived(
    /^F-\d{6}$/i.test(term) && +term.slice(2) > 0 && +term.slice(2) <= 100000
      ? +term.slice(2)
      : 0,
  );
  let matches = $derived(
    tabs.filter((t) => t.toLowerCase().includes(term.toLowerCase())),
  );
  /** @type {AbortController|undefined} */
  let latestList;
  async function refresh() {
    latestList?.abort();
    const request = (latestList = new AbortController());
    try {
      const data = await api("shows", null, request.signal);
      if (!request.signal.aborted) shows = data;
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      if (!request.signal.aborted) error = e.message;
    }
  }
  async function start() {
    try {
      if (!params.token) {
        me = await api("me");
        await refresh();
      }
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      if (!("status" in e) || e.status !== 401) error = e.message;
    } finally {
      loading = false;
    }
  }
  function sync() {
    params = Object.fromEntries(new URLSearchParams(location.search));
    error = message = "";
    palette = false;
    if (me && ["Overview", "Exhibitions"].includes(view)) refresh();
  }
  function expire() {
    latestList?.abort();
    me = null;
    shows = [];
    palette = false;
    password = "";
    pending = false;
  }
  async function act() {
    if (pending) return;
    pending = true;
    message = error = "";
    try {
      if (me) {
        await api("invite", { email: invite });
        message = "Invitation sent";
        invite = "";
      } else if (params.token) {
        await api("reset", { token: params.token, password });
        password = "";
        go({}, true);
        message = "Password saved. Sign in to continue.";
      } else if (forgot) {
        await api("forgot", { email });
        forgot = false;
        message = "Check your inbox for a password link.";
      } else {
        await api("login", { email, password });
        password = "";
        await start();
      }
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      error = e.message;
    } finally {
      pending = false;
    }
  }
  async function logout() {
    try {
      await api("logout", {});
      sessionStorage.removeItem("draft:" + me.login);
      expire();
      email = "";
      go({}, true);
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      error = e.message;
    }
  }
  async function open() {
    if (!me) return;
    palette = true;
    term = "";
    await tick();
    await commandInput?.updateComplete;
    commandInput?.shadowRoot?.querySelector("input")?.focus();
  }
  /** @param {KeyboardEvent} e */
  function keys(e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      open();
    }
    if (e.key === "Escape" && palette) {
      e.preventDefault();
      commandInput?.closest("c2-modal")?.close();
      return;
    } else if (
      e.key === "Enter" &&
      !me &&
      e.composedPath()[0] instanceof HTMLInputElement
    )
      act();
  }
  onMount(() => {
    start();
    window.addEventListener("folio", sync);
    window.addEventListener("expired", expire);
    return () => {
      window.removeEventListener("folio", sync);
      window.removeEventListener("expired", expire);
    };
  });
</script>

<svelte:head><title>Folio · Exhibition planner</title></svelte:head>
<svelte:window onpopstate={sync} onkeydowncapture={keys} />
{#snippet brand()}<div class="brand"><i></i>Folio</div>{/snippet}
{#snippet notice()}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {#if message}<p role="status">{message}</p>{/if}
{/snippet}
{#if loading}<main>Opening Folio…</main>
{:else if !me}
  <main class="auth">
    <section class="art">
      {@render brand()}
      <svg viewBox="0 0 480 520" aria-hidden="true">
        <defs>
          <clipPath id="arch">
            <path d="M50 520V210a190 190 0 0 1 380 0v310Z" />
          </clipPath>
        </defs>
        <g clip-path="url(#arch)">
          <rect width="480" height="520" fill="#edb995" /><circle
            cx="298"
            cy="147"
            r="77"
            fill="#fdedbe"
          />
          <path fill="#c74f32" d="M0 180Q220 180 480 480V550H0Z" /><path
            fill="#172f2c"
            d="M0 520Q190 244 490 252V550Z"
          />
          {#each Array(15) as _, i}<path
              d={"M0 " +
                (475 + i * 10) +
                " Q225 " +
                (235 + i * 12) +
                " 480 " +
                (300 + i * 10)}
              fill="none"
              stroke="#f8d7a2"
              stroke-width="2"
            />{/each}
        </g>
      </svg>
      <div class="between">
        <span>01 / 03 &nbsp; Tide</span><span>Collection studies</span>
      </div>
    </section>
    <section class="signin stack">
      <small>Exhibition studio</small>
      <h1>
        {params.token ? "Set password" : forgot ? "Reset password" : "Sign in"}
      </h1>
      <p>
        {forgot
          ? "Enter your account email to receive a reset link."
          : params.token
            ? "Use at least eight characters."
            : "Access your museum collection and exhibitions."}
      </p>
      {@render notice()}
      {#if !params.token}<div class="field">
          Email address<c2-text-field
            aria-label="Email address"
            type="email"
            placeholder="name@museum.org"
            autocomplete="email"
            value={email}
            oninput={(e) => (email = e.currentTarget.value)}
          ></c2-text-field>
        </div>{/if}
      {#if !forgot}<div class="field">
          Password<c2-password-field
            aria-label="Password"
            autocomplete={params.token ? "new-password" : "current-password"}
            value={password}
            oninput={(e) => (password = e.currentTarget.value)}
          ></c2-password-field>
        </div>{/if}
      <c2-button class="primary" disabled={pending} use:activate={act}>
        {pending
          ? "Please wait…"
          : params.token
            ? "Save password"
            : forgot
              ? "Send reset link"
              : "Sign in"}
      </c2-button>
      <c2-button
        class="quiet"
        use:activate={() => {
          forgot = !forgot && !params.token;
          go({}, true);
        }}
      >
        {forgot || params.token ? "Back to sign in" : "Forgot password?"}
      </c2-button>
    </section>
  </main>
{:else}
  <header>
    {@render brand()}
    <nav>
      {#each tabs as tab}<c2-button
          class={tab === view ? "active" : "quiet"}
          use:activate={() => go({ view: tab })}
        >
          {tab}
        </c2-button>{/each}
    </nav>
    <div class="row">
      <c2-button use:activate={open}>Search ⌘K</c2-button><c2-button
        class="quiet"
        use:activate={logout}
      >
        Sign out
      </c2-button>
    </div>
  </header>
  <main>
    <div class="between">
      <small>Exhibition studio / {view}</small><small>{me.role}</small>
    </div>
    {@render notice()}
    {#if view === "Catalog"}
      <Catalog {params} {shows} {edit} {refresh} />
    {:else if view === "Overview"}
      <h1>Overview</h1>
      <section class="panel stack">
        <h2>Exhibitions by status</h2>
        <c2-bar-list
          interactive
          items={["Draft", "Submitted", "Approved"].map((label) => ({
            label,
            value: shows.filter((s) => s.status === label).length,
          }))}
          onitem-select={(e) =>
            go({ view: "Exhibitions", status: e.detail.item.label })}
        ></c2-bar-list>
      </section>
    {:else if view === "Exhibitions"}
      <h1>{params.status || "All"} exhibitions</h1>
      <div class="cards">
        {#each shows.filter((s) => !params.status || s.status === params.status) as s}
          <section class="panel stack">
            <small>
              {s.status} · {Object.values(s.rooms).flat().length} objects
            </small>
            <h2>{s.title}</h2>
            <p>{s.starts} — {s.ends}</p>
            <c2-button use:activate={() => go({ view: "Studio", id: s.id })}>
              Open {s.title}
            </c2-button>
          </section>
        {:else}<p>No exhibitions here yet.</p>{/each}
      </div>
    {:else if view === "Studio"}
      {#key params.id}<Studio
          id={params.id}
          {edit}
          {director}
          {refresh}
        />{/key}
    {:else if view === "Create" && edit}
      <Wizard login={me.login} {refresh} />
    {:else if view === "Team" && director}
      <h1>Team access</h1>
      <section class="panel stack">
        <h2>Invite a viewer</h2>
        <div class="field">
          Email address<c2-text-field
            aria-label="Invite email"
            type="email"
            value={invite}
            oninput={(e) => (invite = e.currentTarget.value)}
          ></c2-text-field>
        </div>
        <c2-button class="primary" disabled={pending} use:activate={act}>
          Send invitation
        </c2-button>
      </section>
    {:else}<h1>Access restricted</h1>{/if}
  </main>
  {#if palette}
    <c2-modal open label="Commands" onclose={() => (palette = false)}>
      <span slot="title">Go to</span>
      <c2-command
        bind:this={commandInput}
        manual-filter
        label="Command"
        placeholder="Command or accession"
        oninput={(e) => (term = e.currentTarget.query)}
        oncommand-select={(e) =>
          go(target ? { object: target } : { view: e.detail.value })}
      >
        {#each matches as t}<c2-command-item value={t}>
            {t}
          </c2-command-item>{/each}
        {#if target}<c2-command-item value={accession(target)}>
            {accession(target)}
          </c2-command-item>{/if}
        <span slot="empty">No match. Try F-000001.</span>
      </c2-command>
    </c2-modal>
  {/if}
{/if}
