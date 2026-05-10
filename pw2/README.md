# SGI 2025/2026 - PW2

## Group: T02G06

| Name             | Number    | E-Mail             |
| ---------------- | --------- | ------------------ |
| Manuel Rodrigues         | 202007554 | up202007554@up.pt             |
| Miguel Mateus         | 202206944 | up202206944@up.pt               |
| Eduardo Machado   | 202105337 | up202105337@up.pt|

----
## Project information

- Strong points
  - We implemented everything that was asked, and then went beyond the minimum requirements to improve the final result.
  - We added extra content and variety to the scene (including **two additional fish models**).
  - We focused on scene composition (more props and details) to make the scene of the bottom of an ocean feel more alive and visually interesting.

- Scene
  - We created a scene of a theoretical bottom of an ocean where we included all of the elements required while trying to fit the astethic of the theme we choose with:
    1. **Video cylinder** that defines the main environment and immersive backdrop.
    2. **Terrain / seafloor** as the base, populated with decorative elements.
    - ![Rock](Screenshots/rock.png)
    3. **Rocks** distributed across the ground with different shapes and size to create obstacles and break repetition.
    - ![Corals](Screenshots/coral.png)
    4. **Corals** placed to add color and “reef-like” areas.
    - ![Geyser](Screenshots/geyser.png)
    5. **Geyser(s)** (animated) to add motion and points of interest in the terrain.
    - ![Boids](Screenshots/boid.png)
    6. **School of fish (boids)** that move together and react dynamically.
    - ![Fish](Screenshots/fish.png)
    7. **Individual key fish** (including the extra fish models we created) for variety and scale reference.
    - ![Submarine](Screenshots/submarine.png)
    8. **Submarine** as the main object in the scene, which can be controlled by the user.

  - GUI interaction (some fun changes you can trigger)
    1. Toggle **wireframe** mode for debugging / stylized look.
    - ![Wireframe](Screenshots/wireframe.png)
    2. Toggle **LOD system** to compare performance vs quality.
    3. Toggle **BVH debug visualizers** to inspect acceleration structures.
    4. Enable/disable a **submarine shield effect** and adjust its intensity.
    - ![Shield](Screenshots/shield.png)
    5. Controls for **fish animation speed** / overall scene animation speed.
    7. Adjust **school (boids) parameters** such as cohesion / separation / alignment strength.
    8. Toggle and Controls **FreeFly DOF** to control the anmount of blur on the scene with the parameters aperture, focus and Max blur.
    - ![FreeFly DOF](Screenshots/blur.png)

----
## Issues/Problems

- We had an issue where the **boid fish school would scatter** after leaving the scene page/tab and returning.
  - What happened: when the tab/page lost focus and came back, the animation time-step could effectively “jump”, making the boid integration unstable for a moment and causing the school to spread out.
  - How we solved it: we improved the stability of the boids by updating them with a stable delta time (avoiding large spikes) and increasing the interaction ranges/weights so cohesion/alignment can re-form the group smoothly after interruptions.
- Also a issue that stayed is the shark texture ended up being darker than expected, making the final result less impactful. 
- ![Shark](Screenshots/shark.png)

## Work Distribution

- We tried to divide the tasks in a way it would be fair for everyone, and although some worked more in some weeks and some on anothers, overall we think the work was distributed evenly among us.

