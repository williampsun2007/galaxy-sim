export function UsageTab() {
  return (
    <div>
      <h3>Quick start</h3>
      <p>
        Two spiral galaxies start on a collision course. Watch them pass through each
        other, fling out tails of stars, and eventually merge into one.
      </p>

      <h3>Mouse &amp; touch</h3>
      <ul>
        <li><b>Click and drag</b> on empty space to launch a new galaxy. It appears where
          you press and flies in the direction you drag; a longer drag means a faster launch.</li>
        <li><b>Scroll</b> to zoom in and out.</li>
        <li><b>Fit view:</b> re-centers and zooms the camera to show the whole scene, without restarting.</li>
      </ul>

      <h3>Controls</h3>
      <ul>
        <li><b>Scenario:</b> pick a starting setup: two equal galaxies (major merger), a
          small galaxy falling into a big one (minor merger), a single galaxy, or an empty
          sandbox.</li>
        <li><b>Reset / Clear:</b> restart the current scenario, or empty the screen.
          (Shortcuts: <b>R</b> and <b>C</b>.)</li>
        <li><b>Stars per galaxy:</b> how many visible stars each galaxy gets. Applies the
          next time you press Reset.</li>
        <li><b>Follow camera:</b> keeps the system's center of mass in the middle of the
          screen, so drifting galaxies don't slide out of view.</li>
        <li><b>Barnes-Hut:</b> switches between the fast approximate method and exact
          brute force. Turn it off with many stars and watch the FPS drop.</li>
        <li><b>Quad tree:</b> shows the boxes the Barnes-Hut algorithm splits space into.</li>
        <li><b>Integrator:</b> the method used to move stars forward in time. See
          "The science" for how they differ.</li>
        <li><b>Energy graph:</b> plots the system's total energy over time. See
          "The science" for how to read it.</li>
      </ul>

      <h3>Tips</h3>
      <ul>
        <li>Try a <b>minor merger</b>: the big galaxy's disc mostly survives while the small
          one is shredded into streams.</li>
        <li>Turn on the energy graph, then switch the integrator to <b>Euler</b> and watch
          the energy climb.</li>
        <li>FPS is shown in the top-left. If it drops below 60, the simulation runs in slow
          motion rather than taking inaccurate big steps.</li>
      </ul>
    </div>
  )
}

export function ScienceTab() {
  return (
    <div>
      <h3>Gravity and galaxies</h3>
      <p>
        Every star pulls on every other star with Newtonian gravity. Each galaxy is a central
        black hole, a disc of visible stars set on circular orbits, and an invisible
        <b> dark matter halo</b> that holds most of its mass, as in real galaxies.
      </p>

      <h3>Why the galaxies merge</h3>
      <p>
        As galaxies pass through each other, their halos pull on them and absorb some of
        their orbital energy, a process called <b>dynamical friction</b>. Each pass leaves
        them slower, until they settle into one. Two similar-sized spirals typically merge
        into a round, <b>elliptical</b> galaxy, which is what you'll see here.
      </p>

      <h3>Barnes-Hut algorithm</h3>
      <p>
        Computing every pair of stars directly costs O(n²): for 10,000 stars, about 100
        million calculations per frame. Barnes-Hut splits space into a <b>quadtree</b> and
        treats a distant group of stars as a single mass at its center of mass, which brings
        the cost down to about O(n log n). The parameter θ (0.5 here) controls how far away
        a group must be to be approximated: smaller is more accurate but slower.
      </p>

      <h3>Integrators</h3>
      <ul>
        <li><b>Euler:</b> moves each star using its old velocity, then updates the velocity.
          Simple, but its errors accumulate, so energy steadily drifts and systems fly apart.</li>
        <li><b>Semi-implicit Euler:</b> updates velocity first, then moves. Its errors tend to
          cancel out over time, so it's far more stable at the same cost.</li>
        <li><b>Leapfrog</b> (default): splits each velocity update into two half-steps around
          the move ("kick, drift, kick"), so stars move with the velocity from the middle of
          the step. Stable like semi-implicit Euler, and more accurate.</li>
      </ul>

      <h3>Reading the energy graph</h3>
      <p>
        In a system with only gravity, total energy should stay <b>constant</b>, so a flat
        line means the simulation is accurate. The values are in arbitrary simulation units,
        so only <b>changes</b> matter, not the number itself. The graph auto-scales to fill
        its box, so check the min/max labels before judging how big a wiggle is. Energy is
        negative because the galaxies are gravitationally <b>bound</b>. Brief spikes during
        close encounters that snap back are normal.
      </p>

      <h3>Simplifications</h3>
      <ul>
        <li>The simulation is 2D, and contains stars and dark matter but no gas.</li>
        <li>Gravity is <b>softened</b> at short range, so close passes don't produce huge,
          unrealistic kicks.</li>
        <li>Elapsed time is roughly calibrated so a galaxy's outer stars complete an orbit in
          about 250 million years, similar to the Sun's orbit in the Milky Way.</li>
      </ul>
    </div>
  )
}