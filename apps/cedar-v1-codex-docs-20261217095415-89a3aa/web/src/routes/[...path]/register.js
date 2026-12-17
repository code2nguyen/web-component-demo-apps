import '@c2n/components/password-field'
import '@c2n/components/text-field'
import '@c2n/components/banner'
import '@c2n/components/button'
import '@c2n/components/toast'
import '@c2n/components/status-panel'
import '@c2n/components/form-field'
import '@c2n/components/app-shell'
import '@c2n/components/header'
import '@c2n/components/app-shell/app-shell-toggle'
import '@c2n/components/icon-button'
import '@c2n/components/tooltip'
import '@c2n/components/indicator'
import '@c2n/components/avatar'
import '@c2n/components/separator'
import '@c2n/components/page-header'
import '@c2n/components/skeleton'
import '@c2n/components/format-number'
import '@c2n/components/toggletip'
import '@c2n/components/search-field'
import '@c2n/components/table'
import '@c2n/components/pagination'
import '@c2n/components/action-bar'
import '@c2n/components/sheet'
import '@c2n/components/copy-button'
import '@c2n/components/badge'
import '@c2n/components/date-input'
import '@c2n/components/card'
import '@c2n/components/truncate'
import '@c2n/components/select/native-select'
import '@c2n/components/time-input'
import '@c2n/components/modal'
import '@c2n/components/command'
import '@c2n/components/command/command-item'
import '@c2n/components/confirm-dialog'
const readers = {
  inbox: () => Promise.all([import('@c2n/components/notification-center')]),
  activity: () =>
    Promise.all([
      import('@c2n/components/state-timeline'),
      import('@c2n/components/timeline'),
      import('@c2n/components/timeline/timeline-item'),
      import('@c2n/components/relative-time'),
    ]),
  settings: () =>
    Promise.all([
      import('@c2n/components/form'),
      import('@c2n/components/switch'),
      import('@c2n/components/select'),
      import('@c2n/components/list-item'),
      import('@c2n/components/save-bar'),
    ]),
  new: () =>
    Promise.all([
      import('@c2n/components/steps'),
      import('@c2n/components/fieldset'),
      import('@c2n/components/autocomplete'),
      import('@c2n/components/duration-input'),
      import('@c2n/components/time-slot-picker'),
      import('@c2n/components/textarea'),
    ]),
  notes: () => Promise.all([import('@c2n/components/rich-text-editor')]),
  help: () =>
    Promise.all([
      import('@c2n/components/math'),
      import('@c2n/components/citation'),
      import('@c2n/components/shortcut/shortcut-sheet'),
      import('@c2n/components/kbd'),
      import('@c2n/components/upload'),
      import('@c2n/components/progress'),
      import('@c2n/components/attachment'),
    ]),
  schedule: () => Promise.all([import('@c2n/components/scheduler')]),
  board: () =>
    Promise.all([
      import('@c2n/components/kanban'),
      import('@c2n/components/kanban/kanban-column'),
    ]),
  home: () =>
    Promise.all([
      import('@c2n/components/chart/bar-chart'),
      import('@c2n/components/chart/bullet-chart'),
      import('@c2n/components/chart/chart-series'),
      import('@c2n/components/tour/beacon'),
      import('@c2n/components/tour/tour-step'),
    ]),
  admin: () =>
    Promise.all([
      import('@c2n/components/json-form'),
      import('@c2n/components/key-value-editor/tier-editor'),
      import('@c2n/components/json-viewer/schema-tree'),
      import('@c2n/components/secret-field'),
      import('@c2n/components/json-viewer'),
    ]),
}
export function loadWorkspace(route) {
  return Object.hasOwn(readers, route) ? readers[route]() : Promise.resolve()
}
