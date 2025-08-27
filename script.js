const scene = document.getElementById("scene");
let initSceneWidth = null;
let initSceneHeight = null;

// Function to capture initial dimensions when image is loaded
function captureInitialDimensions() {
  if (!initSceneWidth || !initSceneHeight) {
    const rect = scene.getBoundingClientRect();
    initSceneWidth = rect.width;
    initSceneHeight = rect.height;
    console.log("Captured initial dimensions:", initSceneWidth, initSceneHeight);
  }
}

const imageContainer = document.getElementById("image-container");
const uploadedImage = document.getElementById("uploaded-image");
const handles = document.querySelectorAll(".resize-handle");
const previewArea = document.getElementById("preview-area");
const uploadPrompt = document.getElementById("upload-prompt");
const removeBtn = document.getElementById("remove-btn");

let isDragging = false;
let isResizing = false;
let startX, startY, startWidth, startHeight, startLeft, startTop;
let currentHandle = null;
let aspectRatio = null;

// --- NEW: Image Removal Toolbar ---
let removalToolbar = null; // Reference to the toolbar element

// Function to create the removal toolbar
function createRemovalToolbar() {
  if (removalToolbar) return; // Already exists

  removalToolbar = document.createElement('div');
  removalToolbar.id = 'image-removal-toolbar';
  removalToolbar.innerHTML = `
    <button id="remove-image-btn" title="Remove Image">&#128465;</button> <!-- Unicode Trash Can -->
  `;
  // --- MODIFIED: Remove initial hidden styles ---
  removalToolbar.style.cssText = `
    position: absolute;
    top: 6px; /* Position above the image */
    right: 6px; /* Position to the right of the image */
    z-index: 1000;
    background: #dc2626; /* Red background */
    border: 2px solid white;
    border-radius: 50%;
    width: 24px;
    height: 24px;
    display: flex;
    justify-content: center;
    align-items: center;
    box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    /* Removed initial opacity: 0 and transform */
    transition: opacity 0.2s ease-in-out, transform 0.2s ease-in-out; /* Keep transition */
    cursor: pointer;
  `;
  // --- END MODIFICATION ---

  const removeButton = removalToolbar.querySelector('#remove-image-btn');
  // ... (rest of button styling remains the same) ...
  removeButton.style.cssText = `
    background: none;
    border: none;
    color: white;
    font-size: 14px;
    cursor: pointer;
    padding: 0;
    margin: 0;
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    font-weight: bold;
  `;

  removeButton.addEventListener('click', (e) => {
    e.stopPropagation(); // Prevent triggering drag
    removeImage(); // Call your existing removeImage function
    // Note: No need to call hideRemovalToolbar anymore
  });

  // Append to image container
  imageContainer.appendChild(removalToolbar);
}

// Function to update toolbar position relative to the image container
// This might be needed if the toolbar needs to follow a specific edge during resize
function updateRemovalToolbarPosition() {
    // The CSS using 'position: absolute' within the imageContainer should handle basic positioning.
    // This function is here if you need more complex logic later.
}
// --- END: Image Removal Toolbar ---



// Create file input
const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.accept = 'image/*';
fileInput.style.display = 'none';
document.body.appendChild(fileInput);

fileInput.addEventListener('change', function() {
  if (this.files.length > 0) {
    handleFiles(this.files);
  }
});

// Upload trigger function
function triggerFileUpload() {
  fileInput.click();
}

// Handle drag & drop
['dragenter', 'dragover'].forEach(eventName => {
  previewArea.addEventListener(eventName, preventDefaults, false);
});

