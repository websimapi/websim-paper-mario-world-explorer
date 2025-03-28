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
    return new Promise(async (resolve, reject) => {
      try {
        // Fetch the image data
        const response = await fetch(imageUrl);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const blob = await response.blob();
        
        // Create an object URL from the blob
        const objectURL = URL.createObjectURL(blob);

        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            // Use naturalWidth/Height to ensure we get the original dimensions
            canvas.width = img.naturalWidth; 
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);

            // Release the object URL once the image is drawn
            URL.revokeObjectURL(objectURL); 

            try {
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const data = imageData.data;
              // Tolerance: Higher value means more shades of white/near-white become transparent
              const tolerance = 40; 
              const threshold = 255 - tolerance;

              for (let i = 0; i < data.length; i += 4) {
                  const r = data[i];
                  const g = data[i + 1];
                  const b = data[i + 2];
                  
                  // If pixel is close to white, make it transparent
                  // Check if all RGB values are above the threshold
                  if (r > threshold && g > threshold && b > threshold) {
                      data[i + 3] = 0; // Set alpha to 0 (transparent)
                  }
              }
              
              // Put the modified data back onto the canvas
              ctx.putImageData(imageData, 0, 0);

              // Resolve with the data URL (PNG supports transparency)
              resolve(canvas.toDataURL('image/png'));
            } catch (canvasError) {
               console.error("Canvas manipulation error:", canvasError);
               // This might happen if the canvas is tainted despite using fetch/blob, 
               // though less likely. More likely an issue with getImageData/putImageData.
               reject('Failed to process image data on canvas.'); 
            }
        };
        img.onerror = (error) => {
            console.error("Error loading image blob onto Image element:", error);
             URL.revokeObjectURL(objectURL); // Clean up object URL on error too
            reject('Failed to load image data for processing.');
        };
        
        // Set the source to the object URL
        img.src = objectURL;

      } catch (fetchError) {
        console.error("Error fetching image:", fetchError);
        reject('Failed to fetch character image from the server.');
      }
    });
  }
}