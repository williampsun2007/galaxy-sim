import { useEffect, useRef } from 'react'
import { type Star, STAR_COUNT, computeForces, computeEnergy, 
  stepSemiImplicit, stepEuler, stepLeapfrog } from './physics'
import { QuadNode, buildTree } from './quadtree'

function drawGraph(ctx: CanvasRenderingContext2D, values: number[], x: number, y: number, w: number, h: number) {
  // box
  ctx.strokeStyle = '#555'
  ctx.strokeRect(x, y, w, h)
  if (values.length < 2) return

  // scale so the line fills the box vertically
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1

  ctx.fillStyle = 'white'
  ctx.fillText(`Max Energy: ${max.toFixed(2)}`, x + w + 5, y + 10)
  ctx.fillText(`Min Energy: ${min.toFixed(2)}`, x + w + 5, y + h)

  ctx.strokeStyle = '#4af'
  ctx.beginPath()
  values.forEach((v, i) => {
    const px = x + (i / (values.length - 1)) * w
    const py = y + h - ((v - min) / range) * h
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  })
  ctx.stroke()
}

function drawTree(ctx: CanvasRenderingContext2D, node: QuadNode) {
  ctx.strokeRect(node.cx - node.half, node.cy - node.half, node.half * 2, node.half * 2)
  if (node.children !== null) {
    for (const child of node.children) {
      drawTree(ctx, child)
    }
  }
}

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
    let totalFrameCount = 0
    const energyHistory: number[] = []

    computeForces(stars)
    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.667, 3)
      lastTime = now

      frameCount += 1
      totalFrameCount += 1
      if (performance.now() - lastFpsTime >= 1000) {
        fps = frameCount
        frameCount = 0
        lastFpsTime = performance.now()
      }

      ctx.fillStyle = 'white'
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      stepLeapfrog(stars, dt)

      const energy = computeEnergy(stars)
      if (totalFrameCount % 5 === 0) {
        energyHistory.push(energy)
        if (energyHistory.length > 300) {
          energyHistory.shift()
        }
      }

      for (let i = 0; i < STAR_COUNT; i++) {
        ctx.beginPath()
        ctx.arc(stars[i].x, stars[i].y, 1.5, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.font = '16px monospace'
      ctx.fillText(`FPS: ${fps}`, 10, 20)
      ctx.fillText(`Energy: ${energy.toFixed(1)}`, 10, 40)

      drawGraph(ctx, energyHistory, 10, canvas.height - 110, 300, 100)

      const tree = buildTree(stars)
      ctx.strokeStyle = 'rgba(80, 160, 255, 0.3)'
      drawTree(ctx, tree)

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