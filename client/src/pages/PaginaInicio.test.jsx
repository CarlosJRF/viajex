import { fireEvent, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server.js'
import { renderEnRuta } from '../test/utilidades.jsx'

describe('PaginaInicio', () => {
  it('lista los destinos que entrega el endpoint REST', async () => {
    renderEnRuta('/')
    expect(screen.getByRole('status')).toHaveTextContent('Cargando destinos…')
    expect(await screen.findByRole('heading', { name: 'Explora destinos' })).toBeInTheDocument()
    const enlaces = screen.getAllByRole('link', { name: /Cusco|Cancún|Buenos Aires|Madrid|Río/ })
    expect(enlaces).toHaveLength(5)
    expect(within(enlaces[0]).getByText('Perú')).toBeInTheDocument()
  })

  it('muestra un error amigable y reintenta la carga', async () => {
    server.use(http.get('*/api/destinos', () => new HttpResponse(null, { status: 503 }), { once: true }))
    renderEnRuta('/')
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectar con el servidor')

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { name: 'Explora destinos' })).toBeInTheDocument()
  })
})

describe('App', () => {
  it('muestra la página no encontrada en una ruta inexistente', () => {
    renderEnRuta('/no-existe')
    expect(screen.getByText('No encontramos esta página.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
  })

  it('marca como activo el enlace de la sección actual', async () => {
    renderEnRuta('/reservas')
    expect(screen.getByRole('link', { name: 'Viajex' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Mis reservas' })).toHaveAttribute('aria-current', 'page')
    await screen.findByRole('heading', { name: 'Mis reservas' })
  })
})
