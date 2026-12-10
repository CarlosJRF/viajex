import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../App.jsx'
import { consultar } from '../lib/api.js'
import { CREAR_RESERVA, ELIMINAR_RESERVA, RESERVAS } from '../graphql/reservas.js'

// Renderiza la app completa en una ruta, como si el usuario la abriera en el navegador
export const renderEnRuta = (ruta) =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )

// Datos de una reserva válida en Cusco (d1), para crearla vía GraphQL (MSW)
export const reservaCusco = {
  destinoId: 'd1',
  vueloId: 'v1',
  hotelId: 'h1',
  tourIds: ['t2'],
  pasajeros: 2,
  fechaSalida: '2027-03-10',
  fechaRegreso: '2027-03-17',
  total: 389000 * 2 + 68000 * 7 + 89000 * 2,
}

// Crea una reserva en el mock y devuelve su id
export const crearReserva = async (datos = reservaCusco) =>
  (await consultar(CREAR_RESERVA, { datos })).crearReserva.id

// Deja el mock sin reservas, para que cada prueba parta del mismo estado
export const limpiarReservas = async () => {
  const { reservas } = await consultar(RESERVAS)
  for (const { id } of reservas) await consultar(ELIMINAR_RESERVA, { id })
}
