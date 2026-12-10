import { fireEvent, screen, waitFor } from '@testing-library/react'
import { graphql, HttpResponse } from 'msw'
import { server } from '../mocks/server.js'
import { crearReserva, limpiarReservas, renderEnRuta, reservaCusco } from '../test/utilidades.jsx'

const errorGraphQL = () => HttpResponse.json({ errors: [{ message: 'falla' }] })

describe('PaginaReservas', () => {
  beforeEach(() => jest.spyOn(window, 'confirm').mockReturnValue(true))
  afterEach(async () => {
    jest.restoreAllMocks()
    await limpiarReservas()
  })

  it('invita a explorar destinos cuando no hay reservas', async () => {
    renderEnRuta('/reservas')
    expect(screen.getByRole('status')).toHaveTextContent('Cargando reservas…')
    expect(await screen.findByText(/Aún no tienes reservas/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver destinos' })).toHaveAttribute('href', '/')
  })

  it('lista las reservas guardadas', async () => {
    await crearReserva()
    await crearReserva({ ...reservaCusco, vueloId: null, hotelId: 'h2', tourIds: [] })
    renderEnRuta('/reservas')
    expect(await screen.findAllByRole('article')).toHaveLength(2)
    expect(screen.getByText('Hotel Palacio del Inka')).toBeInTheDocument()
  })

  it('elimina una reserva tras confirmar', async () => {
    await crearReserva()
    renderEnRuta('/reservas')
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))
    expect(window.confirm).toHaveBeenCalledWith('¿Eliminar esta reserva?')
    expect(await screen.findByText(/Aún no tienes reservas/)).toBeInTheDocument()
  })

  it('no elimina si el usuario cancela', async () => {
    window.confirm.mockReturnValue(false)
    await crearReserva()
    renderEnRuta('/reservas')
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1))
  })

  it('muestra el error si falla la eliminación', async () => {
    server.use(graphql.mutation('EliminarReserva', errorGraphQL, { once: true }))
    await crearReserva()
    renderEnRuta('/reservas')
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ocurrió un problema')
    expect(screen.getAllByRole('article')).toHaveLength(1)
  })

  it('muestra un error de carga y permite reintentar', async () => {
    server.use(graphql.query('Reservas', errorGraphQL, { once: true }))
    renderEnRuta('/reservas')
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText(/Aún no tienes reservas/)).toBeInTheDocument()
  })
})
