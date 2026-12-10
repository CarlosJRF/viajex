import { fireEvent, render, screen } from '@testing-library/react'
import FormularioReserva from './FormularioReserva.jsx'

const destino = { vuelos: [], hoteles: [], tours: [] }
const sinServicios = {
  vueloId: null,
  hotelId: null,
  tourIds: [],
  pasajeros: 1,
  fechaSalida: '2026-12-01',
  fechaRegreso: '2026-12-04',
}

// Destino con precios simples para revisar el total en vivo
const conPrecios = {
  vuelos: [{ id: 'v1', precio: 100000 }],
  hoteles: [{ id: 'h1', precioNoche: 50000 }],
  tours: [{ id: 't1', precio: 10000 }, { id: 't2', precio: 99999 }],
}
const completa = { ...sinServicios, vueloId: 'v1', hotelId: 'h1', tourIds: ['t1'], pasajeros: 2 }

const renderFormulario = (props) => {
  const alCambiar = jest.fn()
  const alConfirmar = jest.fn()
  render(
    <FormularioReserva
      destino={destino}
      seleccion={sinServicios}
      alCambiar={alCambiar}
      alConfirmar={alConfirmar}
      textoBoton="Confirmar reserva"
      {...props}
    />,
  )
  return { alCambiar, alConfirmar }
}
const confirmar = () => fireEvent.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

describe('FormularioReserva', () => {
  it('muestra la validación y no confirma una reserva sin servicios', () => {
    const { alConfirmar } = renderFormulario()

    confirmar()

    expect(screen.getByText('Selecciona al menos un servicio para crear la reserva')).toBeTruthy()
    expect(alConfirmar).not.toHaveBeenCalled()
  })

  it('calcula el total en vivo: vuelo y tours por pasajero, hotel por noche', () => {
    renderFormulario({ destino: conPrecios, seleccion: completa })
    // 100.000×2 + 50.000×3 + 10.000×2 = 370.000
    expect(screen.getByText(/Total:/)).toHaveTextContent('370.000')
  })

  it('con fechas inválidas el hotel no suma noches', () => {
    renderFormulario({ destino: conPrecios, seleccion: { ...completa, fechaRegreso: '2026-11-30' } })
    expect(screen.getByText(/Total:/)).toHaveTextContent('220.000')
  })

  it('confirma una reserva válida con su total', () => {
    const { alConfirmar } = renderFormulario({ destino: conPrecios, seleccion: completa })
    confirmar()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(alConfirmar).toHaveBeenCalledWith({ ...completa, total: 370000 })
  })

  it('informa los cambios de pasajeros y fechas', () => {
    const { alCambiar } = renderFormulario()
    fireEvent.change(screen.getByLabelText('Pasajeros'), { target: { value: '3' } })
    expect(alCambiar).toHaveBeenLastCalledWith({ ...sinServicios, pasajeros: 3 })
    fireEvent.change(screen.getByLabelText('Pasajeros'), { target: { value: '' } })
    expect(alCambiar).toHaveBeenLastCalledWith({ ...sinServicios, pasajeros: 0 })
    fireEvent.change(screen.getByLabelText('Fecha de salida'), { target: { value: '2026-12-02' } })
    expect(alCambiar).toHaveBeenLastCalledWith({ ...sinServicios, fechaSalida: '2026-12-02' })
    fireEvent.change(screen.getByLabelText('Fecha de regreso'), { target: { value: '2026-12-09' } })
    expect(alCambiar).toHaveBeenLastCalledWith({ ...sinServicios, fechaRegreso: '2026-12-09' })
  })

  it('un cambio limpia los errores mostrados', () => {
    renderFormulario()
    confirmar()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Pasajeros'), { target: { value: '2' } })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
