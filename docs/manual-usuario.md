# Manual de usuario

## Sistema de Inventario de Equipos Tecnológicos — MD Pueblo Nuevo

Este manual está dirigido al personal de la UTI que registrará y consultará el inventario.
No requiere conocimientos técnicos.

---

## 1. Ingreso al sistema

1. Abre el navegador (Chrome, Edge o Firefox) e ingresa a la dirección del sistema.
2. Escribe tu correo institucional y tu contraseña.
3. Pulsa **Entrar**.

Si olvidaste tu contraseña, usa **¿Olvidaste tu contraseña?** y revisa el correo registrado.
Las cuentas las crea la UTI; no existe registro público.

## 2. Recorrido general

El menú lateral tiene estas secciones:

| Sección           | Para qué sirve                                |
| ----------------- | --------------------------------------------- |
| **Panel**         | Ver totales, áreas con más equipos y alertas. |
| **Inventario**    | Buscar, filtrar, registrar y editar equipos.  |
| **Áreas**         | Crear y mantener las áreas municipales.       |
| **Importar**      | Cargar el inventario desde un Excel.          |
| **Etiquetas QR**  | Imprimir etiquetas para los equipos.          |
| **Configuración** | Datos de la entidad y tipos de equipo.        |
| **Ayuda**         | Esta guía resumida.                           |

## 3. Registrar un área

1. Entra a **Áreas** y pulsa **Nueva área**.
2. Completa el nombre (obligatorio), piso o ubicación y responsable.
3. Pulsa **Registrar área**.

Las áreas no se eliminan: se **desactivan** con el botón de encendido. Un área inactiva deja
de aparecer al asignar equipos, pero conserva los que ya tenía.

## 4. Registrar un equipo

1. Entra a **Inventario** y pulsa **Nuevo equipo**.
2. Elige el **tipo de equipo** (obligatorio).
3. Completa el código patrimonial. Puedes escribir el código del bien o pulsar **Generar**
   para obtener el siguiente correlativo (por ejemplo `MD-PN-0007`).
4. Registra marca, modelo y serie.
5. Selecciona el **área** y, si corresponde, el **usuario asignado**.
6. Indica estado y condición.
7. Si conoces los datos de compra, completa fecha, proveedor, costo y garantía.
8. Pulsa **Registrar equipo**.

> El código patrimonial no se puede repetir. Si aparece un aviso de código duplicado,
> revisa si el bien ya estaba registrado.

## 5. Equipos completos y componentes

Una computadora puede tener asociados su monitor, teclado, mouse y UPS. Hay tres formas de
trabajar con componentes:

1. **Crear un componente nuevo**: abre la ficha de la computadora y pulsa
   **Agregar componente**. El área se hereda automáticamente.
2. **Asociar un componente existente**: en la ficha de la computadora pulsa
   **Asociar existente** y elige un componente que esté suelto.
3. **Mover un componente**: abre la ficha del componente, pulsa **Editar** y selecciona otro
   equipo principal.

Un componente no puede contener otros componentes. Si necesitas mover un monitor de una PC a
otra, primero desasócialo con el botón de llave en la ficha de la computadora.

## 6. Dar de baja y reactivar

- **Dar de baja**: en la ficha del equipo pulsa **Dar de baja**. El equipo deja de contar como
  operativo. Si era una computadora con componentes, estos pasan a **almacén** y quedan libres.
- **Reactivar**: en un equipo dado de baja pulsa **Reactivar** para volverlo operativo.

No existe borrado definitivo: el historial se conserva.

## 7. Buscar y filtrar

En **Inventario** puedes:

- Buscar por código patrimonial, serie, marca, modelo o usuario asignado.
- Filtrar por área, tipo, estado, condición y jerarquía (principales, componentes o sueltos).
- Cambiar las filas por página (25, 50 o 100).

Los filtros quedan en la dirección del navegador, así puedes guardarla como favorito.

## 8. Importar desde Excel

1. Entra a **Importar** y pulsa **Descargar plantilla**.
2. Abre la plantilla y completa **una fila por equipo**. No borres los encabezados.
3. Guarda el archivo y súbelo en la misma pantalla (arrastrándolo o haciendo clic).
4. Revisa la vista previa:
   - **Nuevo**: el código no existe y se creará.
   - **Actualiza**: el código ya existe y se actualizarán sus datos.
   - **Error**: la fila tiene un problema y no se guardará.
5. Si hay errores, descarga el CSV de errores, corrige el Excel y vuelve a subirlo.
6. Pulsa **Importar N equipos válidos** y confirma.

Recomendaciones:

- Usa exactamente los nombres de tipo y área de la hoja **Referencia**.
- Las fechas van en formato `AAAA-MM-DD` (ejemplo: `2025-03-15`).
- Si dejas estado o condición vacíos se usa _Operativo_ y _Bueno_.

## 9. Exportar reportes

En **Inventario** pulsa **Exportar** y elige:

- **Excel**: inventario con formato, listo para filtrar o imprimir.
- **CSV**: para otros sistemas.
- **PDF**: documento imprimible para archivo.

Se exportan los equipos que coinciden con los filtros aplicados en ese momento.

## 10. Etiquetas QR

1. Entra a **Etiquetas QR** y filtra por área si lo necesitas.
2. Marca los equipos (o pulsa **Seleccionar visibles**).
3. Pulsa **Generar PDF**.
4. Imprime el PDF en hoja A4 y recorta las etiquetas por las líneas punteadas.

Al escanear el QR se abre la ficha del equipo en el sistema. Para verla se necesita una
sesión activa, así que el QR es de uso interno.

## 11. Configuración

- **Datos de la entidad**: nombre y siglas que aparecen en reportes, y prefijo de códigos.
- **Tipos de equipo**: agrega tipos nuevos (por ejemplo, _Plotter_), marca si son computadora
  o componente y desactiva los que ya no uses.

Los cambios de configuración se reflejan en los formularios y las etiquetas nuevas.

## 12. Preguntas frecuentes

**¿Puedo borrar un equipo?**
No. Se da de baja para conservar el historial. Si fue un error de registro, edítalo o
desactívalo.

**Registré mal el área de una computadora.**
Edita la computadora y cambia el área: sus componentes se actualizan automáticamente.

**El Excel no se carga.**
Verifica que sea `.xlsx`, que exista la columna **Tipo** y que los tipos y áreas coincidan con
el catálogo. La pantalla de importación indica el error de cada fila.

**¿Los datos están respaldados?**
Sí. La base de datos se respalda semanalmente de forma automática. Si necesitas una copia
puntual, exporta el inventario a Excel.

**¿Puedo usar el sistema desde el celular?**
Sí, la interfaz se adapta a tablet y celular; las tablas se desplazan horizontalmente.

---

Para soporte, contacta a la Unidad de Tecnologías de la Información de la Municipalidad
Distrital de Pueblo Nuevo.
