import { expect, test } from '@playwright/test'

test('redirige al login cuando no hay sesión activa', async ({ page }) => {
  const errores: string[] = []
  page.on('pageerror', (error) => errores.push(error.message))

  await page.goto('/equipos')

  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
  await expect(page.locator('#email')).toBeVisible()
  await expect(page.locator('#password')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeEnabled()
  expect(errores).toEqual([])
})

test('valida los campos obligatorios del login', async ({ page }) => {
  await page.goto('/login')

  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.getByText('Ingresa un correo electrónico válido')).toBeVisible()
  await expect(page.getByText('La contraseña debe tener al menos 6 caracteres')).toBeVisible()
})

test('muestra la página 404 para rutas desconocidas', async ({ page }) => {
  await page.goto('/ruta-que-no-existe')

  await expect(page.getByRole('heading', { name: 'Página no encontrada' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Volver al panel' })).toBeVisible()
})
