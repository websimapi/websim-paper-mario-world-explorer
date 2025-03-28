export const config = {
  // World settings
  WORLD_SIZE: 1000,
  // GROUND_TEXTURE: 'grass', // Texture might not be used, using color
  GROUND_COLOR_2D: '#7cfc00', // Green color for 2D ground
  SKY_COLOR: '#ADD8E6', // Light blue background color
  
  // Character settings
  // CHARACTER_HEIGHT: 10, // Less relevant in 2D, use sprite size
  CHARACTER_SPRITE_SIZE_2D: 15, // Visual size of the character sprite
  MOVEMENT_SPEED: 2.5, // Slightly increased speed might feel better
  
  // Camera settings (Orthographic)
  CAMERA_HEIGHT_2D: 500, // How far above the scene the camera is (determines view angle if not looking straight down)
  CAMERA_FRUSTUM_SIZE: 150, // How many world units are visible vertically
  CAMERA_ZOOM: 1.0, // Initial zoom level (can be adjusted)
  // CAMERA_DISTANCE: 50, // Not used for Orthographic top-down
  // CAMERA_ANGLE: Math.PI / 6, // Not used for Orthographic top-down
  
  // UI settings
  PLAYER_NAME_OFFSET_Y_2D: 12, // How far above the sprite the name appears
  
  // Game objects (Simplified for 2D)
  OBJECTS: [
    { type: 'tree', count: 25 },
    { type: 'rock', count: 20 },
    { type: 'flower', count: 40 }
  ]
};