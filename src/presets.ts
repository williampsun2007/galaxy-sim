import { type Star, G, SOFTENING } from './physics'

export function createGalaxy(cx: number, cy: number, numStars: number, radius: number, centralMass: number, 
    galaxyVx: number, galaxyVy: number, color: string): Star[] {
    const myStars : Star[] = []
    const innerR = radius * 0.4
    const discStarMass = 0.1
    const blackHoleMass = centralMass * 0.15
    const haloMass = centralMass * 0.85
    const numHalo = 500
    const haloRadius = radius * 1.5
    myStars.push({x: cx, y: cy, vx: galaxyVx, vy: galaxyVy, 
        ax: 0, ay: 0, m: blackHoleMass, color: color, halo: false})

    for (let i = 0; i < numHalo; i++) {
        const angle = Math.random() * Math.PI * 2
        const r = Math.random() * haloRadius
        const mass = haloMass / numHalo
        const x = cx + Math.cos(angle) * r
        const y = cy + Math.sin(angle) * r

        const mInside = blackHoleMass + haloMass * (r / haloRadius)
        const dir = Math.random() < 0.5 ? 1 : -1
        const v = dir * Math.sqrt(G * mInside * r * r / Math.pow(r * r + SOFTENING * SOFTENING, 
            1.5))
        myStars.push({x: x, y: y, vx: -Math.sin(angle) * v + galaxyVx, 
            vy: Math.cos(angle) * v + galaxyVy, ax: 0, ay: 0, m: mass, color: color, 
            halo: true})
    }

    for (let i = 0; i < numStars - 1; i++) {
        const angle = Math.random() * Math.PI * 2
        const r = innerR + Math.random() * (radius - innerR)
        const x = cx + Math.cos(angle) * r
        const y = cy + Math.sin(angle) * r

        const mInside = blackHoleMass + haloMass * Math.min(r / haloRadius, 1)
              + (numStars - 1) * discStarMass * (r - innerR) / (radius - innerR)
        const v = Math.sqrt(G * mInside * r * r / Math.pow(r * r + SOFTENING * SOFTENING, 
            1.5))

        myStars.push({x: x, y: y, vx: -Math.sin(angle) * v + galaxyVx, 
            vy: Math.cos(angle) * v + galaxyVy, ax: 0, ay: 0, m: discStarMass, 
            color: color, halo: false})
    }

    return myStars
}