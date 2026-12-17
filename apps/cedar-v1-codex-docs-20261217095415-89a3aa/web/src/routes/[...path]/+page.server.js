export const load = ({ locals, params }) => ({
  user: locals.user,
  status: locals.status,
  path: params.path,
})
