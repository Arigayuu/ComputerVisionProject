"use client"

// Image preprocessing utilities for BISINDO recognition
// Based on the training pipeline: resize to 224x224, normalize to [0,1]

const MODEL_INPUT_SIZE = 224

/**
 * Crop the center region of an image (square crop)
 */
export function centerCrop(
  imageData: ImageData,
  targetSize?: number
): ImageData {
  const { width, height, data } = imageData
  const size = targetSize || Math.min(width, height)
  
  const startX = Math.floor((width - size) / 2)
  const startY = Math.floor((height - size) / 2)
  
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext("2d")!
  
  // Create temporary canvas with original image
  const tempCanvas = document.createElement("canvas")
  tempCanvas.width = width
  tempCanvas.height = height
  const tempCtx = tempCanvas.getContext("2d")!
  tempCtx.putImageData(imageData, 0, 0)
  
  // Draw cropped region
  ctx.drawImage(tempCanvas, startX, startY, size, size, 0, 0, size, size)
  
  return ctx.getImageData(0, 0, size, size)
}

/**
 * Resize image to target dimensions
 */
export function resizeImage(
  imageData: ImageData,
  targetWidth: number,
  targetHeight: number
): ImageData {
  const canvas = document.createElement("canvas")
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext("2d")!
  
  // Create temporary canvas with original image
  const tempCanvas = document.createElement("canvas")
  tempCanvas.width = imageData.width
  tempCanvas.height = imageData.height
  const tempCtx = tempCanvas.getContext("2d")!
  tempCtx.putImageData(imageData, 0, 0)
  
  // Enable image smoothing for better resize quality
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  
  // Draw resized image
  ctx.drawImage(tempCanvas, 0, 0, targetWidth, targetHeight)
  
  return ctx.getImageData(0, 0, targetWidth, targetHeight)
}

/**
 * Apply preprocessing pipeline for model input
 * 1. Center crop to square
 * 2. Resize to 224x224
 */
export function preprocessForModel(imageData: ImageData): ImageData {
  // Step 1: Center crop to square
  const cropped = centerCrop(imageData)
  
  // Step 2: Resize to model input size
  const resized = resizeImage(cropped, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE)
  
  return resized
}

/**
 * Draw bounding box overlay on canvas
 */
export function drawDetectionOverlay(
  canvas: HTMLCanvasElement,
  label: string,
  confidence: number
): void {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  
  const padding = 20
  const boxWidth = canvas.width - padding * 2
  const boxHeight = canvas.height - padding * 2
  
  // Draw detection box
  ctx.strokeStyle = "#22c55e"
  ctx.lineWidth = 3
  ctx.strokeRect(padding, padding, boxWidth, boxHeight)
  
  // Draw label background
  const text = `${label} (${confidence.toFixed(1)}%)`
  ctx.font = "bold 16px sans-serif"
  const textMetrics = ctx.measureText(text)
  const textHeight = 24
  
  ctx.fillStyle = "#22c55e"
  ctx.fillRect(
    padding,
    padding - textHeight,
    textMetrics.width + 16,
    textHeight
  )
  
  // Draw label text
  ctx.fillStyle = "#ffffff"
  ctx.fillText(text, padding + 8, padding - 6)
}

/**
 * Convert ImageData to base64 data URL
 */
export function imageDataToDataURL(imageData: ImageData): string {
  const canvas = document.createElement("canvas")
  canvas.width = imageData.width
  canvas.height = imageData.height
  const ctx = canvas.getContext("2d")!
  ctx.putImageData(imageData, 0, 0)
  return canvas.toDataURL("image/png")
}

/**
 * Analyze image brightness (useful for detecting if hand is in frame)
 */
export function analyzeImageBrightness(imageData: ImageData): number {
  const { data } = imageData
  let totalBrightness = 0
  const pixelCount = data.length / 4
  
  for (let i = 0; i < data.length; i += 4) {
    // Calculate luminance
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    totalBrightness += (0.299 * r + 0.587 * g + 0.114 * b)
  }
  
  return totalBrightness / pixelCount / 255 // Normalized 0-1
}

/**
 * Simple motion detection between two frames
 */
export function detectMotion(
  currentFrame: ImageData,
  previousFrame: ImageData,
  threshold: number = 30
): number {
  if (currentFrame.width !== previousFrame.width || 
      currentFrame.height !== previousFrame.height) {
    return 0
  }
  
  const current = currentFrame.data
  const previous = previousFrame.data
  let changedPixels = 0
  const totalPixels = current.length / 4
  
  for (let i = 0; i < current.length; i += 4) {
    const rDiff = Math.abs(current[i] - previous[i])
    const gDiff = Math.abs(current[i + 1] - previous[i + 1])
    const bDiff = Math.abs(current[i + 2] - previous[i + 2])
    
    if (rDiff + gDiff + bDiff > threshold * 3) {
      changedPixels++
    }
  }
  
  return changedPixels / totalPixels // Motion ratio 0-1
}
