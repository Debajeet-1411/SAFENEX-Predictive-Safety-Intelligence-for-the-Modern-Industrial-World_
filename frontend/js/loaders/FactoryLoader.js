import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';

export class FactoryLoader {
  /**
   * Static loader method returning Promise<THREE.Object3D>
   * @param {Object} options - configuration for loading paths and callbacks
   * @returns {Promise<THREE.Object3D>}
   */
  static async load(options = {}) {
    const objPath = options.objPath || '/assets/factory/source/20251228_007_RC_LOD0.obj';
    const mtlPath = options.mtlPath || '/assets/factory/source/20251228_007_RC_LOD0.mtl';
    const texturePath = options.texturePath || '/assets/factory/textures/';
    const onProgress = options.onProgress || (() => {});

    return new Promise((resolve, reject) => {
      const mtlLoader = new MTLLoader();
      mtlLoader.setResourcePath(texturePath);

      // Load the MTL material file first
      mtlLoader.load(
        mtlPath,
        (materials) => {
          materials.preload();

          // Configure material properties for accurate rendering and sRGB color space
          Object.values(materials.materials).forEach((material) => {
            if (material.map) {
              material.map.colorSpace = THREE.SRGBColorSpace;
              material.map.anisotropy = 16;
            }
            material.side = THREE.DoubleSide; // ensure double-sided CAD/mesh rendering
            material.shininess = 10;
          });

          // Initialize OBJLoader and apply loaded materials
          const objLoader = new OBJLoader();
          objLoader.setMaterials(materials);

          objLoader.load(
            objPath,
            (object) => {
              // Traverse and apply shadow/culling optimizations
              object.traverse((child) => {
                if (child.isMesh) {
                  child.castShadow = true;
                  child.receiveShadow = true;
                  child.frustumCulled = true;
                  if (child.geometry) {
                    child.geometry.computeBoundingBox();
                    child.geometry.computeBoundingSphere();
                  }
                }
              });

              resolve(object);
            },
            (xhr) => {
              if (xhr.lengthComputable) {
                const percent = (xhr.loaded / xhr.total) * 100;
                onProgress(percent, xhr.loaded, xhr.total);
              } else {
                onProgress(-1, xhr.loaded, 0);
              }
            },
            (err) => {
              console.error('FactoryLoader: Failed to load OBJ file:', err);
              reject(err);
            }
          );
        },
        undefined,
        (err) => {
          console.error('FactoryLoader: Failed to load MTL file:', err);
          reject(err);
        }
      );
    });
  }

  /**
   * Instance method wrapper for convenience
   */
  async load(options = {}) {
    return FactoryLoader.load(options);
  }
}
