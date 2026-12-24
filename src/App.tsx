import { useEffect, useRef } from 'react'
import { computeForces, computeEnergy, 
  stepSemiImplicit, stepEuler, stepLeapfrog } from './physics'
import { QuadNode, buildTree, computeForcesBH } from './quadtree'
import { createGalaxy } from './presets'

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

    const galaxyA = createGalaxy(canvas.width * 0.3, canvas.height * 0.4, 1500, 200, 2000, 0.6, 0.1)
    const galaxyB = createGalaxy(canvas.width * 0.7, canvas.height * 0.6, 1500, 200, 2000, -0.6, -0.1)
    const stars = [...galaxyA, ...galaxyB]

    let animationId = 0
    let frameCount = 0
    let lastFpsTime = performance.now()
    let fps = 0
    let lastTime = performance.now()
    let totalFrameCount = 0
    let useBH = true
    let showEnergy = true
    let showTree = true
    const energyHistory: number[] = []

    computeForcesBH(stars)
    const frame = (now: number) => {
      const forceFn = useBH ? computeForcesBH : computeForces

      const dt = Math.min((now - lastTime) / 16.667, 1)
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
      ctx.font = '16px monospace'

      stepLeapfrog(stars, dt, forceFn)

      if (showEnergy) {
        const energy = computeEnergy(stars)
        if (totalFrameCount % 5 === 0) {
          energyHistory.push(energy)
          if (energyHistory.length > 300) {
            energyHistory.shift()
          }
        }

        ctx.fillText(`Energy: ${energy.toFixed(1)}`, 10, 40)
        drawGraph(ctx, energyHistory, 10, canvas.height - 110, 300, 100)
      }

      for (let i = 0; i < stars.length; i++) {
        ctx.fillRect(stars[i].x - 1, stars[i].y - 1, 2, 2)
      }

      ctx.fillText(`FPS: ${fps}`, 10, 20)
      ctx.fillText(`Method: ${useBH ? 'Barnes-Hut' : 'Brute force'}`, 10, 70)

      if (showTree) {
        const tree = buildTree(stars)
        ctx.strokeStyle = 'rgba(80, 160, 255, 0.3)'
        drawTree(ctx, tree)
      }

      animationId = requestAnimationFrame(frame)
    }

    const handleResize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'b') {
        useBH = !useBH
      } else if (e.key === 'e') {
        showEnergy = !showEnergy
      } else if (e.key === 't') {
        showTree = !showTree
      }
    }

    window.addEventListener('keydown', handleKey)
    window.addEventListener('resize', handleResize)

    animationId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('keydown', handleKey)
    }
  }, [])

  return <canvas ref={canvasRef}/>
}

export default App