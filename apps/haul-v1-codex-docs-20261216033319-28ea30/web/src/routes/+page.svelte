<script>
  // Use the shared tokens and component defaults without attaching the full catalog of variables to every node.
  import '@c2n/components/tokens.css'
  import '../lib/elements.js'
  import { api } from '../lib/client.js'
  import { onMount, tick } from 'svelte'
  import Loads from './Loads.svelte'
  let user = $state(),
    ready = $state(false),
    page = $state('Loads'),
    mode = $state('Sign in'),
    busy = $state(false),
    error = $state(''),
    email = $state(''),
    password = $state(''),
    otp = $state('')
  let side = $state(),
    guide = $state(false),
    palette = $state(false),
    help = $state(),
    toast = $state(),
    heading = $state(),
    profile = $state({ theme: 'system', portrait: '' })
  let nav = $derived([
    'Loads',
    'Shifts',
    'Chat',
    'Capacity',
    'Insights',
    'Account',
    ...(user?.role === 'admin' ? ['Admin'] : []),
  ])
  function expired() {
    user = null
    ready = true
    error = 'Session ended. Please sign in again.'
  }
  function apply(p) {
    profile = p
    document.documentElement.setAttribute(
      'data-theme',
      p.theme === 'system'
        ? matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : p.theme,
    )
  }
  async function session() {
    try {
      const sessionData = await api('session')
      if (!sessionData) {
        user = null
        ready = true
        return
      }
      const { preferences, ...identity } = sessionData
      apply(preferences || { theme: 'system', portrait: '' })
      user = identity
      guide = !localStorage.getItem('guided')
    } catch {
      user = null
    }
    error = ''
    ready = true
  }
  onMount(() => {
    session()
  })
  async function access() {
    if (busy) return
    busy = true
    error = ''
    try {
      if (mode === 'Request code') {
        await api('auth/email-otp/request-password-reset', { email })
        mode = 'Reset password'
      } else if (mode === 'Reset password') {
        await api('auth/email-otp/reset-password', { email, password, otp })
        mode = 'Sign in'
        password = ''
        error = 'Password updated. Sign in.'
      } else {
        await api(
          mode === 'Register' ? 'auth/sign-up/email' : 'auth/sign-in/email',
          { email, password, name: email.split('@')[0] },
        )
        password = ''
        await session()
      }
    } catch (e) {
      error = e.message
    } finally {
      busy = false
    }
  }
  function dismiss() {
    localStorage.setItem('guided', '1')
    guide = false
  }
  async function go(v) {
    page = v
    palette = false
    await tick()
    heading?.focus()
  }
  function notify(message) {
    toast?.show({ message })
  }
</script>

