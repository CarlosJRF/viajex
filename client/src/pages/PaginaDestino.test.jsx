import { fireEvent, screen } from '@testing-library/react'
import { graphql, HttpResponse } from 'msw'
import { server } from '../mocks/server.js'
import { consultar } from '../lib/api.js'
import { RESERVAS } from '../graphql/reservas.js'
import { limpiarReservas, renderEnRuta } from '../test/utilidades.jsx'

const errorGraphQL = () => HttpResponse.json({ errors: [{ message: 'falla' }] })

describe('PaginaDestino', () => {
  afterEach(limpiarReservas)

  it('muestra el destino con sus vuelos, hoteles y tours', async () => {
    renderEnRuta('/destinos/d1')
    expect(screen.getByRole('status')).toHaveTextContent('Cargando destino…')
    expect(await screen.findByRole('heading', { name: 'Cusco', level: 1 })).toBeInTheDocument()
    expect(screen.getByText('Perú')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Sky Airline/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Palacio del Inka/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Valle Sagrado clásico/ })).toBeInTheDocument()
  })

  it('arma y confirma una reserva, y lleva a Mis reservas', async () => {
    renderEnRuta('/destinos/d1')
    fireEvent.click(await screen.findByRole('button', { name: /LATAM/ }))
    // El vuelo rellena las fechas
    expect(screen.getByLabelText('Fecha de salida')).toHaveValue('2027-03-10')
    expect(screen.getByLabelText('Fecha de regreso')).toHaveValue('2027-03-17')
    fireEvent.click(screen.getByRole('button', { name: /Casa Andina Cusco/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    expect(await screen.findByRole('heading', { name: 'Mis reservas' })).toBeInTheDocument()
    expect(await screen.findByText('Vuelo LATAM')).toBeInTheDocument()
    const { reservas } = await consultar(RESERVAS)
    // 389.000 × 1 pasajero + 68.000 × 7 noches
    expect(reservas).toHaveLength(1)
    expect(reservas[0].total).toBe(389000 + 68000 * 7)
  })

  it('muestra el error si no se puede crear la reserva', async () => {
    server.use(graphql.mutation('CrearReserva', errorGraphQL, { once: true }))
    renderEnRuta('/destinos/d1')
    fireEvent.click(await screen.findByRole('button', { name: /LATAM/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar reserva' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ocurrió un problema al procesar tu solicitud.')
    expect(screen.getByRole('heading', { name: 'Cusco', level: 1 })).toBeInTheDocument()
  })

  it('avisa cuando el destino no existe', async () => {
    renderEnRuta('/destinos/no-existe')
    expect(await screen.findByText('No encontramos ese destino.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a los destinos' })).toHaveAttribute('href', '/')
  })

  it('muestra un error de carga y permite reintentar', async () => {
    server.use(graphql.query('Destino', errorGraphQL, { once: true }))
    renderEnRuta('/destinos/d2')
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { name: 'Cancún', level: 1 })).toBeInTheDocument()
  })
})
