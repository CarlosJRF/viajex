import { formatearCLP, formatearFecha } from './formatos.js'

describe('formatearCLP', () => {
  it('muestra el monto en pesos chilenos sin decimales', () => {
    expect(formatearCLP(1250000)).toMatch(/^\$\s?1\.250\.000$/)
  })
})

describe('formatearFecha', () => {
  it('convierte AAAA-MM-DD a dd/mm/aaaa', () => {
    expect(formatearFecha('2027-03-10')).toBe('10/03/2027')
  })

  it('devuelve texto vacío si no hay fecha', () => {
    expect(formatearFecha('')).toBe('')
    expect(formatearFecha(null)).toBe('')
  })
})
