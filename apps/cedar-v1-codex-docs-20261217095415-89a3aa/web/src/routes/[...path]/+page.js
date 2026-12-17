export const ssr = false

// Query-only navigations keep the page shell. The protected list endpoint
// still checks the session and role on every filter, sort or page change.
export const load = ({ data, url }) => ({ ...data, query: url.search })
