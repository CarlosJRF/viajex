import { makeExecutableSchema } from '@graphql-tools/schema'
import { consultar } from '../lib/api.js'
import { ACTUALIZAR_RESERVA, ELIMINAR_RESERVA, RESERVA, RESERVAS } from '../graphql/reservas.js'
import { DESTINO } from '../graphql/destinos.js'
import { crearReserva, limpiarReservas, reservaCusco } from '../test/utilidades.jsx'
import { crearStore } from './resolvers.js'
import { typeDefs } from './schema.js'

const ERROR_GRAPHQL = 'Ocurrió un problema al procesar tu solicitud.'
const { destinoId, ...cambiosCusco } = reservaCusco

// Contrato GraphQL que atiende MSW (contracts/schema.graphql)
describe('API GraphQL simulada con MSW', () => {
  afterEach(limpiarReservas)

  it('devuelve null para un destino inexistente', async () => {
    expect((await consultar(DESTINO, { id: 'no-existe' })).destino).toBeNull()
  })

  it('crea una reserva, la lista y la guarda en localStorage', async () => {
    const id = await crearReserva()
    const { reservas } = await consultar(RESERVAS)
    expect(reservas).toHaveLength(1)
    expect(reservas[0]).toMatchObject({
      id,
      pasajeros: 2,
      destino: { nombre: 'Cusco' },
      vuelo: { aerolinea: 'LATAM' },
      hotel: { nombre: 'Casa Andina Cusco' },
      tours: [{ id: 't2' }],
    })
    const guardadas = JSON.parse(localStorage.getItem('viajex:reservas'))
    expect(guardadas[0]).toMatchObject({ id, destinoId: 'd1', vueloId: 'v1', tourIds: ['t2'] })
  })

  it('rechaza un destino inexistente o servicios de otro destino', async () => {
    await expect(crearReserva({ ...reservaCusco, destinoId: 'x' })).rejects.toThrow(ERROR_GRAPHQL)
    await expect(crearReserva({ ...reservaCusco, vueloId: 'v3' })).rejects.toThrow(ERROR_GRAPHQL)
    await expect(crearReserva({ ...reservaCusco, hotelId: 'h4' })).rejects.toThrow(ERROR_GRAPHQL)
    await expect(crearReserva({ ...reservaCusco, tourIds: ['t3'] })).rejects.toThrow(ERROR_GRAPHQL)
  })

  it('actualiza los campos editables de una reserva', async () => {
    const id = await crearReserva()
    const cambios = { ...cambiosCusco, vueloId: null, hotelId: 'h2', tourIds: [], pasajeros: 1, total: 1 }
    const { actualizarReserva } = await consultar(ACTUALIZAR_RESERVA, { id, cambios })
    expect(actualizarReserva).toMatchObject({ id, vuelo: null, hotel: { id: 'h2' }, tours: [], pasajeros: 1 })
    expect(actualizarReserva.destino.id).toBe('d1')
  })

  it('obtiene una reserva por id y null si no existe', async () => {
    const id = await crearReserva()
    expect((await consultar(RESERVA, { id })).reserva.id).toBe(id)
    expect((await consultar(RESERVA, { id: 'no-existe' })).reserva).toBeNull()
  })

  it('elimina una reserva y falla con una inexistente', async () => {
    const id = await crearReserva()
    expect((await consultar(ELIMINAR_RESERVA, { id })).eliminarReserva).toBe(id)
    expect((await consultar(RESERVAS)).reservas).toEqual([])
    await expect(consultar(ELIMINAR_RESERVA, { id })).rejects.toThrow(ERROR_GRAPHQL)
    await expect(
      consultar(ACTUALIZAR_RESERVA, { id, cambios: cambiosCusco }),
    ).rejects.toThrow(ERROR_GRAPHQL)
  })
})

describe('crearStore', () => {
  afterEach(() => localStorage.clear())

  it('restaura las reservas guardadas que siguen siendo válidas', () => {
    const guardadas = [
      { id: 'r1', ...reservaCusco },
      { id: 'r2', ...reservaCusco, destinoId: 'no-existe' },
      { id: 'r3', ...reservaCusco, vueloId: 'v3' },
    ]
    localStorage.setItem('viajex:reservas', JSON.stringify(guardadas))
    const store = crearStore(makeExecutableSchema({ typeDefs }))
    const ids = store.get('Query', 'ROOT', 'reservas').map((ref) => ref.$ref.key)
    expect(ids).toEqual(['r1'])
  })
})
