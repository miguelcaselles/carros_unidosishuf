import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'

const TECNICOS = ['Ana', 'Pedro', 'Luis']
const PLANTAS = ['UCI', 'Planta 1', 'Planta 2']

function App() {
  const [tecnico, setTecnico] = useState('')
  const [planta, setPlanta] = useState('')
  const [registroActivo, setRegistroActivo] = useState(null)
  const [loading, setLoading] = useState(false)
  const [tiempoTranscurrido, setTiempoTranscurrido] = useState('')

  // Restaurar estado desde localStorage al cargar
  useEffect(() => {
    const saved = localStorage.getItem('registroActivo')
    if (saved) {
      setRegistroActivo(JSON.parse(saved))
    }
  }, [])

  // Cronómetro en tiempo real
  useEffect(() => {
    if (!registroActivo) {
      setTiempoTranscurrido('')
      return
    }

    const actualizar = () => {
      const inicio = new Date(registroActivo.hora_inicio)
      const ahora = new Date()
      const diffMs = ahora - inicio
      const mins = Math.floor(diffMs / 60000)
      const secs = Math.floor((diffMs % 60000) / 1000)
      setTiempoTranscurrido(`${mins}:${secs.toString().padStart(2, '0')}`)
    }

    actualizar()
    const interval = setInterval(actualizar, 1000)
    return () => clearInterval(interval)
  }, [registroActivo])

  const iniciarCarro = async () => {
    if (!tecnico || !planta) return
    setLoading(true)

    const horaInicio = new Date().toISOString()

    const { data, error } = await supabase
      .from('registros_carros')
      .insert([{ tecnico, planta, hora_inicio: horaInicio, completado: false }])
      .select()
      .single()

    if (error) {
      alert('Error al iniciar: ' + error.message)
      setLoading(false)
      return
    }

    const registro = { id: data.id, tecnico, planta, hora_inicio: horaInicio }
    setRegistroActivo(registro)
    localStorage.setItem('registroActivo', JSON.stringify(registro))
    setLoading(false)
  }

  const finalizarCarro = async () => {
    if (!registroActivo) return
    setLoading(true)

    const horaFin = new Date()
    const horaInicio = new Date(registroActivo.hora_inicio)
    const duracionMinutos = Math.round((horaFin - horaInicio) / 60000)

    const { error } = await supabase
      .from('registros_carros')
      .update({
        hora_fin: horaFin.toISOString(),
        completado: true,
        duracion_minutos: duracionMinutos
      })
      .eq('id', registroActivo.id)

    if (error) {
      alert('Error al finalizar: ' + error.message)
      setLoading(false)
      return
    }

    setRegistroActivo(null)
    setTecnico('')
    setPlanta('')
    localStorage.removeItem('registroActivo')
    setLoading(false)
  }

  const formatHora = (iso) => {
    return new Date(iso).toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // PANTALLA EN CURSO
  if (registroActivo) {
    return (
      <div className="min-h-screen bg-yellow-50 p-4 flex flex-col">
        <div className="max-w-md mx-auto w-full flex-1 flex flex-col">
          {/* Header */}
          <div className="bg-yellow-400 rounded-2xl p-6 text-center mb-6">
            <div className="text-yellow-800 font-bold text-lg mb-2">EN CURSO</div>
            <div className="text-4xl font-mono font-bold text-yellow-900">
              {tiempoTranscurrido}
            </div>
          </div>

          {/* Info */}
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 flex-1">
            <div className="space-y-4">
              <div className="flex justify-between py-3 border-b">
                <span className="text-gray-500">Técnico</span>
                <span className="font-semibold">{registroActivo.tecnico}</span>
              </div>
              <div className="flex justify-between py-3 border-b">
                <span className="text-gray-500">Planta</span>
                <span className="font-semibold">{registroActivo.planta}</span>
              </div>
              <div className="flex justify-between py-3">
                <span className="text-gray-500">Hora inicio</span>
                <span className="font-semibold">{formatHora(registroActivo.hora_inicio)}</span>
              </div>
            </div>
          </div>

          {/* Botón Finalizar */}
          <button
            onClick={finalizarCarro}
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold text-xl py-6 rounded-2xl shadow-lg disabled:opacity-50 active:scale-95 transition-transform"
          >
            {loading ? 'Finalizando...' : 'FINALIZAR Y VERIFICAR'}
          </button>
        </div>
      </div>
    )
  }

  // PANTALLA INICIAL
  return (
    <div className="min-h-screen bg-slate-100 p-4 flex flex-col">
      <div className="max-w-md mx-auto w-full flex-1 flex flex-col">
        {/* Header */}
        <div className="text-center py-8">
          <h1 className="text-2xl font-bold text-slate-800">Carros Unidosis</h1>
          <p className="text-slate-500 mt-1">Registro de tiempos</p>
        </div>

        {/* Formulario */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 flex-1">
          {/* Técnico */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Técnico
            </label>
            <select
              value={tecnico}
              onChange={(e) => setTecnico(e.target.value)}
              className="w-full px-4 py-4 text-lg border-2 border-slate-200 rounded-xl focus:border-blue-500 focus:outline-none bg-slate-50"
            >
              <option value="">Seleccionar...</option>
              {TECNICOS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Planta */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Planta
            </label>
            <select
              value={planta}
              onChange={(e) => setPlanta(e.target.value)}
              className="w-full px-4 py-4 text-lg border-2 border-slate-200 rounded-xl focus:border-blue-500 focus:outline-none bg-slate-50"
            >
              <option value="">Seleccionar...</option>
              {PLANTAS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Botón Iniciar */}
        <button
          onClick={iniciarCarro}
          disabled={loading || !tecnico || !planta}
          className="w-full bg-green-600 hover:bg-green-700 text-white font-bold text-xl py-6 rounded-2xl shadow-lg disabled:opacity-50 disabled:bg-gray-300 active:scale-95 transition-transform"
        >
          {loading ? 'Iniciando...' : 'INICIAR CARRO'}
        </button>
      </div>
    </div>
  )
}

export default App