['dragleave', 'drop'].forEach(eventName => {
  previewArea.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

previewArea.addEventListener('drop', handleDrop, false);

function handleDrop(e) {
  const dt = e.dataTransfer;
  const files = dt.files;
  handleFiles(files);
}

function handleFiles(files) {
  const file = files[0];
  if (file && file.type.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = function(e) {
      uploadedImage.src = e.target.result;
      uploadedImage.onload = () => {
        // Hide upload prompt, show image container and remove button
        uploadPrompt.style.display = 'none';
        imageContainer.style.display = 'block';
        removeBtn.style.display = 'inline-block';
        
        // Calculate initial size and position
        const sceneRect = scene.getBoundingClientRect();
        const imgAspectRatio = uploadedImage.naturalWidth / uploadedImage.naturalHeight;
        
        let initialWidth, initialHeight;
        const maxWidth = sceneRect.width * 0.8;
        const maxHeight = sceneRect.height * 0.8;
        
        if (imgAspectRatio > 1) {
          // Landscape
          initialWidth = Math.min(uploadedImage.naturalWidth, maxWidth);
          initialHeight = initialWidth / imgAspectRatio;
        } else {
          // Portrait
          initialHeight = Math.min(uploadedImage.naturalHeight, maxHeight);
          initialWidth = initialHeight * imgAspectRatio;
        }
        
        // Position image in center
        imageContainer.style.width = `${initialWidth}px`;
        imageContainer.style.height = `${initialHeight}px`;
        imageContainer.style.left = '50%';
        imageContainer.style.top = '50%';
        imageContainer.style.transform = 'translate(-50%, -50%)';
        imageContainer.style.position = 'absolute';
        
        // Capture initial dimensions after first image load
        setTimeout(captureInitialDimensions, 100);

        // --- NEW: Initialize toolbar after image is loaded ---
        createRemovalToolbar(); // Ensure it's created
        // --- END: Initialize toolbar ---

      };
    };
    reader.readAsDataURL(file);
  }
}

// Remove image function
// Remove image function
function removeImage() {
  uploadedImage.src = '';
  imageContainer.style.display = 'none';
  uploadPrompt.style.display = 'block';
  removeBtn.style.display = 'none'; // This is the global button
  fileInput.value = ''; // Reset file input
}


// ==================== ENHANCED SCREEN CAPTURE WITH BETTER FOCUS MANAGEMENT ====================

class ScreenCaptureManager {
  constructor() {
    this.isCapturing = false;
    this.originalTitle = document.title;
  }

  async capture() {
    if (this.isCapturing) {
      throw new Error('Already capturing screen');
    }

    this.isCapturing = true;

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      });

      return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.srcObject = stream;
        
        video.addEventListener('loadedmetadata', () => {
          video.play();
          
          // Start visual indicators immediately
          this.startCaptureIndicators();
          
          setTimeout(() => {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            stream.getTracks().forEach(track => track.stop());
            video.remove();
            
            this.isCapturing = false;
            
            // Stop indicators and show completion
            this.showCaptureComplete();
            
            resolve(canvas.toDataURL('image/png'));
          }, 300);
        });

        video.addEventListener('error', (err) => {
          stream.getTracks().forEach(track => track.stop());
          video.remove();
          this.isCapturing = false;
          this.resetIndicators();
          reject(new Error('Failed to capture screen: ' + err.message));
        });
      });

    } catch (error) {
      this.isCapturing = false;
      this.resetIndicators();
      
      if (error.name === 'NotAllowedError') {
        throw new Error('Screen capture permission denied by user');
      } else if (error.name === 'NotFoundError') {
        throw new Error('No screen capture sources available');
      } else {
        throw new Error('Screen capture failed: ' + error.message);
      }
    }
  }

  startCaptureIndicators() {
    // Change page title to grab attention
    document.title = "📸 Capturing... - " + this.originalTitle;
    
    // Change favicon to indicate capture
    this.changeFavicon('📸');
    
    // Flash the page background
    document.body.style.animation = 'captureFlash 0.5s ease-in-out infinite';
    
    // Add the keyframe animation if it doesn't exist
    if (!document.getElementById('capture-animation-style')) {
      const style = document.createElement('style');
      style.id = 'capture-animation-style';
      style.textContent = `
        @keyframes captureFlash {
          0%, 100% { background-color: rgba(74, 0, 224, 0.1); }
          50% { background-color: rgba(74, 0, 224, 0.3); }
        }
        @keyframes returnNotification {
          0% { transform: translateY(-100px); opacity: 0; }
          10%, 90% { transform: translateY(0); opacity: 1; }
          100% { transform: translateY(-100px); opacity: 0; }
        }
        .return-notification {
          position: fixed;
          top: 20px;
          left: 50%;
          transform: translateX(-50%);
          background: linear-gradient(135deg, #4a00e0, #9b59b6);
          color: white;
          padding: 15px 25px;
          border-radius: 8px;
          font-size: 16px;
          font-weight: bold;
          z-index: 10001;
          box-shadow: 0 4px 20px rgba(74, 0, 224, 0.3);
          animation: returnNotification 4s ease-in-out;
        }
      `;
      document.head.appendChild(style);
    }
  }

  showCaptureComplete() {
    // Reset title and favicon
    document.title = "✅ Screenshot Ready! - " + this.originalTitle;
    this.changeFavicon('✅');
    
    // Stop the flash animation
    document.body.style.animation = '';
    
    // Show prominent notification
    const notification = document.createElement('div');
    notification.className = 'return-notification';
    notification.innerHTML = `
      <div>🎉 Screenshot captured successfully!</div>
      <div style="font-size: 14px; margin-top: 5px;">Ready to crop and edit</div>
    `;
    document.body.appendChild(notification);
    
    // Remove notification after animation
    setTimeout(() => {
      if (document.body.contains(notification)) {
        document.body.removeChild(notification);
      }
      // Reset title after notification
      document.title = this.originalTitle;
      this.changeFavicon('🖼️');
    }, 4000);

    // Try to trigger browser notification if permission granted
    this.showBrowserNotification();
    
    // Play notification sound
    this.playNotificationSound();
  }

  resetIndicators() {
    document.title = this.originalTitle;
    document.body.style.animation = '';
    this.changeFavicon('🖼️');
  }

  changeFavicon(emoji) {
    // Remove existing favicon
    const existingLink = document.querySelector('link[rel="icon"]');
    if (existingLink) {
      existingLink.remove();
    }

    // Create new favicon with emoji
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.font = '20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 16, 16);

    const link = document.createElement('link');
    link.type = 'image/png';
    link.rel = 'icon';
    link.href = canvas.toDataURL('image/png');
    document.head.appendChild(link);
  }

  async showBrowserNotification() {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('Screenshot Ready! 📸', {
          body: 'Click to return to the app and crop your screenshot',
          icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%234a00e0"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>',
          badge: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%234a00e0"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2z"/></svg>',
          tag: 'screenshot-ready',
          requireInteraction: true
        });
      } else if (Notification.permission === 'default') {
        // Request permission for future use
        await Notification.requestPermission();
      }
    }
  }

  playNotificationSound() {
    // Create a subtle notification sound
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(400, audioContext.currentTime + 0.2);
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
      console.log('Could not play notification sound:', error);
    }
  }

  
  showCropInterface(imageDataUrl) {
    // Enhanced crop interface with PWA awareness
    const cropOverlay = document.createElement('div');
    cropOverlay.id = 'crop-overlay';
    cropOverlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.95);
      z-index: 10000;
      display: flex;
      justify-content: center;
      align-items: center;
      flex-direction: column;
      backdrop-filter: blur(5px);
    `;

    // Enhanced header with PWA context
    const header = document.createElement('div');
    header.style.cssText = `
      color: #4a00e0;
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 10px;
      text-align: center;
      animation: pulse 2s ease-in-out infinite;
    `;
    header.innerHTML = this.isPWA ? '🎯 App Mode Active!' : '🎯 You\'re back!';
    
    if (!document.getElementById('pulse-animation')) {
      const style = document.createElement('style');
      style.id = 'pulse-animation';
      style.textContent = `
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.05); opacity: 1; }
        }
      `;
      document.head.appendChild(style);
    }

    cropOverlay.appendChild(header);

    // Create crop container
    const cropContainer = document.createElement('div');
    cropContainer.style.cssText = `
      position: relative;
      max-width: 90vw;
      max-height: 70vh;
      overflow: hidden;
      border: 3px solid #4a00e0;
      border-radius: 8px;
      box-shadow: 0 0 30px rgba(74, 0, 224, 0.5);
    `;

    // Display full image
    const img = document.createElement('img');
    img.src = imageDataUrl;
    img.style.cssText = `
      max-width: 100%;
      max-height: 100%;
      cursor: crosshair;
      display: block;
    `;

    // Add crop selection overlay
    const selection = document.createElement('div');
    selection.id = 'crop-selection';
    selection.style.cssText = `
      position: absolute;
      border: 2px dashed #4a00e0;
      background: rgba(74, 0, 224, 0.2);
      display: none;
      pointer-events: none;
      z-index: 10001;
    `;

    cropContainer.appendChild(img);
    cropContainer.appendChild(selection);
    cropOverlay.appendChild(cropContainer);

    // Enhanced instructions
    const instructions = document.createElement('div');
    instructions.style.cssText = `
      color: white;
      margin-top: 20px;
      font-size: 18px;
      text-align: center;
      background: rgba(74, 0, 224, 0.2);
      padding: 15px;
      border-radius: 8px;
      border: 1px solid #4a00e0;
      max-width: 90vw;
    `;
    instructions.innerHTML = `
      <div style="color: #4a00e0; font-weight: bold; margin-bottom: 8px;">📸 Screenshot Ready!</div>
      <div>Drag to select area • Press Enter to confirm</div>
      <div style="font-size: 14px; margin-top: 5px; opacity: 0.8;">${this.isPWA ? '📱 PWA Mode' : '🖥️ Browser Mode'}</div>
    `;
    cropOverlay.appendChild(instructions);

    // Enhanced controls
    const controls = document.createElement('div');
    controls.style.cssText = `
      margin-top: 25px;
      display: flex;
      gap: 15px;
      flex-wrap: wrap;
      justify-content: center;
    `;

    const cropBtn = document.createElement('button');
    cropBtn.innerHTML = '✅ Crop Selected Area';
    cropBtn.style.cssText = `
      padding: 15px 30px;
      background: linear-gradient(135deg, #4a00e0, #9b59b6);
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 16px;
      font-weight: bold;
      transition: all 0.3s ease;
      box-shadow: 0 4px 15px rgba(74, 0, 224, 0.3);
    `;

    const useFullBtn = document.createElement('button');
    useFullBtn.innerHTML = '📋 Use Full Image';
    useFullBtn.style.cssText = `
      padding: 15px 30px;
      background: linear-gradient(135deg, #2196F3, #00BCD4);
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 16px;
      font-weight: bold;
      transition: all 0.3s ease;
      box-shadow: 0 4px 15px rgba(33, 150, 243, 0.3);
    `;

    const cancelBtn = document.createElement('button');
    cancelBtn.innerHTML = '❌ Cancel';
    cancelBtn.style.cssText = `
      padding: 15px 30px;
      background: linear-gradient(135deg, #666, #999);
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 16px;
      font-weight: bold;
      transition: all 0.3s ease;
    `;

    // Add hover effects
    [cropBtn, useFullBtn, cancelBtn].forEach(btn => {
      btn.addEventListener('mouseenter', () => {
        btn.style.transform = 'translateY(-2px)';
        btn.style.boxShadow = btn.style.boxShadow.replace('15px', '20px');
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = 'translateY(0)';
        btn.style.boxShadow = btn.style.boxShadow.replace('20px', '15px');
      });
    });

    controls.appendChild(cropBtn);
    controls.appendChild(useFullBtn);
    controls.appendChild(cancelBtn);
    cropOverlay.appendChild(controls);

    document.body.appendChild(cropOverlay);

    // Auto-focus for keyboard users
    setTimeout(() => {
      cropBtn.focus();
    }, 300);

    // Cropping logic
    let isSelecting = false;
    let startX, startY;

    img.addEventListener('mousedown', (e) => {
      isSelecting = true;
      const rect = img.getBoundingClientRect();
      startX = e.clientX - rect.left;
      startY = e.clientY - rect.top;
      
      selection.style.left = startX + 'px';
      selection.style.top = startY + 'px';
      selection.style.width = '0px';
      selection.style.height = '0px';
      selection.style.display = 'block';
      e.preventDefault();
    });

    img.addEventListener('mousemove', (e) => {
      if (!isSelecting) return;
      
      const rect = img.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const currentY = e.clientY - rect.top;
      
      const width = currentX - startX;
      const height = currentY - startY;
      
      selection.style.width = Math.abs(width) + 'px';
      selection.style.height = Math.abs(height) + 'px';
      
      if (width < 0) {
        selection.style.left = currentX + 'px';
      }
      if (height < 0) {
        selection.style.top = currentY + 'px';
      }
      e.preventDefault();
    });

    img.addEventListener('mouseup', (e) => {
      isSelecting = false;
      e.preventDefault();
    });

    img.addEventListener('mouseleave', () => {
      isSelecting = false;
    });

    // Button handlers
    cropBtn.addEventListener('click', () => {
      if (selection.style.display !== 'none') {
        const rect = img.getBoundingClientRect();
        
        const scaleX = img.naturalWidth / rect.width;
        const scaleY = img.naturalHeight / rect.height;
        
        const cropX = (parseInt(selection.style.left) || 0) * scaleX;
        const cropY = (parseInt(selection.style.top) || 0) * scaleY;
        const cropWidth = (parseInt(selection.style.width) || 0) * scaleX;
        const cropHeight = (parseInt(selection.style.height) || 0) * scaleY;
        
        if (cropWidth < 10 || cropHeight < 10) {
          alert('Please select a larger area to crop');
          return;
        }
        
        const croppedCanvas = document.createElement('canvas');
        croppedCanvas.width = cropWidth;
        croppedCanvas.height = cropHeight;
        
        const ctx = croppedCanvas.getContext('2d');
        ctx.drawImage(
          img,
          cropX, cropY, cropWidth, cropHeight,
          0, 0, cropWidth, cropHeight
        );
        
        useScreenshot(croppedCanvas.toDataURL('image/png'));
        document.body.removeChild(cropOverlay);
      } else {
        alert('Please select an area to crop first, or click "Use Full Image"');
      }
    });

    useFullBtn.addEventListener('click', () => {
      useScreenshot(imageDataUrl);
      document.body.removeChild(cropOverlay);
    });

    cancelBtn.addEventListener('click', () => {
      document.body.removeChild(cropOverlay);
    });

    // Keyboard shortcuts
    const keyHandler = (e) => {
      if (e.key === 'Escape') {
        document.body.removeChild(cropOverlay);
        document.removeEventListener('keydown', keyHandler);
      } else if (e.key === 'Enter') {
        if (selection.style.display !== 'none') {
          cropBtn.click();
        } else {
          useFullBtn.click();
        }
      }
    };
    document.addEventListener('keydown', keyHandler);
  }
  

}

// Enhanced capture handler
async function captureScreenHandler() {
  // Request notification permission upfront
  if ('Notification' in window && Notification.permission === 'default') {
    await Notification.requestPermission();
  }

  try {
    const screenshotDataUrl = await screenCapture.capture();
    screenCapture.showCropInterface(screenshotDataUrl);
  } catch (error) {
    console.error('Screen capture failed:', error);
    alert(error.message || 'Failed to capture screen');
    screenCapture.resetIndicators();
  }
}

// Initialize screen capture manager
const screenCapture = new ScreenCaptureManager();



// Function to use captured screenshot
function useScreenshot(screenshotUrl) {
  uploadedImage.src = screenshotUrl;
  
  uploadedImage.onload = () => {
    // Hide upload prompt, show image container and remove button
    uploadPrompt.style.display = 'none';
    imageContainer.style.display = 'block';
    removeBtn.style.display = 'inline-block';
    
    // Calculate initial size and position
    const sceneRect = scene.getBoundingClientRect();
    const imgAspectRatio = uploadedImage.naturalWidth / uploadedImage.naturalHeight;
    
    let initialWidth, initialHeight;
    const maxWidth = sceneRect.width * 0.8;
    const maxHeight = sceneRect.height * 0.8;
    
    if (imgAspectRatio > 1) {
      // Landscape
      initialWidth = Math.min(uploadedImage.naturalWidth, maxWidth);
      initialHeight = initialWidth / imgAspectRatio;
    } else {
      // Portrait
      initialHeight = Math.min(uploadedImage.naturalHeight, maxHeight);
      initialWidth = initialHeight * imgAspectRatio;
    }
    
    // Position image in center
    imageContainer.style.width = `${initialWidth}px`;
    imageContainer.style.height = `${initialHeight}px`;
    imageContainer.style.left = '50%';
    imageContainer.style.top = '50%';
    imageContainer.style.transform = 'translate(-50%, -50%)';
    imageContainer.style.position = 'absolute';
    
    // Capture initial dimensions
    setTimeout(captureInitialDimensions, 100);
    // --- NEW: Initialize toolbar after screenshot is used ---
    createRemovalToolbar(); // Ensure it's created
    // --- END: Initialize toolbar ---
  };
}

// Screen capture handler
async function captureScreenHandler() {
  try {
    const screenshotDataUrl = await screenCapture.capture();
    screenCapture.showCropInterface(screenshotDataUrl);
  } catch (error) {
    console.error('Screen capture failed:', error);
    alert(error.message || 'Failed to capture screen');
  }
}

// Add screen capture button to UI
function addScreenCaptureButton() {
  const captureBtn = document.createElement('button');
  captureBtn.className = 'upload-btn';
  captureBtn.textContent = '🖥️ Capture Screen';
  captureBtn.style.marginLeft = '10px';
  captureBtn.onclick = captureScreenHandler;
  
  document.querySelector('.upload-controls').insertBefore(captureBtn, document.querySelector('.remove-btn'));
}

// Add the button when page loads
window.addEventListener('load', addScreenCaptureButton);

// Drag & Resize Logic (SAME AS BEFORE - NO CHANGES NEEDED)
imageContainer.addEventListener('mousedown', startDrag);
handles.forEach(handle => handle.addEventListener('mousedown', startResize));



// Drag & Resize Logic (MODIFIED TO INCLUDE TOOLBAR LOGIC)
function startDrag(e) {
  if (e.target.classList.contains('resize-handle')) return;
  isDragging = true;
  const rect = imageContainer.getBoundingClientRect();
  const sceneRect = scene.getBoundingClientRect();
  startX = e.clientX;
  startY = e.clientY;
  startLeft = rect.left - sceneRect.left;
  startTop = rect.top - sceneRect.top;
  imageContainer.style.cursor = 'grabbing';
  e.preventDefault();
}



function startResize(e) {
  isResizing = true;
  currentHandle = e.target;
  const rect = imageContainer.getBoundingClientRect();
  const sceneRect = scene.getBoundingClientRect();
  startX = e.clientX;
  startY = e.clientY;
  startWidth = rect.width;
  startHeight = rect.height;
  startLeft = rect.left - sceneRect.left;
  startTop = rect.top - sceneRect.top;
  // Store aspect ratio for proportional resizing
  aspectRatio = startWidth / startHeight;
  document.body.style.cursor = 'nwse-resize';
  e.preventDefault();
  e.stopPropagation();
}



document.addEventListener('mousemove', move);
document.addEventListener('mouseup', stop);

function move(e) {
  if (isDragging) {
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    
    imageContainer.style.left = `${startLeft + dx}px`;
    imageContainer.style.top = `${startTop + dy}px`;
    imageContainer.style.transform = 'none';
    
  } else if (isResizing) {
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    let newWidth = startWidth;
    let newHeight = startHeight;
    let newLeft = startLeft;
    let newTop = startTop;

    if (currentHandle.classList.contains('bottom-right')) {
      // Maintain aspect ratio
      if (Math.abs(dx) > Math.abs(dy)) {
        newWidth = startWidth + dx;
        newHeight = newWidth / aspectRatio;
      } else {
        newHeight = startHeight + dy;
        newWidth = newHeight * aspectRatio;
      }
    } else if (currentHandle.classList.contains('top-left')) {
      if (Math.abs(dx) > Math.abs(dy)) {
        newWidth = startWidth - dx;
        newHeight = newWidth / aspectRatio;
        newLeft = startLeft + dx;
        newTop = startTop + (startHeight - newHeight);
      } else {
        newHeight = startHeight - dy;
        newWidth = newHeight * aspectRatio;
        newLeft = startLeft + (startWidth - newWidth);
        newTop = startTop + dy;
      }
    } else if (currentHandle.classList.contains('top-right')) {
      if (Math.abs(dx) > Math.abs(dy)) {
        newWidth = startWidth + dx;
        newHeight = newWidth / aspectRatio;
        newTop = startTop + (startHeight - newHeight);
      } else {
        newHeight = startHeight - dy;
        newWidth = newHeight * aspectRatio;
        newTop = startTop + dy;
      }
    } else if (currentHandle.classList.contains('bottom-left')) {
      if (Math.abs(dx) > Math.abs(dy)) {
        newWidth = startWidth - dx;
        newHeight = newWidth / aspectRatio;
        newLeft = startLeft + dx;
      } else {
        newHeight = startHeight + dy;
        newWidth = newHeight * aspectRatio;
        newLeft = startLeft + (startWidth - newWidth);
      }
    }

    // Min size constraints
    if (newWidth < 50) {
      newWidth = 50;
      newHeight = newWidth / aspectRatio;
    }
    if (newHeight < 50) {
      newHeight = 50;
      newWidth = newHeight * aspectRatio;
    }

    imageContainer.style.width = `${newWidth}px`;
    imageContainer.style.height = `${newHeight}px`;
    imageContainer.style.left = `${newLeft}px`;
    imageContainer.style.top = `${newTop}px`;
    imageContainer.style.transform = 'none';
  }
}



function stop() {
  isDragging = false;
  isResizing = false;
  imageContainer.style.cursor = 'move';
  document.body.style.cursor = 'default';
  currentHandle = null;
}


// FIXED Ratio Controls - Now uses initial dimensions
document.querySelectorAll('.btn[data-ratio]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.btn[data-ratio]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    const ratio = btn.dataset.ratio;
    applyRatio(ratio);
  });
});

function applyRatio(ratio) {
  if (!imageContainer.style.display || imageContainer.style.display === 'none') return;
  
  // Ensure we have initial dimensions
  if (!initSceneWidth || !initSceneHeight) {
    captureInitialDimensions();
  }
  
  let newWidth, newHeight;
  
  switch (ratio) {
    case '4:3':
      newWidth = initSceneWidth;
      newHeight = newWidth * (3/4);
      break;
    case '3:2':
      newWidth = initSceneWidth;
      newHeight = newWidth * (2/3);
      break;
    case '16:9':
      newWidth = initSceneWidth;
      newHeight = newWidth * (9/16);
      break;
    case '1:1':
      const minDim = Math.min(initSceneWidth, initSceneHeight);
      newWidth = newHeight = minDim;
      break;
    case '3:4':
      newHeight = initSceneHeight;
      newWidth = newHeight * (3/4);
      break;
    default: // auto
      // Reset to initial dimensions
      newWidth = initSceneWidth;
      newHeight = initSceneHeight;
      break;
  }
  
  // Boundary checking
  const containerRect = scene.parentElement.getBoundingClientRect();
  const maxWidth = containerRect.width * 0.9;
  const maxHeight = containerRect.height * 0.9;
  
  if (newWidth > maxWidth) {
    newWidth = maxWidth;
    newHeight = (ratio === '1:1') ? maxWidth : newWidth * (newHeight/initSceneWidth * (initSceneHeight/initSceneWidth));
  }
  
  if (newHeight > maxHeight) {
    newHeight = maxHeight;
    newWidth = (ratio === '1:1') ? maxHeight : newHeight * (newWidth/initSceneHeight * (initSceneWidth/initSceneHeight));
  }
  
  scene.style.width = `${newWidth}px`;
  scene.style.height = `${newHeight}px`;
}

// Rest of the code remains the same...
// [COLOR CONTROLS, BACKGROUND CONTROLS, GRADIENT CONTROLS, EXPORT FUNCTIONS, PRESET FUNCTIONS]
// ... (no changes needed for these sections)

// Color Controls - FIXED VERSION
// Dynamic Color Picker Controls - AUTO-APPLY ON CHANGE
document.addEventListener('DOMContentLoaded', () => {
  const colorPicker = document.getElementById('color-picker');
  const colorValue = document.getElementById('color-value');
  
  if (colorPicker) {
    // Set initial color
    colorPicker.value = '#ffffff';
    if (colorValue) {
      colorValue.textContent = '#ffffff';
    }
    
    // Auto-apply color on change
    colorPicker.addEventListener('input', function() {
      const selectedColor = this.value;
      
      // Update color value display
      if (colorValue) {
        colorValue.textContent = selectedColor;
      }
      
      // Clear all background styles first
      scene.style.background = '';
      scene.style.backgroundImage = '';
      scene.style.backgroundColor = '';
      
      // Apply the selected color immediately
      scene.style.backgroundColor = selectedColor;
      
      // Update UI to show this is selected
      document.querySelectorAll('.img-bg-option').forEach(b => b.classList.remove('selected'));
      document.querySelectorAll('.gradient-option').forEach(b => b.classList.remove('selected'));
    });
    
    // Also apply on change event (for better browser support)
    colorPicker.addEventListener('change', function() {
      const selectedColor = this.value;
      
      // Update color value display
      if (colorValue) {
        colorValue.textContent = selectedColor;
      }
      
      // Clear all background styles first
      scene.style.background = '';
      scene.style.backgroundImage = '';
      scene.style.backgroundColor = '';
      
      // Apply the selected color
      scene.style.backgroundColor = selectedColor;
      
      // Update UI to show this is selected
      document.querySelectorAll('.img-bg-option').forEach(b => b.classList.remove('selected'));
      document.querySelectorAll('.gradient-option').forEach(b => b.classList.remove('selected'));
    });
  }
});

// Image Background Controls - FIXED VERSION
document.querySelectorAll('.img-bg-option').forEach(el => {
  el.addEventListener('click', () => {
    document.querySelectorAll('.color-option').forEach(b => b.classList.remove('selected'));
    document.querySelectorAll('.img-bg-option').forEach(b => b.classList.remove('selected'));
    document.querySelectorAll('.gradient-option').forEach(b => b.classList.remove('selected'));
    
    el.classList.add('selected');
    
    // Clear all background styles first
    scene.style.background = '';
    scene.style.backgroundImage = '';
    scene.style.backgroundColor = '';
    
    // Apply the image
    const bgUrl = el.dataset.bgUrl.trim();
    scene.style.backgroundImage = `url(${bgUrl})`;
    scene.style.backgroundSize = 'cover';
    scene.style.backgroundPosition = 'center';
  });
});

// Gradient Controls - FIXED VERSION
document.querySelectorAll('.gradient-option').forEach(el => {
  el.addEventListener('click', () => {
    document.querySelectorAll('.color-option').forEach(b => b.classList.remove('selected'));
    document.querySelectorAll('.img-bg-option').forEach(b => b.classList.remove('selected'));
    document.querySelectorAll('.gradient-option').forEach(b => b.classList.remove('selected'));
    
    el.classList.add('selected');
    
    // Clear all background styles first
    scene.style.background = '';
    scene.style.backgroundImage = '';
    scene.style.backgroundColor = '';
    
    // Apply the gradient
    const gradient = createGradient(el.dataset.gradient);
    scene.style.background = gradient;
  });
});

function createGradient(type) {
  switch (type) {
    case "purple-blue":
      return "linear-gradient(135deg, #9b59b6, #3498db)";
    case "pink-purple":
      return "linear-gradient(135deg, #e91e63, #9c27b0)";
    case "orange-yellow":
      return "linear-gradient(135deg, #ff9800, #ffeb3b)";
    case "blue-teal":
      return "linear-gradient(135deg, #2196F3, #009688)";
    default:
      return "linear-gradient(135deg, #667eea, #764ba2)";
  }
}

// Export Functions
function exportAsPNG() {
  if (imageContainer.style.display === 'none') {
    alert('Please upload an image first!');
    return;
  }

  // Hide resize handles during export
  handles.forEach(handle => handle.style.display = 'none');
  imageContainer.style.border = 'none';

  html2canvas(scene, {
    scale: 2,
    backgroundColor: null,
    useCORS: true,
    allowTaint: true,
    logging: false
  }).then(canvas => {
    // Restore resize handles
    handles.forEach(handle => handle.style.display = 'block');
    imageContainer.style.border = '2px dashed #4a00e0';

    const link = document.createElement('a');
    link.download = `beautified-screenshot-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  }).catch(error => {
    console.error('Export failed:', error);
    alert('Export failed. Please try again.');
    
    // Restore resize handles
    handles.forEach(handle => handle.style.display = 'block');
    imageContainer.style.border = '2px dashed #4a00e0';
  });
}

