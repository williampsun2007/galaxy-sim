import { type Star } from './physics'

export class QuadNode {
    cx: number
    cy: number
    half: number
    mass = 0
    comX = 0
    comY = 0
    star: Star | null = null
    children: QuadNode[] | null = null

    constructor(cx: number, cy: number, half: number) {
        this.cx = cx
        this.cy = cy
        this.half = half
    } 

    subdivide() {
        const q = this.half / 2
        this.children = [new QuadNode(this.cx - q, this.cy - q, q),
                        new QuadNode(this.cx + q, this.cy - q, q),
                        new QuadNode(this.cx - q, this.cy + q, q),
                        new QuadNode(this.cx + q, this.cy + q, q)]
    }

    childIndex(star: Star): number {
        return (star.x >= this.cx ? 1 : 0) + (star.y >= this.cy ? 2 : 0)
    }

    insert(star: Star) {
        if (this.mass === 0) {
            this.star = star
            this.mass = 1
            this.comX = star.x
            this.comY = star.y
            return
        } 

        this.comX = (this.comX * this.mass + star.x) / (this.mass + 1)
        this.comY = (this.comY * this.mass + star.y) / (this.mass + 1)
        this.mass += 1
        
        if (this.children === null) {
            if (this.half < 0.01) return

            this.subdivide()
            const firstStarChild = this.childIndex(this.star!)
            this.children![firstStarChild].insert(this.star!)
            this.star = null
        }

        const thisStarIndex = this.childIndex(star)
        this.children![thisStarIndex].insert(star)
    }
}

export function buildTree(stars: Star[]): QuadNode {
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (let i = 0; i < stars.length; i++) {
        minX = Math.min(minX, stars[i].x)
        maxX = Math.max(maxX, stars[i].x)
        minY = Math.min(minY, stars[i].y)
        maxY = Math.max(maxY, stars[i].y)
    }

    const centerX = (minX + maxX) / 2
    const centerY = (minY + maxY) / 2
    const half = Math.max(maxX - minX, maxY - minY) / 2 + 1

    const root = new QuadNode(centerX, centerY, half)
    for (let i = 0; i < stars.length; i++) {
        root.insert(stars[i])
    }

        
    return root
}