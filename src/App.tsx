import { useEffect, useRef } from 'react'
import { computeForces, computeEnergy, 
  stepSemiImplicit, stepEuler, stepLeapfrog } from './physics'
import { QuadNode, buildTree, computeForcesBH } from './quadtree'
import { createGalaxy } from './presets'

const LAUNCH_SCALE = 0.01
const MYR_PER_UNIT = 0.88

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

    const createInitialStars = () => [
      ...createGalaxy(canvas.width * 0.3, canvas.height * 0.4, 1500, 200, 2000, 0.6, 0.1, '#8cf'),
      ...createGalaxy(canvas.width * 0.7, canvas.height * 0.6, 1500, 200, 2000, -0.6, -0.1, '#fc8'),
    ]

    const stars = createInitialStars()

    let animationId = 0
    let frameCount = 0
    let lastFpsTime = performance.now()
    let fps = 0
    let lastTime = performance.now()
    let totalFrameCount = 0
    let useBH = true
    let showEnergy = true
    let showTree = true
    let dragStart: { x: number, y: number } | null = null
    let dragEnd: { x: number, y: number } | null = null
    let simTime = 0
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

      simTime += dt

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
        if (stars[i].halo) continue
        ctx.fillStyle = stars[i].color
        ctx.fillRect(stars[i].x - 1, stars[i].y - 1, 2, 2)
      }

      for (let i = 0; i < stars.length; i++) {
        if (stars[i].m > 100) {
          // soft glow in the galaxy's color
          ctx.globalAlpha = 0.3
          ctx.fillStyle = stars[i].color
          ctx.beginPath()
          ctx.arc(stars[i].x, stars[i].y, 12, 0, Math.PI * 2)
          ctx.fill()
          ctx.globalAlpha = 1

          // bright white core
          ctx.fillStyle = 'white'
          ctx.beginPath()
          ctx.arc(stars[i].x, stars[i].y, 4, 0, Math.PI * 2)
          ctx.fill()
        }     
      }

      if (dragStart !== null && dragEnd !== null) {
        ctx.strokeStyle = 'white'
        ctx.beginPath()
        ctx.arc(dragStart.x, dragStart.y, 30, 0, Math.PI * 2)
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(dragStart.x, dragStart.y)
        ctx.lineTo(dragEnd.x, dragEnd.y)     
        ctx.stroke()    
      }

      ctx.fillStyle = 'white'
      ctx.fillText(`FPS: ${fps}`, 10, 20)
      ctx.fillText(`Method: ${useBH ? 'Barnes-Hut' : 'Brute force'}`, 10, 70)

      const myr = simTime * MYR_PER_UNIT
      if (myr < 1000) {
        ctx.fillText(`Time: ${myr.toFixed(0)} million years`, 10, 90)
      } else {
        ctx.fillText(`Time: ${(myr / 1000).toFixed(2)} billion years`, 10, 90)
      }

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
      } else if (e.key === 'c') {
        stars.length = 0
        energyHistory.length = 0
        simTime = 0
      } else if (e.key === 'r') {
        stars.length = 0
        energyHistory.length = 0
        simTime = 0
        stars.push(...createInitialStars())
        computeForcesBH(stars)
      }
    }

    const handleMouseDown = (e: MouseEvent) => {
      dragStart = {x: e.clientX, y: e.clientY}
      dragEnd = {x: e.clientX, y: e.clientY}
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (dragStart !== null) {
        dragEnd = {x: e.clientX, y: e.clientY}
      }
    }

    const handleMouseUp = () => {
      if (dragStart !== null) {
        const vx = (dragEnd!.x - dragStart.x) * LAUNCH_SCALE
        const vy = (dragEnd!.y - dragStart.y) * LAUNCH_SCALE

        const newGalaxy = createGalaxy(dragStart.x, dragStart.y, 800, 
          150, 1500, vx, vy, '#c8f')
        stars.push(...newGalaxy)
        computeForcesBH(stars)

        dragStart = null
        dragEnd = null
      }
    }

    window.addEventListener('keydown', handleKey)
    window.addEventListener('resize', handleResize)
    canvas.addEventListener('mousedown', handleMouseDown)
    canvas.addEventListener('mousemove', handleMouseMove)
    canvas.addEventListener('mouseup', handleMouseUp)

    animationId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('keydown', handleKey)
      canvas.removeEventListener('mousedown', handleMouseDown)
      canvas.removeEventListener('mousemove', handleMouseMove)
      canvas.removeEventListener('mouseup', handleMouseUp)
    }
  }, [])

  return <canvas ref={canvasRef}/>
}

export default App