import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  Upload,
} from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import {
  formatearNumero,
  importacionSchema,
  type Area,
  type ResultadoImportacion,
  type TipoEquipo,
} from '@uti/shared'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Spinner } from '@/components/ui/feedback'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { mensajeError } from '@/lib/utils'
import {
  buscarCodigosExistentes,
  importarEquipos,
  listarAreasActivas,
  listarTiposEquipo,
} from '@/features/equipos/api'
import type { FilaImportacion } from '@/features/reportes/tipos'

export function ImportarPage() {
  const queryClient = useQueryClient()
  const [filas, setFilas] = useState<FilaImportacion[]>([])
  const [nombreArchivo, setNombreArchivo] = useState<string | null>(null)
  const [analizando, setAnalizando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmar, setConfirmar] = useState(false)
  const [importando, setImportando] = useState(false)
  const [resultado, setResultado] = useState<ResultadoImportacion | null>(null)

  const { data: tipos } = useQuery({ queryKey: ['tipos-equipo'], queryFn: listarTiposEquipo })
  const { data: areas } = useQuery({ queryKey: ['areas-activas'], queryFn: listarAreasActivas })

  const validas = filas.filter((fila) => fila.errores.length === 0)
  const conErrores = filas.filter((fila) => fila.errores.length > 0)
  const nuevas = validas.filter((fila) => !fila.esActualizacion).length
  const actualizaciones = validas.filter((fila) => fila.esActualizacion).length

  async function descargarPlantilla() {
    try {
      const tiposActuales: TipoEquipo[] =
        tipos ??
        ((await queryClient.ensureQueryData({
          queryKey: ['tipos-equipo'],
          queryFn: listarTiposEquipo,
        })) as TipoEquipo[])
      const areasActuales: Pick<Area, 'id' | 'nombre'>[] =
        areas ??
        ((await queryClient.ensureQueryData({
          queryKey: ['areas-activas'],
          queryFn: listarAreasActivas,
        })) as Pick<Area, 'id' | 'nombre'>[])
      const { descargarPlantillaImportacion } = await import('@/features/reportes/excel')
      await descargarPlantillaImportacion(tiposActuales, areasActuales)
      toast.success('Plantilla descargada')
    } catch (plantillaError) {
      toast.error(mensajeError(plantillaError))
    }
  }

  async function analizarArchivo(archivo: File) {
    const validacion = importacionSchema.safeParse({ archivo })
    if (!validacion.success) {
      setError(validacion.error.issues[0]?.message ?? 'Archivo inválido')
      return
    }

    setAnalizando(true)
    setError(null)
    setResultado(null)
    setFilas([])

    try {
      const tiposActuales: TipoEquipo[] =
        tipos ??
        ((await queryClient.ensureQueryData({
          queryKey: ['tipos-equipo'],
          queryFn: listarTiposEquipo,
        })) as TipoEquipo[])
      const areasActuales: Pick<Area, 'id' | 'nombre'>[] =
        areas ??
        ((await queryClient.ensureQueryData({
          queryKey: ['areas-activas'],
          queryFn: listarAreasActivas,
        })) as Pick<Area, 'id' | 'nombre'>[])

      const { leerEquiposDesdeExcel } = await import('@/features/reportes/excel')
      const preliminares = await leerEquiposDesdeExcel(
        archivo,
        tiposActuales,
        areasActuales,
        new Set(),
      )
      const codigos = preliminares
        .map((fila) => fila.codigo)
        .filter((codigo): codigo is string => Boolean(codigo))
      const existentes = await buscarCodigosExistentes(codigos)

      setFilas(
        preliminares.map((fila) => ({
          ...fila,
          esActualizacion: Boolean(fila.codigo && existentes.has(fila.codigo)),
        })),
      )
      setNombreArchivo(archivo.name)
    } catch (lecturaError) {
      setError(mensajeError(lecturaError))
    } finally {
      setAnalizando(false)
    }
  }

  function alElegirArchivo(evento: React.ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    if (archivo) void analizarArchivo(archivo)
    evento.target.value = ''
  }

  function alSoltar(evento: React.DragEvent<HTMLLabelElement>) {
    evento.preventDefault()
    const archivo = evento.dataTransfer.files?.[0]
    if (archivo) void analizarArchivo(archivo)
  }

  async function confirmarImportacion() {
    setImportando(true)
    try {
      const lote = validas.map((fila) => ({
        codigo_patrimonial: fila.codigo,
        tipo_id: fila.tipoId,
        marca: fila.marca,
        modelo: fila.modelo,
        serie: fila.serie,
        area_id: fila.areaId,
        estado: fila.estado,
        condicion: fila.condicion,
        usuario_asignado: fila.usuarioAsignado,
        fecha_adquisicion: fila.fechaAdquisicion,
        proveedor: fila.proveedor,
        costo: fila.costo,
        garantia_hasta: fila.garantiaHasta,
        observaciones: fila.observaciones,
      }))

      const respuesta = await importarEquipos(lote)
      setResultado(respuesta)
      setFilas([])
      setNombreArchivo(null)
      setConfirmar(false)

      void queryClient.invalidateQueries({ queryKey: ['equipos'] })
      void queryClient.invalidateQueries({ queryKey: ['resumen-general'] })
      void queryClient.invalidateQueries({ queryKey: ['resumen-tipos'] })
      void queryClient.invalidateQueries({ queryKey: ['resumen-estados'] })
      void queryClient.invalidateQueries({ queryKey: ['areas'] })
      void queryClient.invalidateQueries({ queryKey: ['equipos-recientes'] })

      toast.success(
        `${formatearNumero(respuesta.creados)} equipos creados y ${formatearNumero(respuesta.actualizados)} actualizados`,
      )
    } catch (importError) {
      toast.error(mensajeError(importError))
    } finally {
      setImportando(false)
    }
  }

  async function descargarErrores() {
    const { exportarErroresImportacion } = await import('@/features/reportes/excel')
    exportarErroresImportacion(filas)
  }

  return (
    <div>
      <PageHeader
        titulo="Importar inventario"
        descripcion="Carga el inventario existente desde Excel. El sistema valida cada fila antes de guardar."
        acciones={
          <Button variant="outline" onClick={() => void descargarPlantilla()}>
            <Download />
            Descargar plantilla
          </Button>
        }
      />

      {resultado ? (
        <Card className="mb-4 border-emerald-200 bg-emerald-50/60">
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 size-5 text-emerald-600" />
              <div>
                <p className="font-medium text-emerald-800">Importación completada</p>
                <p className="text-sm text-emerald-700">
                  {formatearNumero(resultado.creados)} creados ·{' '}
                  {formatearNumero(resultado.actualizados)} actualizados ·{' '}
                  {formatearNumero(resultado.omitidos)} omitidos
                </p>
              </div>
            </div>
            <Button asChild variant="outline">
              <Link to="/equipos">Ver inventario</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>1. Sube el archivo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <label
              onDragOver={(evento) => evento.preventDefault()}
              onDrop={alSoltar}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-muted/30 px-6 py-10 text-center transition-colors hover:border-primary/50 hover:bg-primary/5"
            >
              <span className="rounded-full bg-primary/10 p-3 text-primary">
                {analizando ? <Spinner className="size-5" /> : <FileUp className="size-5" />}
              </span>
              <span className="text-sm font-medium">
                {analizando
                  ? 'Leyendo archivo…'
                  : 'Arrastra el Excel aquí o haz clic para elegirlo'}
              </span>
              <span className="text-xs text-muted-foreground">
                Formato .xlsx o .xlsm · máximo 5 MB
              </span>
              <input
                type="file"
                accept=".xlsx,.xlsm"
                className="sr-only"
                onChange={alElegirArchivo}
                disabled={analizando}
              />
            </label>

            {nombreArchivo ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <FileSpreadsheet className="size-4" />
                {nombreArchivo}
              </p>
            ) : null}

            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </p>
            ) : null}

            <div className="rounded-lg border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
              <p className="mb-1 font-medium text-foreground">Antes de importar</p>
              <ul className="list-inside list-disc space-y-1">
                <li>El tipo de equipo debe coincidir con el catálogo del sistema.</li>
                <li>Si el código patrimonial ya existe, el equipo se actualiza.</li>
                <li>Las filas con errores no se guardan; puedes corregirlas y volver a subir.</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Revisa y confirma</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {filas.length === 0 && !resultado ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
                <Upload className="size-6" />
                Sube un archivo para ver la vista previa.
              </div>
            ) : filas.length > 0 ? (
              <>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Filas leídas</p>
                    <p className="text-lg font-semibold tabular-nums">
                      {formatearNumero(filas.length)}
                    </p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Nuevos</p>
                    <p className="text-lg font-semibold tabular-nums text-emerald-700">
                      {formatearNumero(nuevas)}
                    </p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Actualizaciones</p>
                    <p className="text-lg font-semibold tabular-nums text-sky-700">
                      {formatearNumero(actualizaciones)}
                    </p>
                  </div>
                  <div className="rounded-lg border px-3 py-2">
                    <p className="text-xs text-muted-foreground">Con errores</p>
                    <p className="text-lg font-semibold tabular-nums text-destructive">
                      {formatearNumero(conErrores.length)}
                    </p>
                  </div>
                </div>

                {conErrores.length > 0 ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-sm">
                    <p className="flex items-center gap-2 font-medium text-amber-800">
                      <AlertTriangle className="size-4" />
                      {conErrores.length} filas necesitan corrección
                    </p>
                    <p className="mt-1 text-xs text-amber-700">
                      Puedes importar las filas válidas y corregir las demás después.
                    </p>
                    <Button
                      variant="link"
                      size="sm"
                      className="mt-1 h-auto px-0 text-amber-800"
                      onClick={() => void descargarErrores()}
                    >
                      Descargar errores (CSV)
                    </Button>
                  </div>
                ) : null}

                <Button
                  className="w-full"
                  size="lg"
                  disabled={validas.length === 0 || importando}
                  onClick={() => setConfirmar(true)}
                >
                  <Upload />
                  Importar {formatearNumero(validas.length)} equipos válidos
                </Button>
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {filas.length > 0 ? (
        <div className="mt-4 rounded-xl border bg-card shadow-sm">
          <div className="border-b px-4 py-3">
            <h2 className="text-sm font-semibold">Vista previa</h2>
            <p className="text-xs text-muted-foreground">
              Se muestran las primeras 50 filas de {formatearNumero(filas.length)}.
            </p>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fila</TableHead>
                <TableHead>Código</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Marca / modelo</TableHead>
                <TableHead>Área</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Resultado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.slice(0, 50).map((fila) => (
                <TableRow key={fila.fila}>
                  <TableCell className="tabular-nums text-muted-foreground">{fila.fila}</TableCell>
                  <TableCell>{fila.codigo ?? 'Sin código'}</TableCell>
                  <TableCell>{fila.tipo}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {[fila.marca, fila.modelo].filter(Boolean).join(' ') || '—'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{fila.area ?? '—'}</TableCell>
                  <TableCell>{fila.estado}</TableCell>
                  <TableCell>
                    {fila.errores.length === 0 ? (
                      <Badge variant={fila.esActualizacion ? 'default' : 'success'}>
                        {fila.esActualizacion ? 'Actualiza' : 'Nuevo'}
                      </Badge>
                    ) : (
                      <div className="space-y-1">
                        <Badge variant="danger">Error</Badge>
                        <p className="max-w-xs text-xs text-destructive">
                          {fila.errores.join(' · ')}
                        </p>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}

      <ConfirmDialog
        abierto={confirmar}
        onCambiar={setConfirmar}
        titulo="Confirmar importación"
        descripcion={`Se guardarán ${formatearNumero(validas.length)} equipos. Las filas con errores no se incluirán.`}
        textoConfirmar="Importar ahora"
        cargando={importando}
        onConfirmar={() => void confirmarImportacion()}
      />
    </div>
  )
}
