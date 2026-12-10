import { fireEvent, render, screen } from '@testing-library/react'
import SelectorServicios from './SelectorServicios.jsx'

const destino = {
  vuelos: [{
    id: 'v1', aerolinea: 'LATAM', horarioIda: '08:15', horarioVuelta: '17:40',
    fechaIda: '2027-03-10', fechaVuelta: '2027-03-17', cupos: 18, precio: 389000,
  }],
  hoteles: [{
    id: 'h1', nombre: 'Casa Andina', categoria: 3, precioNoche: 68000,
    disponibleDesde: '2027-03-01', disponibleHasta: '2027-04-30', habitacionesDisponibles: 12,
  }],
  tours: [
    { id: 't1', nombre: 'Tour uno', precio: 1000, actividades: [] },
    { id: 't2', nombre: 'Tour dos', precio: 2000, actividades: [] },
  ],
}
const vacia = { vueloId: null, hotelId: null, tourIds: [], pasajeros: 1, fechaSalida: '', fechaRegreso: '' }

const renderSelector = (seleccion) => {
  const alCambiar = jest.fn()
  render(<SelectorServicios destino={destino} seleccion={seleccion} alCambiar={alCambiar} />)
  return alCambiar
}
const boton = (nombre) => screen.getByRole('button', { name: new RegExp(nombre) })

describe('SelectorServicios', () => {
  it('muestra las secciones de vuelos, hoteles y tours', () => {
    renderSelector(vacia)
    for (const titulo of ['Vuelos', 'Hoteles', 'Tours']) {
      expect(screen.getByRole('heading', { name: titulo })).toBeInTheDocument()
    }
  })

  it('elegir un vuelo rellena las fechas con las del vuelo', () => {
    const alCambiar = renderSelector(vacia)
    fireEvent.click(boton('LATAM'))
    expect(alCambiar).toHaveBeenCalledWith({
      ...vacia, vueloId: 'v1', fechaSalida: '2027-03-10', fechaRegreso: '2027-03-17',
    })
  })

  it('quitar el vuelo conserva las fechas', () => {
    const seleccion = { ...vacia, vueloId: 'v1', fechaSalida: '2027-03-10', fechaRegreso: '2027-03-17' }
    const alCambiar = renderSelector(seleccion)
    fireEvent.click(boton('LATAM'))
    expect(alCambiar).toHaveBeenCalledWith({ ...seleccion, vueloId: null })
  })

  it('elige un hotel', () => {
    const alCambiar = renderSelector(vacia)
    fireEvent.click(boton('Casa Andina'))
    expect(alCambiar).toHaveBeenCalledWith({ ...vacia, hotelId: 'h1' })
  })

  it('pulsar el hotel elegido lo quita', () => {
    const alCambiar = renderSelector({ ...vacia, hotelId: 'h1' })
    fireEvent.click(boton('Casa Andina'))
    expect(alCambiar).toHaveBeenCalledWith({ ...vacia, hotelId: null })
  })

  it('agrega y quita tours de la lista', () => {
    const alCambiar = renderSelector({ ...vacia, tourIds: ['t1'] })
    fireEvent.click(boton('Tour dos'))
    expect(alCambiar).toHaveBeenLastCalledWith({ ...vacia, tourIds: ['t1', 't2'] })
    fireEvent.click(boton('Tour uno'))
    expect(alCambiar).toHaveBeenLastCalledWith({ ...vacia, tourIds: [] })
  })
})
