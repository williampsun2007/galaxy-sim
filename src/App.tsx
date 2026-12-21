import { useEffect, useRef } from 'react'

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = 'white'
    ctx.beginPath()
    ctx.arc(400, 300, 3, 0, Math.PI * 2)
    ctx.fill()

  }, [])

  return <canvas ref={canvasRef} width={800} height={600} />
}

export default App