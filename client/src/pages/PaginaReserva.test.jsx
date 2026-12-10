import { fireEvent, screen } from '@testing-library/react'
import { graphql, HttpResponse } from 'msw'
import { server } from '../mocks/server.js'
import { crearReserva, limpiarReservas, renderEnRuta } from '../test/utilidades.jsx'

const errorGraphQL = () => HttpResponse.json({ errors: [{ message: 'falla' }] })

// Abre el detalle de una reserva recién creada y espera a que cargue
const abrirReserva = async () => {
  const id = await crearReserva()
  renderEnRuta(`/reservas/${id}`)
  await screen.findByRole('heading', { name: 'Cusco', level: 1 })
  return id
}

describe('PaginaReserva', () => {
  beforeEach(() => jest.spyOn(window, 'confirm').mockReturnValue(true))
  afterEach(async () => {
    jest.restoreAllMocks()
    await limpiarReservas()
  })

  it('carga la reserva con su selección actual', async () => {
    await abrirReserva()
    expect(screen.getByRole('button', { name: /LATAM/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Casa Andina Cusco/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Valle Sagrado clásico/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Pasajeros')).toHaveValue(2)
  })

  it('guarda los cambios y muestra el nuevo total', async () => {
    await abrirReserva()
    fireEvent.click(screen.getByRole('button', { name: /Valle Sagrado clásico/ }))
    fireEvent.change(screen.getByLabelText('Pasajeros'), { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    // 389.000 × 1 + 68.000 × 7 = 865.000
    expect(await screen.findByText(/Reserva actualizada\. Nuevo total: .*865\.000/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Valle Sagrado clásico/ })).toHaveAttribute('aria-pressed', 'false')

    // Un nuevo cambio oculta el aviso
    fireEvent.click(screen.getByRole('button', { name: /Palacio del Inka/ }))
    expect(screen.queryByText(/Reserva actualizada/)).not.toBeInTheDocument()
  })

  it('muestra el error si no se pueden guardar los cambios', async () => {
    server.use(graphql.mutation('ActualizarReserva', errorGraphQL, { once: true }))
    await abrirReserva()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ocurrió un problema')
  })

  it('elimina la reserva y vuelve a Mis reservas', async () => {
    await abrirReserva()
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar reserva' }))
    expect(await screen.findByText(/Aún no tienes reservas/)).toBeInTheDocument()
  })

  it('no elimina si el usuario cancela', async () => {
    window.confirm.mockReturnValue(false)
    await abrirReserva()
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar reserva' }))
    expect(screen.getByRole('heading', { name: 'Cusco', level: 1 })).toBeInTheDocument()
  })

  it('muestra el error si falla la eliminación', async () => {
    server.use(graphql.mutation('EliminarReserva', errorGraphQL, { once: true }))
    await abrirReserva()
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar reserva' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ocurrió un problema')
  })

  it('avisa cuando la reserva no existe', async () => {
    renderEnRuta('/reservas/no-existe')
    expect(await screen.findByText('No encontramos esa reserva.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a mis reservas' })).toHaveAttribute('href', '/reservas')
  })

  it('muestra un error de carga y permite reintentar', async () => {
    server.use(graphql.query('Reserva', errorGraphQL, { once: true }))
    const id = await crearReserva()
    renderEnRuta(`/reservas/${id}`)
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { name: 'Cusco', level: 1 })).toBeInTheDocument()
  })
})
