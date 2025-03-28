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
    this.characterDataUrl = null; // Store the data URL with transparency
    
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
      // Keep the prompt simple, background removal will be done client-side
      const simplePrompt = `${prompt}, paper mario style, flat 2D, cartoon character, full body shot`;
      // Adding white background hint might still help the model
      const enhancedPrompt = `${simplePrompt}, white background`;

      // Reset data URL
      this.characterDataUrl = null;

      const result = await websim.imageGen({
        prompt: enhancedPrompt,
        aspect_ratio: "1:1"
      });

      // Show the preview (still shows original image)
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
  
  async confirmCharacter() {
    if (!this.characterImage) {
      alert('Please generate a character first!');
      return;
    }

    // Show loading indicator while processing image
    this.loadingIndicator.classList.remove('hidden');
    this.confirmBtn.disabled = true; // Disable button during processing

    try {
      // Create a texture with transparent background from the character image
      this.characterDataUrl = await this.createCharacterSprite(this.characterImage);

      // Hide the character creator
      this.hideCreator();

      // Dispatch event to notify the game that character is ready
      const event = new CustomEvent('character-ready', {
        detail: { image: this.characterDataUrl } // Send the processed data URL
      });
      window.dispatchEvent(event);

    } catch (error) {
       console.error("Error processing character image:", error);
       alert("Failed to process character image. Please try generating again.");
    } finally {
      // Hide loading indicator and re-enable button
      this.loadingIndicator.classList.add('hidden');
      this.confirmBtn.disabled = false;
    }
  }

  createCharacterSprite(imageUrl) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous'; // Needed for loading external images onto canvas
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);

            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;
            const tolerance = 30; // How close to white (255) to tolerate before making transparent
            const threshold = 255 - tolerance;

            for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                // If pixel is close to white, make it transparent
                if (r > threshold && g > threshold && b > threshold) {
                    data[i + 3] = 0; // Set alpha to 0 (transparent)
                }
            }

            // Put the modified data back onto the canvas
            ctx.putImageData(imageData, 0, 0);

            // Resolve with the data URL (PNG supports transparency)
            resolve(canvas.toDataURL('image/png'));
        };
        img.onerror = (error) => {
            console.error("Error loading image for processing:", error);
            reject('Failed to load image for background removal.');
        };
        // Add cache-busting query param if needed, but usually CORS is the main issue
        img.src = imageUrl;
    });
  }
}