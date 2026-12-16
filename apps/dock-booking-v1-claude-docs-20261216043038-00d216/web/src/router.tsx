// Every screen has its own URL through the router; heavy screens are split into their own chunks.
import { lazy, Suspense, type ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { Frame, NotFound, RouteError } from './Frame'
import { SignIn } from './pages/SignIn'
import { SkeletonRows } from './lib/ui'

const page = (load: () => Promise<{ default: ComponentType }>) => {
  const Component = lazy(load)
  return <Suspense fallback={<div className="page-body"><SkeletonRows rows={10} /></div>}><Component /></Suspense>
}

export const router = createBrowserRouter([
  { path: '/sign-in', element: <SignIn /> },
  {
    path: '/', element: <Frame />, errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="/overview" replace /> },
      { path: 'overview', element: page(() => import('./pages/Overview')) },
      { path: 'planner', element: page(() => import('./pages/Planner')) },
      { path: 'day/:date', element: page(() => import('./pages/DaySheet')) },
      { path: 'bookings', element: page(() => import('./pages/Bookings')) },
      { path: 'bookings/new', element: page(() => import('./pages/BookingForm')) },
      { path: 'bookings/:id', element: page(() => import('./pages/BookingDetail')) },
      { path: 'bookings/:id/edit', element: page(() => import('./pages/BookingForm')) },
      { path: 'messages', element: page(() => import('./pages/Messages')) },
      { path: 'messages/:bookingId', element: page(() => import('./pages/Messages')) },
      { path: 'detention', element: page(() => import('./pages/Detention')) },
      { path: 'turnaround', element: page(() => import('./pages/Turnaround')) },
      { path: 'notifications', element: page(() => import('./pages/Notifications')) },
      { path: 'settings', element: page(() => import('./pages/Settings')) },
      { path: 'account', element: page(() => import('./pages/Account')) },
      { path: '*', element: <NotFound /> }
    ]
  }
])
