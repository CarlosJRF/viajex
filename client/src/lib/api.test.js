import { graphql, http, HttpResponse } from 'msw'
import { server } from '../mocks/server.js'
import { consultar, obtenerJSON } from './api.js'
import { DESTINO } from '../graphql/destinos.js'

const ERROR_CONEXION = 'No pudimos conectar con el servidor. Inténtalo nuevamente.'
const ERROR_GRAPHQL = 'Ocurrió un problema al procesar tu solicitud.'

describe('obtenerJSON (REST)', () => {
  it('obtiene el listado de destinos desde el mock', async () => {
    const destinos = await obtenerJSON('api/destinos')
    expect(destinos).toHaveLength(5)
    expect(destinos[0]).toMatchObject({ id: 'd1', nombre: 'Cusco', pais: { nombre: 'Perú' } })
    // El listado no expone las opciones de reserva
    expect(destinos[0]).not.toHaveProperty('vuelos')
  })

  it('lanza un error amigable si el servidor responde con error', async () => {
    server.use(http.get('*/api/destinos', () => new HttpResponse(null, { status: 500 })))
    await expect(obtenerJSON('api/destinos')).rejects.toThrow(ERROR_CONEXION)
  })

  it('lanza un error amigable si falla la red', async () => {
    server.use(http.get('*/api/destinos', () => HttpResponse.error()))
    await expect(obtenerJSON('api/destinos')).rejects.toThrow(ERROR_CONEXION)
  })

  it('relanza la cancelación tal cual', async () => {
    const control = new AbortController()
    control.abort()
    await expect(obtenerJSON('api/destinos', { signal: control.signal })).rejects.toMatchObject({
      name: 'AbortError',
    })
  })
})

describe('consultar (GraphQL)', () => {
  it('devuelve data de la consulta', async () => {
    const { destino } = await consultar(DESTINO, { id: 'd2' })
    expect(destino.nombre).toBe('Cancún')
    expect(destino.vuelos).toHaveLength(3)
  })

  it('lanza un error amigable si la respuesta trae errores GraphQL', async () => {
    server.use(
      graphql.query('Destino', () => HttpResponse.json({ errors: [{ message: 'falla interna' }] })),
    )
    await expect(consultar(DESTINO, { id: 'd1' })).rejects.toThrow(ERROR_GRAPHQL)
  })
})
