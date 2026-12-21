import { useEffect, useRef } from 'react'

type Star = {
  x: number
  y: number
  vx: number
  vy: number
}

const STAR_COUNT = 300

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
        vx: 0, vy: 0}
    }

    let animationId = 0

    const frame = () => {
      ctx.fillStyle = 'white'
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      for (let i = 0; i < STAR_COUNT; i++) {
        stars[i].x += stars[i].vx
        stars[i].y += stars[i].vy

        if (stars[i].x >= canvas.width) {
          stars[i].x = 0
        }
        if (stars[i].x < 0) {
          stars[i].x = canvas.width
        }
        if (stars[i].y >= canvas.height) {
          stars[i].y = 0
        }
        if (stars[i].y < 0) {
          stars[i].y = canvas.height
        }
      }

      for (let i = 0; i < STAR_COUNT; i++) {
        ctx.beginPath()
        ctx.arc(stars[i].x, stars[i].y, 1.5, 0, Math.PI * 2)
        ctx.fill()
      }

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