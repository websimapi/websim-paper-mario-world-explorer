export class MultiplayerManager {
  constructor(world) {
    this.world = world;
    this.room = new WebsimSocket();
    this.playerId = null;
    this.playerCharacter = null;
    this.playerList = document.getElementById('player-list');
    this.playersContainer = document.getElementById('players');
    this.keys = {};
    
    this.initialize();
  }
  
  async initialize() {
    await this.room.initialize();
    this.playerId = this.room.clientId;
    
    // Set up subscribers for room state and presence updates
    this.setupSubscribers();
    
    // Set up keyboard input for movement
    this.setupInputHandlers();
    
    // Listen for character creation completion
    window.addEventListener('character-ready', (event) => {
      this.onCharacterReady(event.detail.image);
    });
  }
  
  setupSubscribers() {
    // Subscribe to presence updates (player positions)
    this.room.subscribePresence((presence) => {
      this.updatePlayerPositions(presence);
      this.updatePlayerList();
    });
    
    // Subscribe to room state updates (world objects)
    this.room.subscribeRoomState((roomState) => {
      this.updateWorldObjects(roomState);
    });
    
    // Subscribe to presence update requests
    this.room.subscribePresenceUpdateRequests((updateRequest, fromClientId) => {
      this.handlePresenceUpdateRequest(updateRequest, fromClientId);
    });
  }
  
  setupInputHandlers() {
    // Keyboard event listeners for player movement
    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
    });
    
    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });
    
    // Game loop for movement
    setInterval(() => this.processPlayerMovement(), 16); // ~60fps
  }
  
  onCharacterReady(characterImage) {
    // Get user info
    const { username, avatarUrl } = this.room.peers[this.playerId];
    
    // Initialize player's starting position
    const initialPosition = {
      x: (Math.random() - 0.5) * 100, // Random starting position near center
      y: 0,
      z: (Math.random() - 0.5) * 100,
      rotation: 0,
      characterImage: characterImage
    };
    
    // Create player character in the world
    this.playerCharacter = this.world.addPlayerCharacter(
      this.playerId, 
      characterImage, 
      username
    );
    
    // Update character position to initial position
    this.world.updatePlayerPosition(this.playerId, initialPosition);
    
    // Broadcast player presence to other players
    this.room.updatePresence(initialPosition);
    
    // Show player list
    this.playerList.classList.remove('hidden');
  }
  
  processPlayerMovement() {
    if (!this.playerCharacter) return;
    
    let moved = false;
    let newX = this.playerCharacter.position.x;
    let newZ = this.playerCharacter.position.z;
    let rotation = this.room.presence[this.playerId]?.rotation || 0;
    
    // Calculate new position based on keys pressed
    if (this.keys['w'] || this.keys['arrowup']) {
      newZ -= config.MOVEMENT_SPEED;
      rotation = Math.PI;
      moved = true;
    }
    if (this.keys['s'] || this.keys['arrowdown']) {
      newZ += config.MOVEMENT_SPEED;
      rotation = 0;
      moved = true;
    }
    if (this.keys['a'] || this.keys['arrowleft']) {
      newX -= config.MOVEMENT_SPEED;
      rotation = Math.PI / 2;
      moved = true;
    }
    if (this.keys['d'] || this.keys['arrowright']) {
      newX += config.MOVEMENT_SPEED;
      rotation = -Math.PI / 2;
      moved = true;
    }
    
    // If player moved, update position locally and broadcast to others
    if (moved) {
      // Constrain movement to world boundaries
      newX = Math.max(Math.min(newX, config.WORLD_SIZE/2 - 10), -config.WORLD_SIZE/2 + 10);
      newZ = Math.max(Math.min(newZ, config.WORLD_SIZE/2 - 10), -config.WORLD_SIZE/2 + 10);
      
      // Update local character position
      this.playerCharacter.position.x = newX;
      this.playerCharacter.position.z = newZ;
      this.playerCharacter.rotation.y = rotation;
      
      // Broadcast position update to other players
      this.room.updatePresence({
        x: newX,
        z: newZ,
        rotation: rotation
      });
      
      // Update camera to follow player
      this.world.followPlayer(this.playerCharacter);
    }
  }
  
  updatePlayerPositions(presence) {
    // Update all players' positions
    for (const clientId in presence) {
      const playerData = presence[clientId];
      
      // Skip if no position data
      if (!playerData.x || !playerData.z) continue;
      
      // If player exists, update position
      if (this.world.playerCharacters[clientId]) {
        this.world.updatePlayerPosition(clientId, playerData);
      }
      // If new player with character image, create their character
      else if (playerData.characterImage && clientId !== this.playerId) {
        const { username } = this.room.peers[clientId] || { username: 'Unknown' };
        this.world.addPlayerCharacter(
          clientId, 
          playerData.characterImage, 
          username
        );
      }
    }
    
    // Remove disconnected players
    for (const clientId in this.world.playerCharacters) {
      if (!presence[clientId] && clientId !== this.playerId) {
        this.world.removePlayerCharacter(clientId);
      }
    }
  }
  
  updateWorldObjects(roomState) {
    // Update world objects based on room state
    if (roomState.objectPositions) {
      for (const objectId in roomState.objectPositions) {
        const objectData = roomState.objectPositions[objectId];
        
        // Skip deleted objects
        if (objectData === null) {
          if (this.world.objectSprites[objectId]) {
            this.world.scene.remove(this.world.objectSprites[objectId]);
            delete this.world.objectSprites[objectId];
          }
          continue;
        }
        
        // Update existing or create new objects
        // (This would be implemented based on the specific objects in your game)
      }
    }
  }
  
  handlePresenceUpdateRequest(updateRequest, fromClientId) {
    // Handle requests from other players to update our presence
    // For example, if another player's action affects our character
    
    // Example: If another player sends a "bump" request, move our character slightly
    if (updateRequest.type === 'bump' && this.playerCharacter) {
      const direction = updateRequest.direction;
      const force = updateRequest.force || 5;
      
      const newPosition = {
        x: this.playerCharacter.position.x + direction.x * force,
        z: this.playerCharacter.position.z + direction.z * force
      };
      
      // Update character position
      this.world.updatePlayerPosition(this.playerId, newPosition);
      
      // Broadcast new position
      this.room.updatePresence(newPosition);
    }
  }
  
  updatePlayerList() {
    // Clear player list
    this.playersContainer.innerHTML = '';
    
    // Add all connected players to the list
    for (const clientId in this.room.peers) {
      const { username, avatarUrl } = this.room.peers[clientId];
      
      const playerElement = document.createElement('div');
      playerElement.className = 'player-item';
      
      const avatar = document.createElement('img');
      avatar.className = 'player-avatar';
      avatar.src = avatarUrl;
      avatar.alt = username;
      
      const nameSpan = document.createElement('span');
      nameSpan.textContent = username;
      
      playerElement.appendChild(avatar);
      playerElement.appendChild(nameSpan);
      
      this.playersContainer.appendChild(playerElement);
    }
  }
}