<svelte:head><title>Haul • Depot dispatch</title></svelte:head>
<svelte:window
  onexpired={expired}
  onkeydown={(e) => {
    if (
      !user &&
      e.key === 'Enter' &&
      e.composedPath().some((el) => el.localName === 'input')
    ) {
      e.preventDefault()
      access()
    }
    if (user && (e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault()
      palette = !palette
    }
  }}
/>
{#if !ready}<c2-skeleton></c2-skeleton>
{:else if !user}
  <main class="login">
    <c2-card>
      <div class="stack">
        <strong class="logo">◩ HAUL</strong>
        <h1>{mode}</h1>
        <c2-form onvalid-submit={access}>
          <div class="stack">
            <c2-text-field
              type="email"
              placeholder="Email"
              aria-label="Email"
              value={email}
              oninput={(e) => (email = e.currentTarget.value)}
            ></c2-text-field>
            {#if mode === 'Reset password'}<c2-otp-input
                length="6"
                aria-label="Reset code"
                oninput={(e) => (otp = e.currentTarget.value)}
              ></c2-otp-input>{/if}
            {#if mode !== 'Request code'}<c2-password-field
                placeholder="Password"
                aria-label="Password"
                value={password}
                oninput={(e) => (password = e.currentTarget.value)}
              ></c2-password-field>{/if}
            {#if error}<c2-banner message={error}></c2-banner>{/if}
            <c2-button type="button" onclick={access} disabled={busy}>
              {mode}
            </c2-button>
          </div>
        </c2-form>
        <div class="row">
          {#each ['Sign in', 'Register', 'Request code'].filter((v) => v !== mode) as v}<c2-button
              onclick={() => {
                mode = v
                error = ''
              }}
            >
              {v}
            </c2-button>{/each}
        </div>
      </div>
    </c2-card>
  </main>
{:else}
  <c2-app-shell desktop-mode="over" navigation-label="Dispatch">
    <c2-header slot="header">
      <strong slot="brand" class="logo">◩ HAUL</strong>
      <div class="row" slot="actions">
        <c2-icon-button
          id="launch"
          aria-label="Commands"
          tooltip="Commands"
          onclick={() => (palette = true)}
        >
          ⌘
        </c2-icon-button><c2-tooltip for="launch">Commands</c2-tooltip>
        <c2-button onclick={() => help.show()}>Help</c2-button>
        <c2-button
          onclick={async () => {
            await api('auth/sign-out', {})
            apply({ theme: 'system', portrait: '' })
            user = null
            page = 'Loads'
            mode = 'Sign in'
          }}
        >
          Sign out
        </c2-button>
      </div>
    </c2-header>
    <c2-side-nav bind:this={side} desktop-mode="over">
      <div class="stack" slot="side-nav-content">
        {#each nav as v}<c2-button
            onclick={() => {
              side.toggle()
              go(v)
            }}
          >
            {v}
          </c2-button>{/each}
      </div>
      <main>
        <div class="row">
          <c2-button onclick={() => side.toggle()}>Menu</c2-button><c2-badge>
            {user.role}
          </c2-badge>{user.email} <c2-kbd>Ctrl K</c2-kbd>
        </div>
        <div class="row tabs">
          {#each nav as v}<c2-button
              class:active={page === v}
              selected={page === v}
              onclick={() => go(v)}
            >
              {v}
            </c2-button>{/each}
        </div>
        {#if guide}<c2-banner
            heading="Welcome to Haul"
            message="Open a load to review its route. Use Ctrl K to switch desks."
          >
            <c2-button slot="actions" onclick={dismiss}>
              Dismiss
            </c2-button><c2-button
              slot="actions"
              onclick={() => document.querySelector('c2-tour').start()}
            >
              Take tour
            </c2-button>
          </c2-banner>
          <c2-tour onskip={dismiss} onfinish={dismiss}>
            <c2-tour-step target="#launch" heading="Switch desks">
              Find every workspace here.
            </c2-tour-step>
          </c2-tour>{/if}
        <c2-page-header>
          <h1 tabindex="-1" bind:this={heading}>{page}</h1>
        </c2-page-header>
        {#if page === 'Loads'}<Loads write={user.role !== 'viewer'} {notify} />
        {:else}{#await import('./Desk.svelte')}<c2-skeleton
            ></c2-skeleton>{:then mod}
            {#key page}<mod.default
                {page}
                {profile}
                {apply}
                {notify}
                write={user.role !== 'viewer'}
              />{/key}
          {:catch e}<c2-banner message={e.message}></c2-banner>{/await}{/if}
      </main>
    </c2-side-nav>
    <c2-modal
      onopen={(e) => {
        const command = e.currentTarget.querySelector('c2-command')
        command.clear()
        command.shadowRoot?.querySelector('input')?.focus()
      }}
      label="Commands"
      open={palette}
      onclose={() => (palette = false)}
    >
      <c2-command oncommand-select={(e) => go(e.detail.value)}>
        {#each nav as v}<c2-command-item value={v} onclick={() => go(v)}>
            {v}
          </c2-command-item>{/each}
      </c2-command>
    </c2-modal>
    <c2-shortcut-sheet
      bind:this={help}
      shortcuts={[
        { keys: 'ctrl+k', description: 'Commands', label: 'Commands' },
      ]}
    ></c2-shortcut-sheet>
    <c2-toast-region bind:this={toast}></c2-toast-region>
  </c2-app-shell>
{/if}

<style>
  :global([data-theme='dark']) c2-page-header h1 {
    color: #ffffff;
  }
  c2-header {
    --c2-header--background: #fff;
    --c2-header--color: #173a53;
  }
  :global(body) {
    margin: 0;
    font: 15px/1.5 system-ui;
    background: #f3f5fa;
    color: #192838;
  }
  :global([data-theme='dark'] body) {
    background: #152134;
    color: white;
  }
  main {
    max-width: 1120px;
    padding: clamp(12px, 3vw, 36px);
    margin: auto;
  }
  .login {
    max-width: 410px;
    padding-top: 12vh;
  }
  .logo {
    letter-spacing: 0.14em;
    color: #087465;
    font-size: 19px;
  }
  h1 {
    font-size: 28px;
    margin: 12px 0;
    letter-spacing: -0.04em;
  }
  :global(.row),
  :global(.stack) {
    display: flex;
    gap: 10px;
    align-items: center;
    flex-wrap: wrap;
  }
  :global(.stack) {
    flex-direction: column;
    align-items: stretch;
    flex-wrap: nowrap;
    gap: 16px;
    min-width: 0;
  }
  :global(c2-card) {
    padding: 16px;
    display: block;
  }
  :global(main *) {
    max-width: 100%;
    box-sizing: border-box;
    overflow-wrap: anywhere;
    min-width: 0;
  }
  .tabs {
    margin: 18px 0;
    gap: 6px;
  }

  :global(c2-button) {
    --c2-button__container--background-color: #096a62;
    --c2-button__container--color: #fff;
    --c2-button__container__hover--color: #fff;
    --c2-button__container__hover--background-color: #09544f;
    --c2-button__container__active--background-color: #134641;
  }
  .tabs {
    border-bottom: 1px solid #aebcc6;
    padding-bottom: 10px;
  }
  .tabs c2-button:not(.active),
  c2-header c2-button,
  :global(.results ~ .row c2-button) {
    --c2-button__container--background-color: transparent;
    --c2-button__container--color: #173a53;
    --c2-button__container__hover--color: #09544f;
    --c2-button__container__hover--background-color: #0c8b7b22;
  }
  .tabs c2-button.active {
    --c2-button__container__selected--background-color: #096a62;
    --c2-button__container__selected--color: white;
  }
  :global([data-theme='dark']) .tabs c2-button:not(.active),
  :global([data-theme='dark'] .results ~ .row c2-button) {
    --c2-button__container--color: white;
    --c2-button__container__hover--color: white;
  }
  :global([data-theme='dark']) .logo {
    color: #087465;
  }
  @media (max-width: 550px) {
    :global(c2-button) {
      --c2-button__container--padding-right: 9px;
      --c2-button__container--padding-left: 9px;
    }
    c2-header .row {
      flex-wrap: nowrap;
      gap: 2px;
    }
    .logo {
      font-size: 15px;
    }
    .tabs {
      gap: 3px;
      margin: 12px 0;
    }
    h1 {
      font-size: 24px;
      margin: 4px 0;
    }
  }
</style>
