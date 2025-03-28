import { CharacterManager } from './character.js';
import { World } from './world.js';
import { MultiplayerManager } from './multiplayer.js';
import { config } from './config.js';

class Game {
  constructor() {
    this.world = null;
    this.characterManager = null;
    this.multiplayerManager = null;
    
    this.init();
  }
  
  async init() {
    // Create the 3D world
    this.world = new World();
    
    // Initialize character creation system
    this.characterManager = new CharacterManager();
    
    // Initialize multiplayer system
    this.multiplayerManager = new MultiplayerManager(this.world);
    
    // Show character creator
    this.characterManager.showCreator();
  }
}

// Start the game when page loads
window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
});

