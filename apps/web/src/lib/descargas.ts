export function descargarBlob(blob: Blob, nombreArchivo: string) {
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombreArchivo
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  URL.revokeObjectURL(url)
}

export function descargarTexto(texto: string, nombreArchivo: string, tipoMime: string) {
  descargarBlob(new Blob([texto], { type: tipoMime }), nombreArchivo)
}

export function sufijoFecha(): string {
  return new Date().toISOString().slice(0, 10)
}
