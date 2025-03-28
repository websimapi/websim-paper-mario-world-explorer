import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { config } from './config.js';

export class World {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    this.renderer = new THREE.WebGLRenderer({
      canvas: document.getElementById('game-canvas'),
      antialias: true
    });
    
    this.clock = new THREE.Clock();
    this.playerSprites = {};
    this.playerCharacters = {};
    this.playerLabels = {};
    this.objectSprites = {};
    
    this.initialize();
  }
  
  initialize() {
    // Setup renderer
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(config.SKY_COLOR);
    this.renderer.shadowMap.enabled = true;
    
    // Setup camera
    this.camera.position.set(0, config.CAMERA_HEIGHT, config.CAMERA_DISTANCE);
    this.camera.lookAt(0, 0, 0);
    
    // Add lighting
    this.setupLighting();
    
    // Create ground
    this.createGround();
    
    // Add some objects to the world
    this.createWorldObjects();
    
    // Handle window resize
    window.addEventListener('resize', () => this.handleResize());
    
    // Start animation loop
    this.animate();
  }
  
  setupLighting() {
    // Main directional light (sunlight)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(100, 100, 50);
    directionalLight.castShadow = true;
    
    // Configure shadow properties
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 500;
    directionalLight.shadow.camera.left = -200;
    directionalLight.shadow.camera.right = 200;
    directionalLight.shadow.camera.top = 200;
    directionalLight.shadow.camera.bottom = -200;
    
    this.scene.add(directionalLight);
    
    // Ambient light for overall illumination
    const ambientLight = new THREE.AmbientLight(0xcccccc, 0.4);
    this.scene.add(ambientLight);
  }
  
  createGround() {
    // Create a large ground plane
    const groundGeometry = new THREE.PlaneGeometry(config.WORLD_SIZE, config.WORLD_SIZE);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x7cfc00,
      roughness: 0.8,
      metalness: 0.2
    });
    
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2; // Rotate to be horizontal
    ground.receiveShadow = true;
    this.scene.add(ground);
  }
  
  createWorldObjects() {
    // Add random trees, rocks, flowers from the config
    config.OBJECTS.forEach(objectType => {
      for (let i = 0; i < objectType.count; i++) {
        this.createWorldObject(objectType.type);
      }
    });
  }
  
  createWorldObject(type) {
    let material, geometry, scale;
    const position = new THREE.Vector3(
      (Math.random() - 0.5) * (config.WORLD_SIZE - 20),
      0,
      (Math.random() - 0.5) * (config.WORLD_SIZE - 20)
    );
    
    // Create simplified objects
    switch (type) {
      case 'tree':
        // Tree trunk
        geometry = new THREE.CylinderGeometry(1, 1.5, 8, 8);
        material = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
        const trunk = new THREE.Mesh(geometry, material);
        trunk.position.copy(position);
        trunk.position.y = 4;
        trunk.castShadow = true;
        this.scene.add(trunk);
        
        // Tree leaves
        geometry = new THREE.ConeGeometry(5, 12, 8);
        material = new THREE.MeshStandardMaterial({ color: 0x228B22 });
        const leaves = new THREE.Mesh(geometry, material);
        leaves.position.copy(position);
        leaves.position.y = 14;
        leaves.castShadow = true;
        this.scene.add(leaves);
        break;
        
      case 'rock':
        geometry = new THREE.DodecahedronGeometry(Math.random() * 3 + 1);
        material = new THREE.MeshStandardMaterial({ 
          color: 0x808080,
          roughness: 0.8 
        });
        const rock = new THREE.Mesh(geometry, material);
        rock.position.copy(position);
        rock.position.y = geometry.parameters.radius;
        rock.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );
        rock.castShadow = true;
        this.scene.add(rock);
        break;
        
      case 'flower':
        // Stem
        geometry = new THREE.CylinderGeometry(0.1, 0.1, 3, 8);
        material = new THREE.MeshStandardMaterial({ color: 0x228B22 });
        const stem = new THREE.Mesh(geometry, material);
        stem.position.copy(position);
        stem.position.y = 1.5;
        this.scene.add(stem);
        
        // Flower head
        const colors = [0xFF1493, 0xFFFF00, 0xFF4500, 0x9400D3, 0x00FFFF];
        geometry = new THREE.SphereGeometry(0.7, 8, 8);
        material = new THREE.MeshStandardMaterial({ 
          color: colors[Math.floor(Math.random() * colors.length)],
          emissive: 0x111111
        });
        const flowerHead = new THREE.Mesh(geometry, material);
        flowerHead.position.copy(position);
        flowerHead.position.y = 3.2;
        flowerHead.castShadow = true;
        this.scene.add(flowerHead);
        break;
    }
  }
  
  addPlayerCharacter(clientId, characterImageUrl, username) {
    // Create a sprite for the player from their generated image
    const texture = new THREE.TextureLoader().load(
      characterImageUrl,
      // Optional: Add onLoad and onError callbacks for debugging
      () => console.log(`Texture loaded for ${username}`),
      (err) => console.error(`Error loading texture for ${username}:`, err)
    );
    
    // Ensure filtering is appropriate for pixel art/sprites
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    
    const material = new THREE.SpriteMaterial({ 
      map: texture,
      transparent: true,
      alphaTest: 0.5, // Discard pixels with alpha < 0.5
      // Optional: Add depthWrite: false if transparency sorting issues occur
      // depthWrite: false, 
    });
    
    const sprite = new THREE.Sprite(material);
    // Scale the sprite based on CHARACTER_HEIGHT directly
    sprite.scale.set(config.CHARACTER_HEIGHT, config.CHARACTER_HEIGHT, 1); 
    sprite.position.y = config.CHARACTER_HEIGHT / 2; // Center the sprite vertically
    
    // Create a group to hold the sprite and label
    const character = new THREE.Group();
    character.add(sprite);
    
    // Add name label above character
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    context.font = '24px Arial';
    context.fillStyle = 'white';
    context.textAlign = 'center';
    context.fillText(username, 128, 32);
    
    const labelTexture = new THREE.CanvasTexture(canvas);
    const labelMaterial = new THREE.SpriteMaterial({ 
      map: labelTexture,
      transparent: true
    });
    
    const label = new THREE.Sprite(labelMaterial);
    label.position.y = config.CHARACTER_HEIGHT + 5;
    label.scale.set(10, 2.5, 1);
    character.add(label);
    
    // Store references
    this.playerSprites[clientId] = sprite;
    this.playerCharacters[clientId] = character;
    this.playerLabels[clientId] = label;
    
    // Add to scene
    this.scene.add(character);
    
    console.log(`Added character for ${username} (${clientId})`);
    
    return character;
  }
  
  removePlayerCharacter(clientId) {
    if (this.playerCharacters[clientId]) {
      console.log(`Removing character for ${clientId}`);
      this.scene.remove(this.playerCharacters[clientId]);
      delete this.playerSprites[clientId];
      delete this.playerCharacters[clientId];
      delete this.playerLabels[clientId];
    } else {
      console.log(`Attempted to remove non-existent character ${clientId}`);
    }
  }
  
  updatePlayerPosition(clientId, position) {
    if (this.playerCharacters[clientId]) {
      this.playerCharacters[clientId].position.x = position.x;
      this.playerCharacters[clientId].position.z = position.z;
      
      if (position.rotation !== undefined) {
        this.playerCharacters[clientId].rotation.y = position.rotation;
      }
      
      if (this.playerLabels[clientId]) {
        this.playerLabels[clientId].quaternion.copy(this.camera.quaternion);
      }
    }
  }
  
  followPlayer(character) {
    if (!character) return;
    
    const targetPosition = new THREE.Vector3();
    const cameraOffset = new THREE.Vector3();
    
    cameraOffset.set(0, config.CAMERA_HEIGHT, config.CAMERA_DISTANCE);
    
    const rotationQuaternion = new THREE.Quaternion().setFromEuler(character.rotation);
    cameraOffset.applyQuaternion(rotationQuaternion);
    
    targetPosition.copy(character.position).add(cameraOffset);
    
    this.camera.position.lerp(targetPosition, 0.1);
    
    const lookAtTarget = new THREE.Vector3(
      character.position.x,
      character.position.y + config.CHARACTER_HEIGHT / 2,
      character.position.z
    );
    this.camera.lookAt(lookAtTarget);
  }
  
  handleResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
  
  animate() {
    requestAnimationFrame(() => this.animate());
    
    const delta = this.clock.getDelta();
    
    this.renderer.render(this.scene, this.camera);
  }
}