// Support both operator-scoped and lead queries, with and without a press.
export async function up(k) {
  for (const [suffix, columns] of Object.entries({
    recent: '',
    owner: 'owner,',
    press: 'press,',
    by_line: 'owner, press,',
  })) {
    await k.raw('create index holds_' + suffix + ' on holds (' + columns + ' created desc, id desc)')
  }
}
export async function down(k) {
  await k.raw('drop index holds_recent, holds_owner, holds_press, holds_by_line')
}
