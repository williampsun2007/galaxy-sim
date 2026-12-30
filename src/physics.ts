export type Star = {
  x: number
  y: number
  vx: number
  vy: number
  ax: number
  ay: number
  m: number
  color: string
  halo: boolean
}

export const STAR_COUNT = 2000
export const G = 2
export const SOFTENING = 50
export const THETA = 0.5

export function computeForces(stars: Star[]) {
    for (let i = 0; i < stars.length; i++) {
        stars[i].ax = 0
        stars[i].ay = 0
        for (let j = 0; j < stars.length; j++) {
          if (i !== j) {
            const dx = stars[j].x - stars[i].x
            const dy = stars[j].y - stars[i].y
            const distSq = (dx * dx) + (dy * dy) + (SOFTENING * SOFTENING)
            const dist = Math.sqrt(distSq)

            stars[i].ax += G * stars[j].m * dx / (distSq * dist)
            stars[i].ay += G * stars[j].m * dy / (distSq * dist)
          }
        }
    }
}

export function computeEnergy(stars: Star[]): number {
    let total = 0
    for (let i = 0; i < stars.length; i++) {
        total += (0.5 * stars[i].m * (stars[i].vx * stars[i].vx + stars[i].vy * stars[i].vy))
    }

    for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
            const dx = stars[j].x - stars[i].x
            const dy = stars[j].y - stars[i].y

            total -= (G * stars[i].m * stars[j].m 
                / Math.sqrt(dx * dx + dy * dy + SOFTENING * SOFTENING))
        }
    }

    return total
}

export function stepSemiImplicit(stars: Star[], dt: number, computeForcesFn: (stars: Star[]) => void) {
    computeForcesFn(stars);

    for (let i = 0; i < stars.length; i++) {
        stars[i].vx += stars[i].ax * dt
        stars[i].vy += stars[i].ay * dt
        stars[i].x += stars[i].vx * dt
        stars[i].y += stars[i].vy * dt
    }
}

export function stepEuler(stars: Star[], dt: number, computeForcesFn: (stars: Star[]) => void) {
  computeForcesFn(stars)

  for (let i = 0; i < stars.length; i++) {
    stars[i].x += stars[i].vx * dt    
    stars[i].y += stars[i].vy * dt
    stars[i].vx += stars[i].ax * dt  
    stars[i].vy += stars[i].ay * dt
  }
}

export function stepLeapfrog(stars: Star[], dt: number, computeForcesFn: (stars: Star[]) => void) {
  for (let i = 0; i < stars.length; i++) {
    // half kick (start force)
    stars[i].vx += stars[i].ax * (dt / 2)
    stars[i].vy += stars[i].ay * (dt / 2)
    // drift
    stars[i].x += stars[i].vx * dt
    stars[i].y += stars[i].vy * dt
  }

  // forces at the new positions
  computeForcesFn(stars)

  for (let i = 0; i < stars.length; i++) {
    // half kick (end force)
    stars[i].vx += stars[i].ax * (dt / 2)
    stars[i].vy += stars[i].ay * (dt / 2)
  }
}
