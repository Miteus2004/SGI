import * as THREE from 'three';

class Boid {
    constructor(position = new THREE.Vector3(), velocity = new THREE.Vector3()) {
        this.position = position.clone();
        this.velocity = velocity.clone();
        // small random initial velocity
        if (this.velocity.length() === 0) {
            this.velocity.set((Math.random() - 0.5) * 0.5, Math.random() * 0.5, (Math.random() - 0.5) * 0.5);
        }
        this.acceleration = new THREE.Vector3();

        // Physics limits
        this.maxSpeed = 2.5; 
        this.maxForce = 1.2; 
        
        this.perceptionRadius = 8.0; 
        this.separationRadius = 3.0; 

        this.avoidanceRadius = 15.0;

        // WEIGHTS FOR GUI CONTROL ---
        this.separationWeight = 1.5;
        this.alignmentWeight = 1.0;
        this.cohesionWeight = 1.0;
        this.avoidanceWeight = 10.0;
    }

    applyForce(force) {
        this.acceleration.add(force);
    }

    // Main behavior method
    applyBehaviors(neighbors, obstacles = []) {
        const separation = this.separation(neighbors);
        const alignment = this.alignment(neighbors);
        const cohesion = this.cohesion(neighbors);
        const avoidance = this.avoid(obstacles);

        // Multiply by the weights (Intensity)
        separation.multiplyScalar(this.separationWeight);
        alignment.multiplyScalar(this.alignmentWeight);
        cohesion.multiplyScalar(this.cohesionWeight);
        avoidance.multiplyScalar(this.avoidanceWeight);

        this.applyForce(separation);
        this.applyForce(alignment);
        this.applyForce(cohesion);
        this.applyForce(avoidance);
    }

    seek(target) {
        const desired = new THREE.Vector3().subVectors(target, this.position);
        desired.normalize();
        desired.multiplyScalar(this.maxSpeed);
        const steer = new THREE.Vector3().subVectors(desired, this.velocity);
        steer.clampLength(0, this.maxForce);
        return steer;
    }

    avoid(obstacles) {
        const steer = new THREE.Vector3();
        let count = 0;

        for (const obstacle of obstacles) {
            if (!obstacle || !obstacle.position) continue;

            const d = this.position.distanceTo(obstacle.position);
            
            // If danger is within range
            if (d > 0 && d < this.avoidanceRadius) {
                // Calculate vector pointing AWAY from obstacle
                const diff = new THREE.Vector3().subVectors(this.position, obstacle.position);
                diff.normalize();
                
                // Weight by distance (closer = stronger flee force)
                diff.divideScalar(d); 
                steer.add(diff);
                count++;
            }
        }

        if (count > 0) {
            steer.divideScalar(count);
        }

        if (steer.length() > 0) {
            steer.normalize();
            steer.multiplyScalar(this.maxSpeed);
            steer.sub(this.velocity);
            steer.clampLength(0, this.maxForce);
        }
        return steer;
    }

    separation(neighbors) {
        const steer = new THREE.Vector3();
        let total = 0;
        for (const other of neighbors) {
            const d = this.position.distanceTo(other.position);
            if (d > 0 && d < this.separationRadius) {
                const diff = new THREE.Vector3().subVectors(this.position, other.position);
                diff.normalize();
                diff.divideScalar(d); // weight by distance
                steer.add(diff);
                total++;
            }
        }
        if (total > 0) {
            steer.divideScalar(total);
        }
        if (steer.length() > 0) {
            steer.normalize();
            steer.multiplyScalar(this.maxSpeed);
            steer.sub(this.velocity);
            steer.clampLength(0, this.maxForce);
        }
        return steer;
    }

    alignment(neighbors) {
        const avg = new THREE.Vector3();
        let total = 0;
        for (const other of neighbors) {
            const d = this.position.distanceTo(other.position);
            if (d > 0 && d < this.perceptionRadius) {
                avg.add(other.velocity);
                total++;
            }
        }
        if (total > 0) {
            avg.divideScalar(total);
            avg.normalize();
            avg.multiplyScalar(this.maxSpeed);
            const steer = new THREE.Vector3().subVectors(avg, this.velocity);
            steer.clampLength(0, this.maxForce);
            return steer;
        }
        return new THREE.Vector3();
    }

    cohesion(neighbors) {
        const sum = new THREE.Vector3();
        let total = 0;
        for (const other of neighbors) {
            const d = this.position.distanceTo(other.position);
            if (d > 0 && d < this.perceptionRadius) {
                sum.add(other.position);
                total++;
            }
        }
        if (total > 0) {
            sum.divideScalar(total);
            return this.seek(sum);
        }
        return new THREE.Vector3();
    }

    // Keep fish inside the scene box
    keepWithin(center, size) {
        const margin = 5;
        const turnFactor = 0.5;
        const min = new THREE.Vector3().subVectors(center, size);
        const max = new THREE.Vector3().addVectors(center, size);

        if (this.position.x < min.x + margin) this.velocity.x += turnFactor;
        if (this.position.x > max.x - margin) this.velocity.x -= turnFactor;
        if (this.position.y < min.y + margin) this.velocity.y += turnFactor;
        if (this.position.y > max.y - margin) this.velocity.y -= turnFactor;
        if (this.position.z < min.z + margin) this.velocity.z += turnFactor;
        if (this.position.z > max.z - margin) this.velocity.z -= turnFactor;
    }

    update(dt) {
        this.velocity.add(this.acceleration.clone().multiplyScalar(dt));
        this.velocity.clampLength(0, this.maxSpeed);
        this.position.add(this.velocity.clone().multiplyScalar(dt));
        this.acceleration.set(0, 0, 0);
    }
}

export { Boid };