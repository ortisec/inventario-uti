# Documento de requerimientos

## Sistema de Inventario de Equipos Tecnológicos — Municipalidad Distrital de Pueblo Nuevo

| Campo               | Valor                                         |
| ------------------- | --------------------------------------------- |
| Versión             | 1.0                                           |
| Fecha               | 10/12/2026                                    |
| Área usuaria        | Unidad de Tecnologías de la Información (UTI) |
| Responsable técnico | José Guillermo Ortiz Quispe                   |
| Estado              | Aprobado para desarrollo de la versión 1      |

---

## 1. Contexto

La UTI de la Municipalidad Distrital de Pueblo Nuevo administra los equipos tecnológicos de
todas las áreas de la institución. Actualmente el control se realiza en hojas de cálculo
independientes, lo que provoca duplicidad de información, pérdida de trazabilidad y
dificultad para responder consultas como "¿cuántas computadoras tiene el área de Rentas?"
o "¿qué equipos están inoperativos?".

Este documento define el alcance de la primera versión del sistema web de inventario y
sirve como base para la aceptación del producto.

## 2. Objetivos

1. Centralizar el inventario de equipos tecnológicos en una única base de datos.
2. Organizar los equipos por área municipal y por tipo de equipo.
3. Registrar equipos completos (computadora con sus componentes) y componentes sueltos.
4. Permitir consultas rápidas y reportes exportables sin trabajo manual.
5. Reducir el tiempo de elaboración de reportes de inventario a menos de 5 minutos.

## 3. Actores

| Actor             | Descripción                   | Permisos                                                      |
| ----------------- | ----------------------------- | ------------------------------------------------------------- |
| Administrador UTI | Personal designado por la UTI | Acceso total: crear, editar, dar de baja, importar y exportar |
| Sistema           | Supabase Auth y PostgreSQL    | Autenticación, RLS y validación de integridad                 |

No existen roles adicionales en la versión 1. El registro público de usuarios está
deshabilitado; las cuentas se crean desde el panel de administración de Supabase.

## 4. Alcance de la versión 1

### 4.1 Módulos incluidos

1. Autenticación con correo y contraseña.
2. Áreas municipales.
3. Inventario de equipos y componentes.
4. Panel de indicadores.
5. Importación desde Excel.
6. Exportación a Excel/CSV y PDF.
7. Etiquetas con código QR.
8. Configuración de tipos de equipo y datos de la entidad.

### 4.2 Fuera del alcance

- Solicitudes o tickets de soporte técnico.
- Mantenimientos preventivos y correctivos.
- Historial de movimientos y actas de entrega con firma.
- Roles múltiples y acceso público.
- Integración con SIGA u otros sistemas institucionales.
- Aplicación móvil nativa.

## 5. Requerimientos funcionales

### 5.1 Autenticación

| ID    | Requerimiento                                                                    | Prioridad |
| ----- | -------------------------------------------------------------------------------- | --------- |
| RF-01 | El sistema debe permitir iniciar sesión con correo y contraseña.                 | Alta      |
| RF-02 | El sistema debe mantener la sesión activa y cerrarla al vencer el token.         | Alta      |
| RF-03 | Toda ruta interna debe exigir sesión; sin sesión se redirige al login.           | Alta      |
| RF-04 | El sistema debe permitir solicitar el restablecimiento de contraseña por correo. | Media     |

### 5.2 Áreas

| ID    | Requerimiento                                                       | Prioridad |
| ----- | ------------------------------------------------------------------- | --------- |
| RF-05 | Registrar áreas con nombre único, piso/ubicación y responsable.     | Alta      |
| RF-06 | Editar y desactivar áreas sin eliminar su historial de equipos.     | Alta      |
| RF-07 | Mostrar por área el total de equipos, computadoras y componentes.   | Alta      |
| RF-08 | Listar los equipos de un área y registrar un equipo desde esa área. | Media     |

### 5.3 Equipos y componentes

| ID    | Requerimiento                                                                                                     | Prioridad |
| ----- | ----------------------------------------------------------------------------------------------------------------- | --------- |
| RF-09 | Registrar equipos con tipo, código patrimonial, marca, modelo, serie, estado, condición, área y usuario asignado. | Alta      |
| RF-10 | Registrar datos de adquisición: fecha, proveedor, costo y fin de garantía.                                        | Media     |
| RF-11 | El código patrimonial debe ser único cuando se informa; puede quedar vacío.                                       | Alta      |
| RF-12 | Asociar componentes (monitor, teclado, mouse, UPS, etc.) a un equipo principal.                                   | Alta      |
| RF-13 | Un componente no puede tener a su vez componentes (un solo nivel de jerarquía).                                   | Alta      |
| RF-14 | Un componente puede desasociarse y reasignarse a otro equipo principal.                                           | Alta      |
| RF-15 | Al asociar un componente, este hereda el área del equipo principal.                                               | Media     |
| RF-16 | Al dar de baja un equipo principal, sus componentes quedan sueltos y en estado "almacén".                         | Media     |
| RF-17 | Cambiar el estado y la condición de un equipo.                                                                    | Alta      |
| RF-18 | Dar de baja lógica un equipo, conservando el registro.                                                            | Alta      |
| RF-19 | Buscar equipos por código patrimonial, serie, marca, modelo o usuario asignado.                                   | Alta      |
| RF-20 | Filtrar equipos por área, tipo, estado, condición y jerarquía.                                                    | Alta      |
| RF-21 | Paginar los resultados en servidor (25, 50 o 100 filas).                                                          | Alta      |
| RF-22 | Adjuntar una fotografía opcional al equipo (máximo 5 MB, comprimida).                                             | Baja      |

