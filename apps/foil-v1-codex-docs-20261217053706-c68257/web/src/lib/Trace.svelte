<script>
  import { api } from './client.js'
  import { onMount } from 'svelte'
  let { h, user, run } = $props(),
    viewer = $state(),
    search = $state(''),
    follow = $state(true)
  const levels = ['All', 'Info', 'Warning', 'Error']
  onMount(() => {
    viewer.appendEntries([
      { level: 'Info', message: h.press + ' · Press started' },
      { level: 'Warning', message: 'Registration drift detected' },
      { level: 'Error', message: h.defects + ' defects · run paused' },
      ...h.readings.map((r) => ({ level: 'Info', message: r.key + ' ' + r.value })),
    ])
    let timer = setInterval(() => {
      if (follow)
        viewer.appendEntries({
          level: 'Info',
          message: new Date().toLocaleTimeString() + ' · ' + h.press + ' · ' + h.state,
        })
    }, 4000)
    return () => clearInterval(timer)
  })
  $effect(() =>
    viewer?.setFilter({ search, attributes: user.severity === 'All' ? {} : { level: user.severity } }),
  )
</script>

<div class="row between">
  <div>
    <div class="kicker">{h.press} / #{h.id}</div>
    <h2>{h.title}</h2>
  </div>
  <c2-link-button href={'/proof?id=' + h.id}>View proof</c2-link-button>
</div>
<div class="split">
  <div class="stack">
    <div class="row">
      <c2-search-field
        class="grow"
        aria-label="Search logs"
        placeholder="Search logs"
        oninput={(e) => (search = e.target.value)}
      ></c2-search-field>
      <c2-native-select
        aria-label="Severity"
        options={levels.map((value) => ({ value, label: value }))}
        value={user.severity}
        onchange={(e) => {
          const severity = e.target.value
          run(async () => {
            await api('settings', { severity })
            user.severity = severity
          })
        }}
      ></c2-native-select>
      <c2-switch
        label="Follow"
        checked={follow}
        onchange={(e) => {
          follow = e.target.checked
          if (follow) viewer.scrollToEnd()
        }}
      ></c2-switch>
    </div>
    <c2-log-viewer style="height:340px" wrap bind:this={viewer}></c2-log-viewer>
  </div>
  <div class="panel">
    <h2>Activity</h2>
    <c2-timeline>
      {#each h.history as event}
        <c2-timeline-item label={event.action}>
          {event.actor}
          <div>
            <c2-relative-time date={event.at}></c2-relative-time> ·
            <c2-format-date date={event.at} date-style="medium"></c2-format-date>
          </div>
        </c2-timeline-item>
      {/each}
    </c2-timeline>
  </div>
</div>
