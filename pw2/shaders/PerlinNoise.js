import * as THREE from 'three';

const PerlinNoiseShader = {
    vertexShader: `
        #include <common>
        
        #ifdef USE_SKINNING
            #include <skinning_pars_vertex>
        #endif

        varying vec3 vPosition;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        varying vec3 vObjectPosition;
        
        // NEW VARYING: To hold the combined influence of the main body bones (Bone 1 and Bone 2)
        varying float vBodyWeight; 
        
        void main() {
            #include <begin_vertex>
            #include <beginnormal_vertex> 
            #include <defaultnormal_vertex> 
            
            vObjectPosition = position; 

            #ifdef USE_SKINNING
                #include <skinbase_vertex> 
                #include <skinning_vertex> 
                
                // CRITICAL ADDITION: Calculate influence of Bone 1 and Bone 2
                // skinIndex and skinWeight are vec4 attributes defined by Three.js
                // Find the weight corresponding to the bone indices 1 and 2.
                
                float weight1 = 0.0; // Weight for Body Front (Bone 1)
                float weight2 = 0.0; // Weight for Body Back (Bone 2)
                
                // Check all 4 bone influences for weights associated with Bone 1 or Bone 2
                if (skinIndex.x == 1.0) weight1 = skinWeight.x;
                if (skinIndex.y == 1.0) weight1 = skinWeight.y;
                if (skinIndex.z == 1.0) weight1 = skinWeight.z;
                if (skinIndex.w == 1.0) weight1 = skinWeight.w;

                if (skinIndex.x == 2.0) weight2 = skinWeight.x;
                if (skinIndex.y == 2.0) weight2 = skinWeight.y;
                if (skinIndex.z == 2.0) weight2 = skinWeight.z;
                if (skinIndex.w == 2.0) weight2 = skinWeight.w;
                
                // vBodyWeight is the total influence of the two main body bones
                vBodyWeight = clamp(weight1 + weight2, 0.0, 1.0); 

            #else
                // If skinning is disabled (static fins), set weight to 0
                vBodyWeight = 0.0; 
            #endif
            
            #include <project_vertex> 

            vPosition = vec3(modelMatrix * vec4(transformed, 1.0));
            vNormal = normalize(transformedNormal);
            vViewPosition = -mvPosition.xyz; 
        }
    `,

    fragmentShader: `
        uniform vec3 baseColor;
        uniform float time;
        uniform float noiseScale;
        
        varying float vBodyWeight;
        varying vec3 vPosition;       
        varying vec3 vObjectPosition; 
        varying vec3 vNormal;
        varying vec3 vViewPosition;

        // A procedural function to create overlapping scales
        float scalePattern(vec2 p) {
            p.y *= 1.5;
            float row = floor(p.y);
            if (mod(row, 2.0) > 0.5) {
                p.x += 0.5;
            }
            
            vec2 uv = fract(p) - 0.5;
            float dist = length(uv);
            
            float scale = 1.0 - smoothstep(0.4, 0.5, dist);
            float ridge = smoothstep(0.35, 0.4, dist) * scale;
            
            return scale + ridge * 0.5;
        }

        void main() {
            // 1. SCALES & MASKING
            vec2 scaleCoords = vObjectPosition.zx * noiseScale; 
            float scales = scalePattern(scaleCoords);
            
            // Mask the scales: Fades the effect based on bone weight (0.1 to 0.9 influence)
            float scaleMask = smoothstep(0.1, 0.9, vBodyWeight); 
            
            // CRITICAL CORRECTION: Use the mask to smoothly fade the scale pattern value
            // If vBodyWeight is low (0), scaleMask is 0, so maskedScales is 0.
            // If vBodyWeight is high (1), scaleMask is 1, so maskedScales retains the scale pattern value.
            float maskedScales = scales * scaleMask;
            
            // 2. COLOR MIXING
            vec3 darkSkin = baseColor * 0.4;
            vec3 lightScale = baseColor * 1.4;
            
            // Shimmer that moves with Time
            vec3 shimmer = vec3(sin(time * 3.0 + vPosition.x), cos(time * 2.0 + vPosition.y), 0.5) * 0.15;
            
            // FIX APPLIED HERE: Use maskedScales instead of scales
            vec3 finalColor = mix(darkSkin, lightScale + shimmer, maskedScales);

            // 3. LIGHTING (Phong)
            vec3 normal = normalize(vNormal);
            // Apply the bump map effect *only* where scales exist (using maskedScales)
            normal.y += (maskedScales - 0.5) * 0.5; 
            normal = normalize(normal);

            vec3 lightDir = normalize(vec3(0.5, 1.0, 0.5)); 
            
            float diff = max(dot(normal, lightDir), 0.0);
            
            vec3 viewDir = normalize(vViewPosition);
            vec3 reflectDir = reflect(-lightDir, normal);
            float spec = pow(max(dot(viewDir, reflectDir), 0.0), 32.0);
            
            // Ambient + Diffuse + Specular
            vec3 lighting = finalColor * (diff + 0.5) + vec3(1.0) * spec * 0.8;
            gl_FragColor = vec4(lighting, 1.0);
        }
    `
};

export { PerlinNoiseShader };