function copyToClipboard() {
  if (imageContainer.style.display === 'none') {
    alert('Please upload an image first!');
    return;
  }

  // Hide resize handles during copy
  handles.forEach(handle => handle.style.display = 'none');
  imageContainer.style.border = 'none';

  html2canvas(scene, {
    scale: 2,
    backgroundColor: null,
    useCORS: true,
    allowTaint: true,
    logging: false
  }).then(canvas => {
    canvas.toBlob(blob => {
      if (navigator.clipboard && window.ClipboardItem) {
        const item = new ClipboardItem({ "image/png": blob });
        navigator.clipboard.write([item]).then(() => {
          alert('✅ Image copied to clipboard!');
        }).catch(err => {
          console.error('Clipboard copy failed:', err);
          fallbackCopy(canvas);
        });
      } else {
        fallbackCopy(canvas);
      }
      
      // Restore resize handles
      handles.forEach(handle => handle.style.display = 'block');
      imageContainer.style.border = '2px dashed #4a00e0';
    });
  }).catch(error => {
    console.error('Copy failed:', error);
    alert('Copy failed. Please try again.');
    
    // Restore resize handles
    handles.forEach(handle => handle.style.display = 'block');
    imageContainer.style.border = '2px dashed #4a00e0';
  });
}

function fallbackCopy(canvas) {
  // Fallback: create a temporary link for download
  const link = document.createElement('a');
  link.download = `screenshot-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png', 1.0);
  alert('Clipboard not supported. Image will be downloaded instead.');
  link.click();
}

// Preset Functions
// Preset Functions - UPDATED FOR DYNAMIC COLOR PICKER
function savePreset() {
  const name = document.querySelector('.preset-name').value.trim();
  if (!name) {
    alert('Please enter a preset name!');
    return;
  }

  const presetData = {
    backgroundColor: scene.style.backgroundColor,
    backgroundImage: scene.style.backgroundImage,
    background: scene.style.background,
    ratio: document.querySelector('.btn[data-ratio].active')?.dataset.ratio || 'auto',
    timestamp: Date.now()
  };

  try {
    const savedPresets = JSON.parse(localStorage.getItem('screenshot-presets') || '{}');
    savedPresets[name] = presetData;
    localStorage.setItem('screenshot-presets', JSON.stringify(savedPresets));
    alert(`✅ Preset "${name}" saved successfully!`);
  } catch (error) {
    console.error('Failed to save preset:', error);
    alert('Failed to save preset. Please try again.');
  }
}

function loadPreset() {
  const name = document.querySelector('.preset-name').value.trim();
  if (!name) {
    alert('Please enter a preset name to load!');
    return;
  }

  try {
    const savedPresets = JSON.parse(localStorage.getItem('screenshot-presets') || '{}');
    const preset = savedPresets[name];
    
    if (!preset) {
      alert(`Preset "${name}" not found!`);
      return;
    }

    // Apply preset styles
    if (preset.backgroundColor) {
      scene.style.backgroundColor = preset.backgroundColor;
      scene.style.backgroundImage = 'none';
      scene.style.background = '';
      
      // Update color picker to match
      const colorPicker = document.getElementById('color-picker');
      const colorValue = document.getElementById('color-value');
      if (colorPicker) {
        // Convert rgb() to hex if needed
        let color = preset.backgroundColor;
        if (color.startsWith('rgb')) {
          color = rgbToHex(color);
        }
        colorPicker.value = color;
        if (colorValue) {
          colorValue.textContent = color;
        }
      }
    } else if (preset.backgroundImage && preset.backgroundImage !== 'none') {
      scene.style.backgroundImage = preset.backgroundImage;
      scene.style.backgroundSize = 'cover';
      scene.style.backgroundPosition = 'center';
      scene.style.backgroundColor = '';
      scene.style.background = '';
      
      // Reset color picker
      const colorPicker = document.getElementById('color-picker');
      if (colorPicker) {
        colorPicker.value = '#ffffff';
        const colorValue = document.getElementById('color-value');
        if (colorValue) {
          colorValue.textContent = '#ffffff';
        }
      }
    } else if (preset.background) {
      scene.style.background = preset.background;
      scene.style.backgroundImage = 'none';
      scene.style.backgroundColor = '';
      
      // Reset color picker
      const colorPicker = document.getElementById('color-picker');
      if (colorPicker) {
        colorPicker.value = '#ffffff';
        const colorValue = document.getElementById('color-value');
        if (colorValue) {
          colorValue.textContent = '#ffffff';
        }
      }
    }

    // Apply ratio
    document.querySelectorAll('.btn[data-ratio]').forEach(btn => {
      btn.classList.remove('active');
      if (btn.dataset.ratio === preset.ratio) {
        btn.classList.add('active');
      }
    });

    // Clear other selections
    document.querySelectorAll('.img-bg-option, .gradient-option').forEach(el => {
      el.classList.remove('selected');
    });

    alert(`✅ Preset "${name}" loaded successfully!`);
  } catch (error) {
    console.error('Failed to load preset:', error);
    alert('Failed to load preset. Please try again.');
  }
}

// Helper function to convert rgb to hex
function rgbToHex(rgb) {
  if (!rgb.startsWith('rgb')) return rgb;
  
  const rgbValues = rgb.match(/\d+/g);
  if (!rgbValues || rgbValues.length < 3) return rgb;
  
  const r = parseInt(rgbValues[0]).toString(16).padStart(2, '0');
  const g = parseInt(rgbValues[1]).toString(16).padStart(2, '0');
  const b = parseInt(rgbValues[2]).toString(16).padStart(2, '0');
  
  return `#${r}${g}${b}`;
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey) {
    switch (e.key) {
      case 'c':
        e.preventDefault();
        copyToClipboard();
        break;
      case 's':
        e.preventDefault();
        exportAsPNG();
        break;
      case 'o':
        e.preventDefault();
        triggerFileUpload();
        break;
    }
  }
  
  // Delete key to remove image
  if (e.key === 'Delete' && imageContainer.style.display !== 'none') {
    removeImage();
  }
});

