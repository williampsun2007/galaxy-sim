# Galaxy Sim 

A real-time N-body galaxy simulator that runs in the browser. Watch spiral galaxies collide, trade stars, and merge, or launch your own galaxies with the mouse.

**▶ Live demo: https://galaxy-sim-steel.vercel.app/**

![Two galaxies colliding](docs/demo.gif)

## Features
- **Barnes-Hut gravity** (O(n log n)) with a live toggle to brute force (O(n²))
- **Galaxy mergers** driven by invisible dark matter halos (dynamical friction)
- **Scenarios:** major merger, minor merger, single galaxy, empty sandbox
- **Drag-to-launch** new galaxies, **scroll to zoom**, and a **follow camera**
- **Three integrators** to compare live: Euler, semi-implicit Euler, leapfrog
- **Energy graph** to see how well each setting conserves energy
- **Quadtree overlay** to watch the Barnes-Hut tree reshape in real time
- Simulated time shown in millions and billions of years

## How it works

### Barnes-Hut: making 10,000 stars feasible
Every star pulls on every other star, so the direct approach costs O(n²): at 10,000 stars, about 100 million force calculations per frame. Barnes-Hut divides space into a **quadtree** (squares split into four until each holds at most one star), and each node stores its total mass and center of mass. When computing the force on a star, a distant node is treated as **one combined mass** if `size / distance < θ`; otherwise the algorithm looks inside it. That brings the cost down to O(n log n).

### Leapfrog integration
The simulation advances in small time steps. Plain Euler integration steadily gains energy, so orbits spiral outward and the system falls apart. **Leapfrog** (kick, drift, kick) moves each star using its velocity from the middle of the step and is *symplectic*, meaning its errors oscillate instead of accumulating, at the same cost of one force calculation per step.

### Why the galaxies merge
Each galaxy is a small central black hole, a light visible disc, and an invisible **dark matter halo** holding most of the mass. When galaxies pass through each other, the halo particles pull on them and absorb orbital energy (**dynamical friction**), so each pass leaves them slower until they merge, much like real galaxies. Without halos (all mass in a central point), the galaxies swung past each other forever.

## Results

### Barnes-Hut vs. brute force (FPS)
| Stars | Brute force | Barnes-Hut (θ = 0.5) | Speedup |
|---|---|---|---|
| 2,000 | 34 | 61 (capped) | ≥ 1.8× |
| 5,000 | 5 | 25 | 5× |
| 10,000 | 2 | 15 | 7.5× |

The speedup grows with the number of stars, as expected from O(n²) vs. O(n log n). Profiling showed the physics, not rendering, is the bottleneck at high star counts.

### Integrator energy drift (300 stars, ~25 s)
| Integrator | Energy drift |
|---|---|
| Euler | ~50% |
| Semi-implicit Euler | ~2% |
| Leapfrog | ~0.5% |

Same cost per step, about 100× less drift than Euler.

### Barnes-Hut accuracy vs. θ (300 stars, ~20 s)
| θ | Energy drift |
|---|---|
| 0.2 | ~0.2% |
| 0.5 | ~1.7% |
| 1.0 | ~11% |

Smaller θ approximates fewer groups, so it's more accurate but slower. θ = 0.5 is used as the balance.

*Benchmarks measured on my laptop, may vary by machine.*

## Tech stack
- **TypeScript** and **React** (control panel)
- **HTML Canvas API** (rendering)
- **Vite** (build tool), deployed on **Vercel**

## Running locally
```bash
git clone https://github.com/williampsun2007/galaxy-sim.git
cd galaxy-sim
npm install
npm run dev
```