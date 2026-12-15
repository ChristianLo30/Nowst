// Adaptado de la configuración docente de modularidad a Nowst.
module.exports = {
  forbidden: [
    {
      name: 'sin-dependencias-circulares',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'presentacion-no-accede-a-persistencia',
      severity: 'error',
      from: { path: '^src/presentation/' },
      to: { path: '^src/persistence/' },
    },
    {
      name: 'dominio-no-depende-de-capas-ni-frameworks',
      severity: 'error',
      from: { path: '^src/domain/' },
      to: { path: '^(src/(presentation|application|persistence)/|node_modules/express/|(?:node:)?sqlite$)' },
    },
    {
      name: 'aplicacion-no-importa-persistencia-concreta',
      severity: 'error',
      from: { path: '^src/application/' },
      to: { path: '^src/persistence/' },
    },
  ],
  options: { doNotFollow: { path: 'node_modules' } },
};
