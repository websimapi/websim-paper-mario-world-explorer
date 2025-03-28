import { config } from './config.js';

export class CharacterManager {
  constructor() {
    this.characterPrompt = document.getElementById('character-prompt');
    this.generateBtn = document.getElementById('generate-character');
    this.characterPreview = document.getElementById('character-preview');
    this.confirmBtn = document.getElementById('confirm-character');
    this.loadingIndicator = document.getElementById('loading-indicator');
    this.characterCreator = document.getElementById('character-creator');
    
    this.characterImage = null;
    this.characterTexture = null;
    
    this.setupEventListeners();
  }
  
  setupEventListeners() {
    this.generateBtn.addEventListener('click', () => this.generateCharacter());
    this.confirmBtn.addEventListener('click', () => this.confirmCharacter());
  }
  
  showCreator() {
    this.characterCreator.classList.remove('hidden');
  }
  
  hideCreator() {
    this.characterCreator.classList.add('hidden');
  }
  
  async generateCharacter() {
    const prompt = this.characterPrompt.value.trim();
    if (!prompt) {
      alert('Please describe your character!');
      return;
    }
    
    // Show loading indicator
    this.loadingIndicator.classList.remove('hidden');
    this.characterPreview.classList.add('hidden');
    this.confirmBtn.classList.add('hidden');
    
    try {
      // Generate character with white background for easier extraction
      const enhancedPrompt = `${prompt}, paper mario style, flat 2D, white background, clear edges, cartoon character`;
      
      const result = await websim.imageGen({
        prompt: enhancedPrompt,
        aspect_ratio: "1:1"
      });
      
      // Show the preview
      this.characterImage = result.url;
      this.characterPreview.src = this.characterImage;
      this.characterPreview.classList.remove('hidden');
      this.confirmBtn.classList.remove('hidden');
    } catch (error) {
      console.error('Error generating character:', error);
      alert('Failed to generate character. Please try again.');
    } finally {
      this.loadingIndicator.classList.add('hidden');
    }
  }
  
  confirmCharacter() {
    if (!this.characterImage) {
      alert('Please generate a character first!');
      return;
    }
    
    // Create a texture from the character image
    this.createCharacterSprite(this.characterImage);
    
    // Hide the character creator
    this.hideCreator();
    
    // Dispatch event to notify the game that character is ready
    const event = new CustomEvent('character-ready', { 
      detail: { image: this.characterImage } 
    });
    window.dispatchEvent(event);
  }
  
  createCharacterSprite(imageUrl) {
    // The actual sprite creation will be handled in the World class
    // where Three.js is available
    return imageUrl;
  }
}

