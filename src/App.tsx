import { useEffect, useRef } from 'react'

type Star = {
  x: number
  y: number
  vx: number
  vy: number
  ax: number
  ay: number
}

const STAR_COUNT = 300
const G = 2
const SOFTENING = 5

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const stars: Star[] = []
    for (let i = 0; i < STAR_COUNT; i++) {
      stars[i] = {x: Math.random() * canvas.width, y: Math.random() * canvas.height, 
        vx: 0, vy: 0, ax: 0, ay: 0}
    }

    let animationId = 0
    let frameCount = 0
    let lastFpsTime = performance.now()
    let fps = 0
    let lastTime = performance.now()

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.667, 3)
      lastTime = now

      frameCount += 1
      if (performance.now() - lastFpsTime >= 1000) {
        fps = frameCount
        frameCount = 0
        lastFpsTime = performance.now()
      }

      ctx.fillStyle = 'white'
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      for (let i = 0; i < STAR_COUNT; i++) {
        stars[i].ax = 0
        stars[i].ay = 0
        for (let j = 0; j < STAR_COUNT; j++) {
          if (i !== j) {
            const dx = stars[j].x - stars[i].x
            const dy = stars[j].y - stars[i].y
            const distSq = (dx * dx) + (dy * dy) + (SOFTENING * SOFTENING)
            const dist = Math.sqrt(distSq)

            stars[i].ax += G * dx / (distSq * dist)
            stars[i].ay += G * dy / (distSq * dist)
          }
        }
      }

      for (let i = 0; i < STAR_COUNT; i++) {
        stars[i].vx += stars[i].ax * dt
        stars[i].vy += stars[i].ay * dt
        stars[i].x += stars[i].vx * dt
        stars[i].y += stars[i].vy * dt
      }

      for (let i = 0; i < STAR_COUNT; i++) {
        ctx.beginPath()
        ctx.arc(stars[i].x, stars[i].y, 1.5, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.font = '16px monospace'
      ctx.fillText(`FPS: ${fps}`, 10, 20)

      animationId = requestAnimationFrame(frame)
    }

    const handleResize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    window.addEventListener('resize', handleResize)

    animationId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  return <canvas ref={canvasRef}/>
}

export default App