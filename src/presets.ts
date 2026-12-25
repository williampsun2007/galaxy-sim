import { type Star, G, SOFTENING } from './physics'

export function createGalaxy(cx: number, cy: number, numStars: number, radius: number, centralMass: number, 
    galaxyVx: number, galaxyVy: number, color: string): Star[] {
    const myStars : Star[] = []
    myStars.push({x: cx, y: cy, vx: galaxyVx, vy: galaxyVy, 
        ax: 0, ay: 0, m: centralMass, color: color})
    const innerR = 100
    const discStarMass = 0.1

    for (let i = 0; i < numStars - 1; i++) {
        const angle = Math.random() * Math.PI * 2
        const r = innerR + Math.random() * (radius - innerR)
        const x = cx + Math.cos(angle) * r
        const y = cy + Math.sin(angle) * r

        const mInside = centralMass + (numStars - 1) * discStarMass * (r - innerR) / (radius - innerR)
        const v = Math.sqrt(G * mInside * r * r / Math.pow(r * r + SOFTENING * SOFTENING, 
            1.5))

        myStars.push({x: x, y: y, vx: -Math.sin(angle) * v + galaxyVx, 
            vy: Math.cos(angle) * v + galaxyVy, ax: 0, ay: 0, m: discStarMass, color: color})
    }

    return myStars
}