import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/app-layout'
import { NoEncontradoPage } from '@/features/no-encontrado-page'

export const router = createBrowserRouter([
  {
    path: '/login',
    lazy: async () => {
      const { LoginPage } = await import('@/features/auth/login-page')
      return { Component: LoginPage }
    },
  },
  {
    path: '/',
    Component: AppLayout,
    children: [
      {
        index: true,
        lazy: async () => {
          const { DashboardPage } = await import('@/features/dashboard/dashboard-page')
          return { Component: DashboardPage }
        },
      },
      {
        path: 'areas',
        lazy: async () => {
          const { AreasPage } = await import('@/features/areas/areas-page')
          return { Component: AreasPage }
        },
      },
      {
        path: 'areas/:id',
        lazy: async () => {
          const { AreaDetailPage } = await import('@/features/areas/area-detail-page')
          return { Component: AreaDetailPage }
        },
      },
      {
        path: 'ayuda',
        lazy: async () => {
          const { AyudaPage } = await import('@/features/ayuda/ayuda-page')
          return { Component: AyudaPage }
        },
      },
    ],
  },
  { path: '*', Component: NoEncontradoPage },
])
