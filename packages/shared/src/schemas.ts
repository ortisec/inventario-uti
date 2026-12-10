const fechaIso = (mensaje: string) =>
  z
    .string()
    .trim()
    .refine((valor) => valor === '' || /^\d{4}-\d{2}-\d{2}$/.test(valor), mensaje)
    .nullable()
    .transform((valor) => (valor && valor !== '' ? valor : null))