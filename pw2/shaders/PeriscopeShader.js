/**
 * Periscope HUD Shader
 * Combines multiple effects for submarine periscope view:
 * - Color tint (greenish/yellowish)
 * - Lens scratches/dirt
 * - Crosshair overlay
 * - Circular vignette/clip
 */

const PeriscopeShader = {
    uniforms: {
        'tDiffuse': { value: null },        // Input scene texture
        'tCrosshair': { value: null },      // Crosshair texture
        'tScratches': { value: null },      // Scratches/dirt texture
        'tintColor': { value: [0.6, 1.0, 0.65] }, // Greenish tint to match reference
        'vignetteRadius': { value: 0.78 },  // Circular clip radius
        'vignetteHardness': { value: 4.0 }, // Edge hardness
        'scratchIntensity': { value: 0.15 }, // Scratch visibility (subtle)
        'crosshairIntensity': { value: 0.7 }, // Crosshair visibility
        'borderWidth': { value: 0.08 },     // Black border width
    },

    vertexShader: /* glsl */`
        varying vec2 vUv;
        
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,

    fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse;
        uniform sampler2D tCrosshair;
        uniform sampler2D tScratches;
        uniform vec3 tintColor;
        uniform float vignetteRadius;
        uniform float vignetteHardness;
        uniform float scratchIntensity;
        uniform float crosshairIntensity;
        uniform float borderWidth;
        
        varying vec2 vUv;
        
        void main() {
            // Get base scene color
            vec4 sceneColor = texture2D(tDiffuse, vUv);
            
            // Calculate distance from center for circular effect
            vec2 center = vec2(0.5, 0.5);
            float dist = distance(vUv, center);
            
            // Circular vignette mask
            float vignette = smoothstep(vignetteRadius + borderWidth, vignetteRadius, dist);
            
            // Black border
            float border = smoothstep(vignetteRadius + borderWidth, vignetteRadius + borderWidth - 0.02, dist);
            
            // Apply color tint to scene
            vec3 tinted = sceneColor.rgb * tintColor;
            
            // Add lens scratches/dirt: darken image where scratches are present
            // We treat brighter pixels in the scratches texture as crack intensity.
            vec4 scratches = texture2D(tScratches, vUv);
            float s = max(scratches.r, max(scratches.g, scratches.b)); // 0..1 brightness
            // Compute a darkened color proportional to scratch intensity
            vec3 darkened = tinted * (1.0 - s);
            tinted = mix(tinted, darkened, clamp(scratchIntensity, 0.0, 1.0));
            
            // Add crosshair overlay (if texture provided)
            vec4 crosshair = texture2D(tCrosshair, vUv);
            tinted = mix(tinted, crosshair.rgb, crosshairIntensity * crosshair.a);
            
            // Apply circular cutoff and border
            vec3 finalColor = mix(vec3(0.0), tinted, vignette);
            finalColor = mix(vec3(0.0), finalColor, border);
            
            gl_FragColor = vec4(finalColor, 1.0);
        }
    `
};

export { PeriscopeShader };
