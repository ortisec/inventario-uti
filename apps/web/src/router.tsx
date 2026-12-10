import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/app-layout'
import { PantallaCarga } from '@/components/ui/feedback'
import { NoEncontradoPage } from '@/features/no-encontrado-page'

export const router = createBrowserRouter([
  {
    path: '/login',
    HydrateFallback: PantallaCarga,
    lazy: async () => {
      const { LoginPage } = await import('@/features/auth/login-page')
      return { Component: LoginPage }
    },
  },
  {
    path: '/',
    Component: AppLayout,
    HydrateFallback: PantallaCarga,
    children: [
      {
        index: true,
        lazy: async () => {
          const { DashboardPage } = await import('@/features/dashboard/dashboard-page')
          return { Component: DashboardPage }
        },
      },
      {
        path: 'equipos',
        lazy: async () => {
          const { EquiposPage } = await import('@/features/equipos/equipos-page')
          return { Component: EquiposPage }
        },
      },
      {
        path: 'equipos/nuevo',
        lazy: async () => {
          const { EquipoFormPage } = await import('@/features/equipos/equipo-form-page')
          return { Component: EquipoFormPage }
        },
      },
      {
        path: 'equipos/:id',
        lazy: async () => {
          const { EquipoDetailPage } = await import('@/features/equipos/equipo-detail-page')
          return { Component: EquipoDetailPage }
        },
      },
      {
        path: 'equipos/:id/editar',
        lazy: async () => {
          const { EquipoFormPage } = await import('@/features/equipos/equipo-form-page')
          return { Component: EquipoFormPage }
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
        path: 'importar',
        lazy: async () => {
          const { ImportarPage } = await import('@/features/importacion/importar-page')
          return { Component: ImportarPage }
        },
      },
      {
        path: 'etiquetas',
        lazy: async () => {
          const { EtiquetasPage } = await import('@/features/etiquetas/etiquetas-page')
          return { Component: EtiquetasPage }
        },
      },
      {
        path: 'configuracion',
        lazy: async () => {
          const { ConfiguracionPage } = await import('@/features/configuracion/configuracion-page')
          return { Component: ConfiguracionPage }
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
