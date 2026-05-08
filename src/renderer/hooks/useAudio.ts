import { useRef, useCallback, useEffect } from 'react'

type NoiseType = 'off' | 'rain' | 'ocean' | 'cafe' | 'white'

export function useAudio() {
  const ctxRef = useRef<AudioContext | null>(null)
  const noiseRef = useRef<{
    nodes: AudioNode[]
    gain: GainNode | null
  }>({ nodes: [], gain: null })

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext()
    }
    return ctxRef.current
  }, [])

  const stopNoise = useCallback(() => {
    noiseRef.current.nodes.forEach((n) => {
      try { n.disconnect() } catch (_) { /* ignore */ }
    })
    noiseRef.current.nodes = []
    noiseRef.current.gain = null
  }, [])

  const playNoise = useCallback((type: NoiseType, volume: number) => {
    stopNoise()
    if (type === 'off') return

    const ctx = getCtx()
    const gain = ctx.createGain()
    gain.gain.value = volume / 100 * 0.3
    gain.connect(ctx.destination)
    noiseRef.current.gain = gain

    const sampleRate = ctx.sampleRate
    const duration = 4
    const length = sampleRate * duration
    const buffer = ctx.createBuffer(1, length, sampleRate)
    const data = buffer.getChannelData(0)

    switch (type) {
      case 'white':
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1
        }
        break
      case 'rain':
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.6
          if (Math.random() < 0.003) {
            data[i] += (Math.random() * 2 - 1) * 0.5
          }
        }
        break
      case 'ocean':
        for (let i = 0; i < length; i++) {
          const t = i / sampleRate
          const envelope = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.1 * t)
          data[i] = (Math.random() * 2 - 1) * envelope * 0.7
        }
        break
      case 'cafe':
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.15
          if (Math.random() < 0.001) {
            data[i] += (Math.random() * 2 - 1) * 0.4
          }
        }
        break
    }

    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(gain)
    source.start()
    noiseRef.current.nodes.push(source, gain)
  }, [stopNoise, getCtx])

  const playChime = useCallback(() => {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.4)
  }, [getCtx])

  const setVolume = useCallback((volume: number) => {
    if (noiseRef.current.gain) {
      noiseRef.current.gain.gain.value = volume / 100 * 0.3
    }
  }, [])

  useEffect(() => {
    return () => stopNoise()
  }, [stopNoise])

  return { playNoise, stopNoise, playChime, setVolume }
}
