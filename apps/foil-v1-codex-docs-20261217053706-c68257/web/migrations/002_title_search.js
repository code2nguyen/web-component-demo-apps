export async function up(k) {
  await k.raw('CREATE EXTENSION IF NOT EXISTS unaccent')
}
export async function down() {
  /* The database extension may be shared by other applications. */
}
