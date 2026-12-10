import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import TarjetaVuelo from './TarjetaVuelo.jsx'
import TarjetaHotel from './TarjetaHotel.jsx'
import TarjetaTour from './TarjetaTour.jsx'
import TarjetaDestino from './TarjetaDestino.jsx'
import TarjetaReserva from './TarjetaReserva.jsx'
import MensajeError from './MensajeError.jsx'

const vuelo = {
  id: 'v1', aerolinea: 'LATAM', horarioIda: '08:15', horarioVuelta: '17:40',
  fechaIda: '2027-03-10', fechaVuelta: '2027-03-17', cupos: 18, precio: 389000,
}
const hotel = {
  id: 'h1', nombre: 'Casa Andina', categoria: 3, precioNoche: 68000,
  disponibleDesde: '2027-03-01', disponibleHasta: '2027-04-30', habitacionesDisponibles: 12,
}
const tour = {
  id: 't1', nombre: 'Machu Picchu full day', precio: 245000,
  actividades: [{ id: 'a1', nombre: 'Visita a Machu Picchu' }],
}

// Las tres tarjetas de servicio comparten el modo lectura y el modo seleccionable
describe.each([
  ['TarjetaVuelo', (p) => <TarjetaVuelo vuelo={vuelo} {...p} />, 'LATAM', /18 cupos disponibles/],
  ['TarjetaHotel', (p) => <TarjetaHotel hotel={hotel} {...p} />, 'Casa Andina', /Disponible del 01\/03\/2027 al 30\/04\/2027/],
  ['TarjetaTour', (p) => <TarjetaTour tour={tour} {...p} />, 'Machu Picchu full day', /Visita a Machu Picchu/],
])('%s', (_, tarjeta, titulo, detalle) => {
  it('sin alAlternar se muestra solo para lectura', () => {
    render(tarjeta({}))
    expect(screen.getByRole('heading', { name: titulo })).toBeInTheDocument()
    expect(screen.getByText(detalle)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('con alAlternar es un botón que refleja la selección', () => {
    const alAlternar = jest.fn()
    render(tarjeta({ alAlternar, seleccionado: true }))
    const boton = screen.getByRole('button')
    expect(boton).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(boton)
    expect(alAlternar).toHaveBeenCalledTimes(1)
  })
})

it('TarjetaHotel muestra la categoría en estrellas', () => {
  render(<TarjetaHotel hotel={hotel} />)
  expect(screen.getByLabelText('3 estrellas')).toHaveTextContent('★★★')
})

it('TarjetaDestino enlaza al detalle y muestra sus actividades', () => {
  const destino = {
    id: 'd1', nombre: 'Cusco', imagen: 'cusco.jpg', pais: { nombre: 'Perú' },
    actividadesPopulares: [{ id: 'a1', nombre: 'Visita a Machu Picchu' }],
  }
  render(<TarjetaDestino destino={destino} />, { wrapper: MemoryRouter })
  expect(screen.getByRole('link')).toHaveAttribute('href', '/destinos/d1')
  expect(screen.getByRole('img', { name: 'Cusco' })).toBeInTheDocument()
  expect(screen.getByText('Perú')).toBeInTheDocument()
  expect(screen.getByText('Visita a Machu Picchu')).toBeInTheDocument()
})

describe('TarjetaReserva', () => {
  const reserva = {
    id: 'r1', pasajeros: 1, fechaSalida: '2027-03-10', fechaRegreso: '2027-03-17', total: 500000,
    destino: { nombre: 'Cusco' }, vuelo: { aerolinea: 'LATAM' }, hotel: null,
    tours: [{ id: 't1', nombre: 'Machu Picchu full day' }],
  }

  it('resume la reserva con sus ítems, fechas y total', () => {
    render(<TarjetaReserva reserva={reserva} />, { wrapper: MemoryRouter })
    expect(screen.getByText(/10\/03\/2027 al 17\/03\/2027 · 1 pasajero$/)).toBeInTheDocument()
    expect(screen.getByText('Vuelo LATAM')).toBeInTheDocument()
    expect(screen.getByText('Tour Machu Picchu full day')).toBeInTheDocument()
    expect(screen.queryByText(/^Hotel/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver / modificar' })).toHaveAttribute('href', '/reservas/r1')
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument()
  })

  it('usa plural y permite eliminar cuando recibe alEliminar', () => {
    const alEliminar = jest.fn()
    render(
      <TarjetaReserva reserva={{ ...reserva, pasajeros: 3, hotel: { nombre: 'Casa Andina' } }} alEliminar={alEliminar} />,
      { wrapper: MemoryRouter },
    )
    expect(screen.getByText(/3 pasajeros$/)).toBeInTheDocument()
    expect(screen.getByText('Hotel Casa Andina')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(alEliminar).toHaveBeenCalledTimes(1)
  })
})

describe('MensajeError', () => {
  it('muestra el mensaje y reintenta cuando recibe alReintentar', () => {
    const alReintentar = jest.fn()
    render(<MensajeError mensaje="Falló la carga" alReintentar={alReintentar} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Falló la carga')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(alReintentar).toHaveBeenCalledTimes(1)
  })

  it('sin alReintentar no muestra el botón y sí sus hijos', () => {
    render(<MensajeError mensaje="No existe"><a href="/">Volver</a></MensajeError>)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver' })).toBeInTheDocument()
  })
})
