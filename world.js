import * as THREE from 'three';
import { config } from './config.js';

export class World {
  constructor() {
    this.scene = new THREE.Scene();
    
    // Calculate Orthographic Camera parameters based on desired view size
    const aspect = window.innerWidth / window.innerHeight;
    const frustumSize = config.CAMERA_FRUSTUM_SIZE; // Use a config value for view size
    this.camera = new THREE.OrthographicCamera(
      frustumSize * aspect / -2, 
      frustumSize * aspect / 2, 
      frustumSize / 2, 
      frustumSize / -2, 
      1, // Near clipping plane
      2000 // Far clipping plane - increase if needed
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas: document.getElementById('game-canvas'),
      antialias: true
    });
    
    this.clock = new THREE.Clock();
    this.playerSprites = {};
    this.playerCharacters = {};
    this.playerLabels = {};
    this.objectSprites = {}; // Keep for potential future sprite-based objects
    this.worldObjects = []; // Store references to simple meshes if needed
    
    this.initialize();
  }
  
  initialize() {
    // Setup renderer
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(config.SKY_COLOR); // Keep sky color for background
    // Disable shadows for 2D
    this.renderer.shadowMap.enabled = false; 
    
    // Setup camera position for top-down view
    this.camera.position.set(0, config.CAMERA_HEIGHT_2D, 0); // Position camera directly above
    this.camera.lookAt(0, 0, 0); // Look down at the center of the scene
    this.camera.zoom = config.CAMERA_ZOOM; // Adjust zoom level
    this.camera.updateProjectionMatrix(); // Apply zoom changes
    
    // Add lighting
    this.setupLighting();
    
    // Create ground
    this.createGround();
    
    // Add some objects to the world (simplified for 2D)
    this.createWorldObjects();
    
    // Handle window resize
    window.addEventListener('resize', () => this.handleResize());
    
    // Start animation loop
    this.animate();
  }
  
  setupLighting() {
    // Use simpler lighting for 2D - Hemisphere or Ambient
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.0); // Full brightness ambient
    this.scene.add(ambientLight);
  }
  
  createGround() {
    // Keep the ground plane, it defines the play area visually
    const groundGeometry = new THREE.PlaneGeometry(config.WORLD_SIZE, config.WORLD_SIZE);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
      color: config.GROUND_COLOR_2D, // Use a 2D ground color
    });
    
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2; // Rotate to be horizontal
    ground.position.y = -0.1; // Place slightly below characters/objects
    this.scene.add(ground);
  }
  
  createWorldObjects() {
    // Simplify objects for a 2D view, using planes or simple shapes
    config.OBJECTS.forEach(objectType => {
      for (let i = 0; i < objectType.count; i++) {
        this.createWorldObject(objectType.type);
      }
    });
  }
  
  createWorldObject(type) {
    let material, geometry;
    const position = new THREE.Vector3(
      (Math.random() - 0.5) * (config.WORLD_SIZE - 20),
      0, // Set Y position to 0 for 2D placement
      (Math.random() - 0.5) * (config.WORLD_SIZE - 20)
    );
    
    let objectMesh;

    // Create simplified flat objects or use sprites later
    switch (type) {
      case 'tree':
        geometry = new THREE.CircleGeometry(4, 32); // Simple circle for tree top
        material = new THREE.MeshBasicMaterial({ color: 0x228B22 }); // Basic material
        objectMesh = new THREE.Mesh(geometry, material);
        objectMesh.rotation.x = -Math.PI / 2; // Lay flat on the ground
        objectMesh.position.copy(position);
        objectMesh.position.y = 0; // Ensure it's flat
        break;
        
      case 'rock':
        geometry = new THREE.CircleGeometry(Math.random() * 2 + 1, 6); // Hexagonal rock
        material = new THREE.MeshBasicMaterial({ color: 0x808080 });
        objectMesh = new THREE.Mesh(geometry, material);
        objectMesh.rotation.x = -Math.PI / 2; // Lay flat
        objectMesh.position.copy(position);
        objectMesh.position.y = 0; 
        break;
        
      case 'flower':
         geometry = new THREE.CircleGeometry(0.7, 16);
         const colors = [0xFF1493, 0xFFFF00, 0xFF4500, 0x9400D3, 0x00FFFF];
         material = new THREE.MeshBasicMaterial({ 
           color: colors[Math.floor(Math.random() * colors.length)]
         });
         objectMesh = new THREE.Mesh(geometry, material);
         objectMesh.rotation.x = -Math.PI / 2; // Lay flat
         objectMesh.position.copy(position);
         objectMesh.position.y = 0;
        break;
        
      default:
        return; // Don't add unknown types
    }
    
    if (objectMesh) {
       this.scene.add(objectMesh);
       this.worldObjects.push(objectMesh); // Keep track if needed
    }
  }
  
  addPlayerCharacter(clientId, characterImageUrl, username) {
    // Create a sprite for the player
    const texture = new THREE.TextureLoader().load(
      characterImageUrl,
      () => console.log(`Texture loaded for ${username}`),
      (err) => console.error(`Error loading texture for ${username}:`, err)
    );
    
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    
    const material = new THREE.SpriteMaterial({ 
      map: texture,
      transparent: true,
      alphaTest: 0.5, 
      rotation: 0, // Sprites face camera by default, rotation handled by group
      sizeAttenuation: true, // Ensure size is consistent regardless of zoom
    });
    
    const sprite = new THREE.Sprite(material);
    // Scale the sprite based on desired visual size in the 2D world
    const spriteScale = config.CHARACTER_SPRITE_SIZE_2D; 
    sprite.scale.set(spriteScale, spriteScale, 1); 
    sprite.position.y = 0; // Place sprite flat on the ground plane (Y=0)
    
    // Create a group to hold the sprite and label, allowing independent rotation
    const character = new THREE.Group();
    character.add(sprite);
    
    // Add name label - keep this as it billboards
    const canvas = document.createElement('canvas');
    const labelHeight = 64;
    const labelWidth = 256; // Keep power of 2 if possible
    canvas.width = labelWidth;
    canvas.height = labelHeight;
    const context = canvas.getContext('2d');
    context.font = '30px Arial'; // Adjust font size as needed
    context.fillStyle = 'black'; // Black text for better visibility on light background
    context.textAlign = 'center';
    context.fillText(username, labelWidth / 2, labelHeight / 2 + 10); // Center text
    
    const labelTexture = new THREE.CanvasTexture(canvas);
    const labelMaterial = new THREE.SpriteMaterial({ 
      map: labelTexture,
      transparent: true,
      sizeAttenuation: true
    });
    
    const label = new THREE.Sprite(labelMaterial);
    // Position label above the character sprite
    label.position.y = config.PLAYER_NAME_OFFSET_Y_2D; 
    // Adjust label scale based on text size and desired appearance
    const labelScale = 15; 
    label.scale.set(labelScale * (labelWidth / labelHeight), labelScale, 1);
    character.add(label);
    
    // Store references
    this.playerSprites[clientId] = sprite;
    this.playerCharacters[clientId] = character;
    this.playerLabels[clientId] = label;
    
    // Add character group to scene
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
      const character = this.playerCharacters[clientId];
      character.position.x = position.x;
      character.position.z = position.z; // Keep using Z for the ground plane axis
      character.position.y = 0; // Ensure character stays flat on Y=0 plane
      
      // Apply rotation to the group to face movement direction
      if (position.rotation !== undefined) {
         character.rotation.y = position.rotation;
      }
    }
  }
  
  followPlayer(character) {
     if (!character) return;
     
     const targetPosition = new THREE.Vector3(
       character.position.x,
       this.camera.position.y, 
       character.position.z
     );
     
     this.camera.position.lerp(targetPosition, 0.1);
  }
  
  handleResize() {
     const aspect = window.innerWidth / window.innerHeight;
     const frustumSize = config.CAMERA_FRUSTUM_SIZE;
     
     this.camera.left = frustumSize * aspect / -2;
     this.camera.right = frustumSize * aspect / 2;
     this.camera.top = frustumSize / 2;
     this.camera.bottom = frustumSize / -2;
     
     this.camera.updateProjectionMatrix();
     this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
  
  animate() {
    requestAnimationFrame(() => this.animate());
    
    const delta = this.clock.getDelta();
    
    this.renderer.render(this.scene, this.camera);
  }
}