// Initialize on page load
window.addEventListener('load', () => {
  // Set initial selections
  document.querySelector('.btn[data-ratio="auto"]').classList.add('active');
  document.querySelector('.color-option[data-color="white"]').classList.add('selected');
  
  console.log('Screenshot Beautifier loaded successfully!');
  console.log('Keyboard shortcuts:');
  console.log('- Ctrl/Cmd + C: Copy to clipboard');
  console.log('- Ctrl/Cmd + S: Export as PNG');
  console.log('- Ctrl/Cmd + O: Upload image');
  console.log('- Delete: Remove image');
});

// --- PLUGIN SYSTEM (Basic) ---

// 1. Registry for available plugins
// Maps user-friendly name/UI label to { className, description, variants? }
const availablePlugins = {
  "Simple Glow": {
    className: "plugin-simple-glow",
    description: "Adds a customizable glowing effect.",
    // Optional: Define variants if you want easy switching
    variants: {
      "Purple": "", // Default, no extra class needed
      "Blue": "blue-glow",
      "Green": "green-glow",
      "Red": "red-glow"
    }
  },
  // --- NEW: Add the Skew Plugin Entry ---
  "Basic Skew": {
    className: "effect-skew-basic", // This matches the CSS class name
    description: "Applies a basic skew transformation to the image."
    // No variants defined for this simple version yet
    // variants: { ... }
  },
  // --- END: Add the Skew Plugin Entry ---
  // Add more plugins here in the future:
  // "Neon Border": { className: "plugin-neon-border", ... },
  // "3D Float": { className: "plugin-3d-float", ... }
};

// ... rest of the plugin system code ...



// Error handling for missing html2canvas
if (typeof html2canvas === 'undefined') {
  console.error('html2canvas library not loaded!');
  document.querySelectorAll('.export-btn, .copy-btn').forEach(btn => {
    btn.disabled = true;
    btn.textContent = 'Library Error';
  });
}