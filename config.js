export const config = {
  // World settings
  WORLD_SIZE: 1000,
  GROUND_TEXTURE: 'grass',
  SKY_COLOR: '#87CEEB',
  
  // Character settings
  CHARACTER_HEIGHT: 10,
  CHARACTER_SCALE: 0.2,
  MOVEMENT_SPEED: 2,
  
  // Camera settings
  CAMERA_HEIGHT: 40, 
  CAMERA_DISTANCE: 50,
  CAMERA_ANGLE: Math.PI / 6, // 30 degrees
  
  // UI settings
  PLAYER_NAME_OFFSET_Y: 20,
  
  // Game objects
  OBJECTS: [
    { type: 'tree', count: 20 },
    { type: 'rock', count: 15 },
    { type: 'flower', count: 30 }
  ]
};

