import { config } from './config.js';

export class MultiplayerManager {
  constructor(world) {
    this.world = world;
    this.room = new WebsimSocket();
    this.playerId = null;
    this.playerCharacter = null;
    this.playerList = document.getElementById('player-list');
    this.playersContainer = document.getElementById('players');
    this.keys = {};
    this.movementInterval = null; 

    this.initialize();
  }

  async initialize() {
    await this.room.initialize();
    this.playerId = this.room.clientId;

    this.setupSubscribers();

    this.setupInputHandlers(); 

    window.addEventListener('character-ready', (event) => {
      this.onCharacterReady(event.detail.image);
    });
  }

  setupSubscribers() {
    this.room.subscribePresence((presence) => {
      this.updatePlayerPositions(presence);
      this.updatePlayerList();
    });

    this.room.subscribeRoomState((roomState) => {
      this.updateWorldObjects(roomState);
    });

    this.room.subscribePresenceUpdateRequests((updateRequest, fromClientId) => {
      this.handlePresenceUpdateRequest(updateRequest, fromClientId);
    });
  }

  setupInputHandlers() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });
  }

  onCharacterReady(characterDataUrl) { 
    const { username, avatarUrl } = this.room.peers[this.playerId];

    const initialPosition = {
      x: (Math.random() - 0.5) * (config.WORLD_SIZE / 2),
      y: 0,
      z: (Math.random() - 0.5) * (config.WORLD_SIZE / 2),
      rotation: 0,
      characterImage: characterDataUrl 
    };

    this.playerCharacter = this.world.addPlayerCharacter(
      this.playerId,
      characterDataUrl, 
      username
    );

    this.world.updatePlayerPosition(this.playerId, initialPosition);

    this.room.updatePresence(initialPosition);

    this.playerList.classList.remove('hidden');

    if (!this.movementInterval) {
      this.movementInterval = setInterval(() => this.processPlayerMovement(), 16); 
    }

    this.world.followPlayer(this.playerCharacter);
  }

  processPlayerMovement() {
    if (!this.playerCharacter || !config) return;

    let moved = false;
    let newX = this.playerCharacter.position.x;
    let newZ = this.playerCharacter.position.z;
    let rotation = this.room.presence[this.playerId]?.rotation ?? this.playerCharacter.rotation.y;
    let targetRotation = rotation; 

    if (this.keys['w'] || this.keys['arrowup']) {
      newZ -= config.MOVEMENT_SPEED;
      targetRotation = Math.PI; 
      moved = true;
    }
    if (this.keys['s'] || this.keys['arrowdown']) {
      newZ += config.MOVEMENT_SPEED;
      targetRotation = 0; 
      moved = true;
    }
    if (this.keys['a'] || this.keys['arrowleft']) {
      newX -= config.MOVEMENT_SPEED;
      targetRotation = Math.PI / 2; 
      moved = true;
    }
    if (this.keys['d'] || this.keys['arrowright']) {
      newX += config.MOVEMENT_SPEED;
      targetRotation = -Math.PI / 2; 
      moved = true;
    }
    
    const diagonalFactor = (this.keys['w'] || this.keys['s'] || this.keys['arrowup'] || this.keys['arrowdown']) && 
                           (this.keys['a'] || this.keys['d'] || this.keys['arrowleft'] || this.keys['arrowright'])
                           ? Math.sqrt(0.5) : 1;

    if (moved) {
       const dx = newX - this.playerCharacter.position.x;
       const dz = newZ - this.playerCharacter.position.z;

       newX = this.playerCharacter.position.x + dx * diagonalFactor;
       newZ = this.playerCharacter.position.z + dz * diagonalFactor;

      const halfWorldSize = config.WORLD_SIZE / 2;
      const characterMargin = config.CHARACTER_SPRITE_SIZE_2D / 2 || 5; 
      newX = Math.max(Math.min(newX, halfWorldSize - characterMargin), -halfWorldSize + characterMargin);
      newZ = Math.max(Math.min(newZ, halfWorldSize - characterMargin), -halfWorldSize + characterMargin);

      this.playerCharacter.position.x = newX;
      this.playerCharacter.position.z = newZ;
      this.playerCharacter.rotation.y = targetRotation; 

      this.room.updatePresence({
        x: newX,
        z: newZ,
        rotation: targetRotation 
      });

      this.world.followPlayer(this.playerCharacter);
    }
  }

  updatePlayerPositions(presence) {
    for (const clientId in presence) {
      const playerData = presence[clientId];

      if (!playerData.x || !playerData.z || !playerData.characterImage) continue; 

      if (this.world.playerCharacters[clientId]) {
        this.world.updatePlayerPosition(clientId, playerData);
      }
      else if (clientId !== this.playerId) {
        const { username } = this.room.peers[clientId] || { username: 'Unknown' };
        this.world.addPlayerCharacter(
          clientId,
          playerData.characterImage, 
          username
        );
        this.world.updatePlayerPosition(clientId, playerData);
      }
    }

    for (const clientId in this.world.playerCharacters) {
       if (!presence[clientId] && clientId !== this.playerId) {
         this.world.removePlayerCharacter(clientId);
       }
    }
  }

  updateWorldObjects(roomState) {
    if (roomState.objectPositions) {
      for (const objectId in roomState.objectPositions) {
        const objectData = roomState.objectPositions[objectId];
        
        if (objectData === null) {
          if (this.world.objectSprites[objectId]) {
            this.world.scene.remove(this.world.objectSprites[objectId]);
            delete this.world.objectSprites[objectId];
          }
          continue;
        }
        
      }
    }
  }

  handlePresenceUpdateRequest(updateRequest, fromClientId) {
    if (updateRequest.type === 'bump' && this.playerCharacter) {
      const direction = updateRequest.direction;
      const force = updateRequest.force || 5;
      
      const newPosition = {
        x: this.playerCharacter.position.x + direction.x * force,
        z: this.playerCharacter.position.z + direction.z * force
      };
      
      this.world.updatePlayerPosition(this.playerId, newPosition);
      
      this.room.updatePresence(newPosition);
    }
  }

  updatePlayerList() {
    this.playersContainer.innerHTML = '';
    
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