export const stages = ['Requested', 'Booked', 'Teaching', 'Complete']
export const courses = [
  'Algebra',
  'Chemistry',
  'Statistics',
  'Calculus',
  'Biology',
  'Geometry',
  'Physics',
  'Literature',
  'History',
  'Economics',
].flatMap((subject) =>
  Array.from({ length: 30 }, (_, i) => subject + ' ' + (101 + i)),
)
export const rooms = ['Maple', 'Birch', 'Elm']
export const routes = {
  home: 'Home',
  requests: 'Requests',
  new: 'New request',
  board: 'Board',
  notes: 'Lesson notes',
  schedule: 'Schedule',
  activity: 'Activity',
  inbox: 'Inbox',
  settings: 'Settings',
  admin: 'Program',
  help: 'Help',
  login: 'Sign in',
}
export const allowed = (route, role) =>
  route === 'admin'
    ? role === 'admin'
    : !['board', 'schedule'].includes(route) || role !== 'learner'
