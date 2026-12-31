import { useEffect, useRef, useState } from "react";
import {
  type Star,
  computeForces,
  computeEnergy,
  stepSemiImplicit,
  stepEuler,
  stepLeapfrog,
} from "./physics";
import { QuadNode, buildTree, computeForcesBH } from "./quadtree";
import { createGalaxy } from "./presets";
import InfoModal from "./InfoModal";

const LAUNCH_SCALE = 0.01;
const MYR_PER_UNIT = 0.76;

function drawGraph(
  ctx: CanvasRenderingContext2D,
  values: number[],
  x: number,
  y: number,
  w: number,
  h: number,
) {
  // box
  ctx.strokeStyle = "#555";
  ctx.strokeRect(x, y, w, h);
  if (values.length < 2) return;

  // scale so the line fills the box vertically
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  ctx.fillStyle = "white";
  ctx.fillText(`Max Energy: ${max.toFixed(2)}`, x + w + 5, y + 10);
  ctx.fillText(`Min Energy: ${min.toFixed(2)}`, x + w + 5, y + h);

  ctx.strokeStyle = "#4af";
  ctx.beginPath();
  values.forEach((v, i) => {
    const px = x + (i / (values.length - 1)) * w;
    const py = y + h - ((v - min) / range) * h;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
}

function drawTree(ctx: CanvasRenderingContext2D, node: QuadNode) {
  ctx.strokeRect(
    node.cx - node.half,
    node.cy - node.half,
    node.half * 2,
    node.half * 2,
  );
  if (node.children !== null) {
    for (const child of node.children) {
      drawTree(ctx, child);
    }
  }
}

type SimControls = {
  reset: () => void;
  clear: () => void;
  setUseBH: (value: boolean) => void;
  setShowEnergy: (value: boolean) => void;
  setShowTree: (value: boolean) => void;
  setFollow: (value: boolean) => void;
  setIntegrator: (value: Integrator) => void;
  setStarsPerGalaxy: (value: number) => void;
  setScenario: (value: Scenario) => void;
  fitView: () => void;
};

type Integrator = "euler" | "semi" | "leapfrog";
type Scenario = "major" | "minor" | "single" | "empty";

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<SimControls | null>(null);
  const [useBHUI, setUseBHUI] = useState(true);
  const [showEnergyUI, setShowEnergyUI] = useState(false);
  const [showTreeUI, setShowTreeUI] = useState(false);
  const [followUI, setFollowUI] = useState(false);
  const [integratorUI, setIntegratorUI] = useState<Integrator>("leapfrog");
  const [starCountUI, setStarCountUI] = useState(1500);
  const [scenarioUI, setScenarioUI] = useState<Scenario>("major");
  const [showInfo, setShowInfo] = useState(
    () => localStorage.getItem("seenInfo") === null,
  );
  const [panelOpen, setPanelOpen] = useState(() => window.innerWidth > 700);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sceneSizes = {
      major: [1400, 800],
      minor: [1400, 900],
      single: [700, 700],
      empty: [1, 1],
    };

    let starsPerGalaxy = 1500;
    let scenario: Scenario = "major";

    let animationId = 0;
    let frameCount = 0;
    let lastFpsTime = performance.now();
    let fps = 0;
    let lastTime = performance.now();
    let totalFrameCount = 0;
    let useBH = true;
    let integrator: Integrator = "leapfrog";
    let showEnergy = false;
    let showTree = false;
    let dragStart: { x: number; y: number } | null = null;
    let dragEnd: { x: number; y: number } | null = null;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinchDist: number | null = null;
    let simTime = 0;
    let camX = canvas.width / 2;
    let camY = canvas.height / 2;
    let zoom = 1;
    let follow = false;
    const energyHistory: number[] = [];

    const fitCamera = (sceneWidth: number, sceneHeight: number) => {
      camX = 0;
      camY = 0;
      zoom = Math.min(
        canvas.width / sceneWidth,
        canvas.height / sceneHeight,
        1,
      );
    };

    const fitScene = () => {
      const [w, h] = sceneSizes[scenario];
      fitCamera(w, h);
    };

    const createInitialStars = (): Star[] => {
      fitScene()

      if (scenario === "major") {
        return [
          ...createGalaxy(
            -384,
            -95,
            starsPerGalaxy,
            200,
            2000,
            0.6,
            0.1,
            "#8cf",
          ),
          ...createGalaxy(
            384,
            95,
            starsPerGalaxy,
            200,
            2000,
            -0.6,
            -0.1,
            "#fc8",
          ),
        ];
      } else if (scenario === "minor") {
        return [
          ...createGalaxy(-250, 60, starsPerGalaxy, 250, 2500, 0, 0, "#8cf"),
          ...createGalaxy(
            520,
            -180,
            Math.floor(starsPerGalaxy / 4),
            120,
            300,
            -0.9,
            0.3,
            "#fc8",
          ),
        ];
      } else if (scenario === "single") {
        return createGalaxy(0, 0, starsPerGalaxy, 250, 2500, 0, 0, "#8cf");
      } else {
        return [];
      }
    };

    const stars = createInitialStars();

    const steppers = {
      euler: stepEuler,
      semi: stepSemiImplicit,
      leapfrog: stepLeapfrog,
    };

    computeForcesBH(stars);
    const frame = (now: number) => {
      const forceFn = useBH ? computeForcesBH : computeForces;

      const dt = Math.min((now - lastTime) / 16.667, 1);
      lastTime = now;

      frameCount += 1;
      totalFrameCount += 1;
      if (performance.now() - lastFpsTime >= 1000) {
        fps = frameCount;
        frameCount = 0;
        lastFpsTime = performance.now();
      }

      ctx.fillStyle = "white";
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = "16px monospace";

      steppers[integrator](stars, dt, forceFn);

      simTime += dt;

      if (follow) {
        let totalMass = 0;
        let sumX = 0;
        let sumY = 0;
        for (let i = 0; i < stars.length; i++) {
          totalMass += stars[i].m;
          sumX += stars[i].m * stars[i].x;
          sumY += stars[i].m * stars[i].y;
        }

        if (totalMass > 0) {
          const comX = sumX / totalMass;
          const comY = sumY / totalMass;
          camX += (comX - camX) * 0.1;
          camY += (comY - camY) * 0.1;
        }
      }

      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2); // 3. move to the screen center
      ctx.scale(zoom, zoom); // 2. apply zoom
      ctx.translate(-camX, -camY); // 1. shift so the camera's point is at the origin

      const s = 2 / zoom;
      for (let i = 0; i < stars.length; i++) {
        if (stars[i].halo) continue;
        ctx.fillStyle = stars[i].color;
        ctx.fillRect(stars[i].x - s / 2, stars[i].y - s / 2, s, s);
      }

      for (let i = 0; i < stars.length; i++) {
        if (stars[i].m > 100) {
          // soft glow in the galaxy's color
          ctx.globalAlpha = 0.3;
          ctx.fillStyle = stars[i].color;
          ctx.beginPath();
          ctx.arc(stars[i].x, stars[i].y, 12 / zoom, 0, Math.PI * 2); // was 12
          ctx.fill();
          ctx.globalAlpha = 1;

          // bright white core
          ctx.fillStyle = "white";
          ctx.beginPath();
          ctx.arc(stars[i].x, stars[i].y, 4 / zoom, 0, Math.PI * 2); // was 4
          ctx.fill();
        }
      }

      if (dragStart !== null && dragEnd !== null) {
        ctx.strokeStyle = "white";
        ctx.lineWidth = 1 / zoom; // keep the line 1 pixel thick on screen

        ctx.beginPath();
        ctx.arc(dragStart.x, dragStart.y, 30 / zoom, 0, Math.PI * 2); // circle stays 30 px on screen
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(dragStart.x, dragStart.y);
        ctx.lineTo(dragEnd.x, dragEnd.y);
        ctx.stroke();
      }

      if (showTree) {
        const tree = buildTree(stars);
        ctx.strokeStyle = "rgba(80, 160, 255, 0.3)";
        drawTree(ctx, tree);
      }

      ctx.restore();

      if (showEnergy) {
        const energy = computeEnergy(stars);
        if (totalFrameCount % 5 === 0) {
          energyHistory.push(energy);
          if (energyHistory.length > 300) {
            energyHistory.shift();
          }
        }

        ctx.fillText(`Energy: ${energy.toFixed(1)}`, 10, 60);
        drawGraph(ctx, energyHistory, 10, canvas.height - 110, 300, 100);
      }

      ctx.fillStyle = "white";
      ctx.fillText(`FPS: ${fps}`, 10, 20);

      const myr = simTime * MYR_PER_UNIT;
      if (myr < 1000) {
        ctx.fillText(`Time: ${myr.toFixed(0)} million years`, 10, 40);
      } else {
        ctx.fillText(`Time: ${(myr / 1000).toFixed(2)} billion years`, 10, 40);
      }

      animationId = requestAnimationFrame(frame);
    };

    const screenToWorld = (sx: number, sy: number) => ({
      x: camX + (sx - canvas.width / 2) / zoom,
      y: camY + (sy - canvas.height / 2) / zoom,
    });

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      fitScene();
    };

    const clearSim = () => {
      stars.length = 0;
      energyHistory.length = 0;
      simTime = 0;
    };

    const resetSim = () => {
      stars.length = 0;
      energyHistory.length = 0;
      simTime = 0;
      stars.push(...createInitialStars());
      computeForcesBH(stars);
    };

    simRef.current = {
      reset: resetSim,
      clear: clearSim,
      setUseBH: (value: boolean) => {
        useBH = value;
      },
      setShowEnergy: (value: boolean) => {
        if (value) energyHistory.length = 0;
        showEnergy = value;
      },
      setShowTree: (value: boolean) => {
        showTree = value;
      },
      setFollow: (value: boolean) => {
        follow = value;
      },
      setIntegrator: (value: Integrator) => {
        integrator = value;
        energyHistory.length = 0;
      },
      setStarsPerGalaxy: (value: number) => {
        starsPerGalaxy = value;
      },
      setScenario: (value: Scenario) => {
        scenario = value;
        resetSim();
      },
      fitView: fitScene,
    };

    const fingerDistance = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "c") {
        clearSim();
      } else if (e.key === "r") {
        resetSim();
      }
    };

    const handleMouseDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);

      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size >= 2) {
        dragStart = null; // second finger down: cancel any launch in progress
        dragEnd = null;
        pinchDist = fingerDistance();
        return;
      }

      dragStart = screenToWorld(e.clientX, e.clientY);
      dragEnd = screenToWorld(e.clientX, e.clientY);
    };

    const handleMouseMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return; // a mouse just hovering, with no button held
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size >= 2 && pinchDist !== null) {
        const newDist = fingerDistance();
        zoom *= newDist / pinchDist; // spread apart → zoom in, pinch → zoom out
        pinchDist = newDist;
        return;
      }

      if (dragStart !== null) {
        dragEnd = screenToWorld(e.clientX, e.clientY);
      }
    };

    const handleMouseUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);

      if (pinchDist !== null) {
        if (pointers.size < 2) pinchDist = null; // pinch over once fewer than 2 fingers remain
        return; // never launch a galaxy at the end of a pinch
      }

      if (dragStart !== null) {
        let vx = (dragEnd!.x - dragStart.x) * LAUNCH_SCALE;
        let vy = (dragEnd!.y - dragStart.y) * LAUNCH_SCALE;

        const speed = Math.hypot(vx, vy); // the total speed
        const MAX_SPEED = 3;
        if (speed > MAX_SPEED) {
          vx *= MAX_SPEED / speed; // shrink both by the same factor
          vy *= MAX_SPEED / speed;
        }

        const newGalaxy = createGalaxy(
          dragStart.x,
          dragStart.y,
          800,
          150,
          1500,
          vx,
          vy,
          "#c8f",
        );
        stars.push(...newGalaxy);
        computeForcesBH(stars);

        dragStart = null;
        dragEnd = null;
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.deltaY < 0) {
        zoom *= 1.1;
      } else {
        zoom /= 1.1;
      }
    };

    window.addEventListener("keydown", handleKey);
    window.addEventListener("resize", handleResize);
    canvas.addEventListener("pointerdown", handleMouseDown);
    canvas.addEventListener("pointermove", handleMouseMove);
    canvas.addEventListener("pointerup", handleMouseUp);
    canvas.addEventListener("pointercancel", handleMouseUp);
    canvas.addEventListener("wheel", handleWheel, { passive: false });

    animationId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("keydown", handleKey);
      canvas.removeEventListener("pointerdown", handleMouseDown);
      canvas.removeEventListener("pointermove", handleMouseMove);
      canvas.removeEventListener("pointerup", handleMouseUp);
      canvas.removeEventListener("pointercancel", handleMouseUp);
      canvas.removeEventListener("wheel", handleWheel);
      simRef.current = null;
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} />
      <div className="panel">
        <button onClick={() => setPanelOpen(!panelOpen)}>
          {panelOpen ? "✕ Hide controls" : "☰ Controls"}
        </button>

        {panelOpen && (
          <>
            <button onClick={() => setShowInfo(true)}>
              ? Help &amp; About
            </button>
            <button onClick={() => simRef.current?.reset()}>Reset</button>
            <button onClick={() => simRef.current?.clear()}>Clear</button>

            <label>
              <input
                type="checkbox"
                checked={useBHUI}
                onChange={(e) => {
                  setUseBHUI(e.target.checked);
                  simRef.current?.setUseBH(e.target.checked);
                }}
              />
              Barnes-Hut
            </label>

            <label>
              <input
                type="checkbox"
                checked={showEnergyUI}
                onChange={(e) => {
                  setShowEnergyUI(e.target.checked);
                  simRef.current?.setShowEnergy(e.target.checked);
                }}
              />
              Energy graph
            </label>

            <label>
              <input
                type="checkbox"
                checked={showTreeUI}
                onChange={(e) => {
                  setShowTreeUI(e.target.checked);
                  simRef.current?.setShowTree(e.target.checked);
                }}
              />
              Quad tree
            </label>

            <label>
              <input
                type="checkbox"
                checked={followUI}
                onChange={(e) => {
                  setFollowUI(e.target.checked);
                  simRef.current?.setFollow(e.target.checked);
                }}
              />
              Follow camera
            </label>

            <label>
              Integrator{" "}
              <select
                value={integratorUI}
                onChange={(e) => {
                  const value = e.target.value as Integrator;
                  setIntegratorUI(value);
                  simRef.current?.setIntegrator(value);
                }}
              >
                <option value="leapfrog">Leapfrog</option>
                <option value="semi">Semi-implicit Euler</option>
                <option value="euler">Euler</option>
              </select>
            </label>

            <label>
              Stars per galaxy: {starCountUI}
              <input
                type="range"
                min={200}
                max={4000}
                step={100}
                value={starCountUI}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  setStarCountUI(value);
                  simRef.current?.setStarsPerGalaxy(value);
                }}
              />
            </label>

            <label>
              Scenario{" "}
              <select
                value={scenarioUI}
                onChange={(e) => {
                  const value = e.target.value as Scenario;
                  setScenarioUI(value);
                  simRef.current?.setScenario(value);
                }}
              >
                <option value="major">Major merger</option>
                <option value="minor">Minor merger</option>
                <option value="single">Single galaxy</option>
                <option value="empty">Empty (sandbox)</option>
              </select>
            </label>

            <button onClick={() => simRef.current?.fitView()}>Fit view</button>
          </>
        )}
      </div>

      {showInfo && (
        <InfoModal
          onClose={() => {
            setShowInfo(false);
            localStorage.setItem("seenInfo", "true");
          }}
        />
      )}
    </>
  );
}

export default App;