### 5.4 Panel de indicadores

| ID    | Requerimiento                                                  | Prioridad |
| ----- | -------------------------------------------------------------- | --------- |
| RF-23 | Mostrar total de equipos, computadoras y componentes activos.  | Alta      |
| RF-24 | Mostrar distribución de equipos por área y por tipo.           | Alta      |
| RF-25 | Mostrar distribución por estado y condición.                   | Media     |
| RF-26 | Alertar sobre equipos principales sin componentes registrados. | Media     |
| RF-27 | Permitir navegar del indicador al inventario filtrado.         | Media     |

### 5.5 Importación y exportación

| ID    | Requerimiento                                                                     | Prioridad |
| ----- | --------------------------------------------------------------------------------- | --------- |
| RF-28 | Descargar una plantilla Excel con hojas de referencia de áreas y tipos.           | Alta      |
| RF-29 | Importar equipos desde Excel con validación previa y reporte de errores por fila. | Alta      |
| RF-30 | Actualizar equipos existentes por código patrimonial sin duplicarlos.             | Alta      |
| RF-31 | Exportar el inventario filtrado a Excel y CSV.                                    | Alta      |
| RF-32 | Exportar a PDF el inventario de un área.                                          | Media     |
| RF-33 | Generar etiquetas PDF con QR, código patrimonial, tipo y área.                    | Media     |

### 5.6 Configuración

| ID    | Requerimiento                                                                   | Prioridad |
| ----- | ------------------------------------------------------------------------------- | --------- |
| RF-34 | Administrar los tipos de equipo y marcar cuáles son componentes o computadoras. | Media     |
| RF-35 | Configurar el nombre de la entidad y el prefijo de códigos patrimoniales.       | Baja      |

## 6. Requerimientos no funcionales

| ID     | Requerimiento                                                                          |
| ------ | -------------------------------------------------------------------------------------- |
| RNF-01 | La interfaz debe estar completamente en español y ser usable en tablet y celular.      |
| RNF-02 | El listado de 2.000 equipos debe responder en menos de 1,5 s en red local.             |
| RNF-03 | Toda operación de escritura debe validarse en el cliente y en la base de datos.        |
| RNF-04 | RLS activo en todas las tablas; ningún dato accesible sin autenticación.               |
| RNF-05 | Registro público deshabilitado; solo el administrador crea cuentas.                    |
| RNF-06 | Accesibilidad básica: navegación por teclado, etiquetas en formularios y contraste AA. |
| RNF-07 | Los reportes deben respetar tildes y ñ en PDF y Excel.                                 |
| RNF-08 | Respaldos automáticos semanales de la base de datos.                                   |
| RNF-09 | Despliegue continuo con previsualización por rama y rollback inmediato.                |
| RNF-10 | Código tipado, sin `any` implícitos y con verificación de tipos en CI.                 |

## 7. Reglas de negocio

1. Un área no se elimina, se desactiva; sus equipos conservan la referencia.
2. Un equipo dado de baja no puede recibir componentes.
3. Un equipo con componentes no puede convertirse en componente de otro.
4. El estado "baja" en un equipo principal libera a sus componentes hacia "almacén".
5. El área de un componente siempre coincide con la de su equipo principal mientras esté asociado.
6. El código patrimonial y la serie se normalizan (mayúsculas, sin espacios extremos).
7. Los costos se almacenan con dos decimales y moneda soles (PEN).

## 8. Modelo de datos (resumen)

- `areas`: catálogo de áreas municipales.
- `tipos_equipo`: catálogo con marcas `es_computadora` y `es_componente`.
- `equipos`: inventario con jerarquía de un nivel (`equipo_padre_id`), estado, condición y datos de adquisición.
- `configuracion`: fila única con datos de la entidad y prefijo de códigos.
- Vistas `v_areas_resumen` y `v_inventario` para consultas agregadas y listados.

El detalle completo, índices y políticas se documenta en `docs/modelo-datos.md`.

## 9. Criterios de aceptación

1. Un usuario sin sesión no puede leer ni escribir ninguna tabla (probado con la clave anónima).
2. Se registra una computadora con cuatro componentes y el resumen del área la contabiliza como una computadora y cuatro componentes.
3. Al reasignar el monitor a otra computadora, el movimiento queda reflejado en ambas fichas y en los totales.
4. Al dar de baja la computadora, sus componentes quedan en almacén y sin padre.
5. La importación de 300 filas con 5 errores rechaza solo las filas inválidas y permite corregirlas.
6. El inventario exportado a Excel coincide fila a fila con el listado filtrado en pantalla.
7. Las etiquetas QR impresas abren la ficha correcta del equipo.
8. El sistema funciona en Chrome, Edge y Firefox actuales, en escritorio y tablet.

## 10. Glosario

- **Equipo principal**: computadora, laptop, impresora u otro bien que puede tener componentes.
- **Componente**: periférico o accesorio que se asocia a un equipo principal.
- **Baja**: retiro lógico del inventario activo sin borrar el registro.
- **Condición**: estado físico del bien (bueno, regular, malo).
- **Estado**: situación operativa (operativo, mantenimiento, observado, almacén, baja).

## 11. Trazabilidad con el plan

| Fase | Requerimientos cubiertos                  |
| ---- | ----------------------------------------- |
| 0    | Documento de requerimientos               |
| 1    | RNF-03, RNF-04, RNF-05, reglas de negocio |
| 2    | RF-01 a RF-08                             |
| 3    | RF-09 a RF-22                             |
| 4    | RF-23 a RF-27                             |
| 5    | RF-28 a RF-35                             |
| 6    | RNF-01, RNF-02, RNF-06 a RNF-10           |
