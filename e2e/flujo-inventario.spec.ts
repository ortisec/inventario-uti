import { expect, test, type Page } from '@playwright/test'
import ExcelJS from 'exceljs'

const credenciales = {
  email: process.env.E2E_ADMIN_EMAIL ?? 'admin@uti.local',
  password: process.env.E2E_ADMIN_PASSWORD ?? 'Inventario2026!',
}

async function iniciarSesion(page: Page) {
  await page.goto('/login')
  await page.locator('#email').fill(credenciales.email)
  await page.locator('#password').fill(credenciales.password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Panel de control' })).toBeVisible()
}

test.describe('flujo de inventario contra Supabase local', () => {
  test.skip(process.env.E2E_REAL !== '1', 'Requiere Supabase local activo y E2E_REAL=1')

  test('registra un área, una computadora y un componente', async ({ page }) => {
    test.setTimeout(120_000)
    const erroresConsola: string[] = []
    page.on('console', (mensaje) => {
      if (mensaje.type() === 'error') erroresConsola.push(mensaje.text())
    })
    const sufijo = Date.now().toString(36).toUpperCase()
    const nombreArea = `Área E2E ${sufijo}`

    await iniciarSesion(page)

    // Área
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('link', { name: 'Áreas', exact: true })
      .click()
    await page.getByRole('button', { name: 'Nueva área' }).first().click()
    const dialogoArea = page.getByRole('dialog')
    await dialogoArea.locator('#area-nombre').fill(nombreArea)
    await dialogoArea.locator('#area-piso').fill('Segundo piso')
    await dialogoArea.getByRole('button', { name: 'Registrar área' }).click()
    await expect(page.getByRole('link', { name: nombreArea, exact: true })).toBeVisible()

    // Equipo principal
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('link', { name: 'Inventario', exact: true })
      .click()
    await page.getByRole('link', { name: 'Nuevo equipo' }).click()
    await page.getByLabel('Tipo de equipo').selectOption({ label: 'PC de escritorio' })
    await page.getByRole('button', { name: 'Generar' }).click()
    const campoCodigo = page.getByLabel('Código patrimonial')
    await expect(campoCodigo).toHaveValue(/^MD-PN-\d{4,}$/)
    const codigoPc = await campoCodigo.inputValue()
    expect(codigoPc).toMatch(/^MD-PN-\d{4,}$/)
    await page.getByLabel('Marca', { exact: true }).fill('HP')
    await page.getByLabel('Modelo', { exact: true }).fill('ProDesk E2E')
    await page.getByLabel('Área', { exact: true }).selectOption({ label: nombreArea })
    await page.getByRole('button', { name: 'Registrar equipo' }).click()
    await expect(page.getByRole('heading', { name: codigoPc })).toBeVisible()

    // Componente asociado
    await page.getByRole('link', { name: 'Agregar componente' }).click()
    await page.getByLabel('Tipo de equipo').selectOption({ label: 'Monitor' })
    await page.getByRole('button', { name: 'Generar' }).click()
    const campoCodigoMonitor = page.getByLabel('Código patrimonial')
    await expect(campoCodigoMonitor).toHaveValue(/^MD-PN-\d{4,}$/)
    const codigoMonitor = await campoCodigoMonitor.inputValue()
    await page.getByLabel('Marca', { exact: true }).fill('LG')
    await page.getByRole('button', { name: 'Registrar equipo' }).click()
    await expect(page.getByRole('heading', { name: codigoMonitor })).toBeVisible()

    // El componente aparece en la ficha del equipo principal
    await page.goto(`/equipos?q=${encodeURIComponent(codigoPc)}`)
    await page.getByRole('link', { name: codigoPc, exact: true }).click()
    await expect(page.getByRole('link', { name: codigoMonitor, exact: true })).toBeVisible()

    // Panel con indicadores
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('link', { name: 'Panel', exact: true })
      .click()
    await expect(page.getByText('Equipos activos')).toBeVisible()
    await expect(page.getByText('Computadoras', { exact: true }).first()).toBeVisible()

    // Buscador del inventario
    await page.goto(`/equipos?q=${encodeURIComponent(codigoPc)}`)
    await expect(page.getByRole('link', { name: codigoPc, exact: true })).toBeVisible()
    await expect(page.getByText('1 equipos encontrados')).toBeVisible()

    // Diálogo de exportación
    await page.getByRole('button', { name: 'Exportar' }).click()
    await expect(page.getByRole('dialog')).toContainText('Exportar inventario')
    await page.keyboard.press('Escape')

    expect(erroresConsola).toEqual([])
  })

  test('importa un equipo desde Excel', async ({ page }) => {
    test.setTimeout(120_000)
    await iniciarSesion(page)

    const codigo = `MD-PN-IMP-${Date.now().toString(36).toUpperCase()}`
    const libro = new ExcelJS.Workbook()
    const hoja = libro.addWorksheet('Equipos')
    hoja.addRow([
      'Código patrimonial',
      'Tipo *',
      'Marca',
      'Modelo',
      'Serie',
      'Área',
      'Estado',
      'Condición',
      'Usuario asignado',
      'Fecha de adquisición',
      'Proveedor',
      'Costo (S/)',
      'Garantía hasta',
      'Observaciones',
    ])
    hoja.addRow([
      codigo,
      'Impresora',
      'Epson',
      'L3250',
      'SERIE-E2E',
      '',
      'Operativo',
      'Bueno',
      '',
      '2025-03-15',
      'Proveedor E2E',
      850.5,
      '',
      'Importado por prueba automática',
    ])

    const buffer = Buffer.from(await libro.xlsx.writeBuffer())

    await page.goto('/importar')
    await page.locator('input[type="file"]').setInputFiles({
      name: 'importacion-e2e.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer,
    })

    await expect(page.getByText('Nuevos')).toBeVisible()
    await expect(page.getByRole('button', { name: /Importar 1 equipos válidos/ })).toBeVisible()

    await page.getByRole('button', { name: /Importar 1 equipos válidos/ }).click()
    await page.getByRole('button', { name: 'Importar ahora' }).click()
    await expect(page.getByText('Importación completada')).toBeVisible()

    await page.goto(`/equipos?q=${encodeURIComponent(codigo)}`)
    await expect(page.getByRole('link', { name: codigo, exact: true })).toBeVisible()
  })
})
