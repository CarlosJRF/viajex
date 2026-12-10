import { cargarReservas, guardarReservas } from './persistencia.js'

const CLAVE = 'viajex:reservas'

describe('persistencia en localStorage', () => {
  afterEach(() => {
    localStorage.clear()
    jest.restoreAllMocks()
  })

  it('guarda y vuelve a cargar las reservas', () => {
    guardarReservas([{ id: 'r1' }])
    expect(cargarReservas()).toEqual([{ id: 'r1' }])
  })

  it('devuelve [] sin datos, con JSON inválido o con algo que no es lista', () => {
    expect(cargarReservas()).toEqual([])
    localStorage.setItem(CLAVE, '{no es json')
    expect(cargarReservas()).toEqual([])
    localStorage.setItem(CLAVE, '{"id":"r1"}')
    expect(cargarReservas()).toEqual([])
  })

  it('ignora un fallo del almacenamiento al guardar', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    expect(() => guardarReservas([{ id: 'r1' }])).not.toThrow()
  })
})
