"use client"

import * as tf from "@tensorflow/tfjs"

// BISINDO alphabet labels (A-Z)
export const BISINDO_LABELS = [
  "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
  "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T",
  "U", "V", "W", "X", "Y", "Z"
] as const

export type BisindoLabel = typeof BISINDO_LABELS[number]

export interface PredictionResult {
  label: BisindoLabel
  confidence: number
  allPredictions: { label: BisindoLabel; confidence: number }[]
}

// Model configuration based on project documentation
const MODEL_INPUT_SIZE = 224
const MODEL_PATH = "/model/model.json" // TensorFlow.js model path

let model: tf.LayersModel | null = null
let isLoading = false

export async function loadModel(): Promise<boolean> {
  if (model) return true
  if (isLoading) return false
  
  try {
    isLoading = true
    
    // Check if model files exist
    const response = await fetch(MODEL_PATH, { method: "HEAD" })
    if (!response.ok) {
      console.warn("Model not found at", MODEL_PATH)
      console.info("To use your trained model:")
      console.info("1. Convert your .keras model to TensorFlow.js format:")
      console.info("   tensorflowjs_converter --input_format=keras model_bisindo_final.keras ./public/model")
      console.info("2. Place the generated model.json and weight files in /public/model/")
      return false
    }
    
    model = await tf.loadLayersModel(MODEL_PATH)
    console.info("BISINDO model loaded successfully")
    return true
  } catch (error) {
    console.warn("Failed to load model:", error)
    return false
  } finally {
    isLoading = false
  }
}

export function isModelLoaded(): boolean {
  return model !== null
}

// Preprocess image for MobileNetV2 model
export function preprocessImage(imageData: ImageData): tf.Tensor4D {
  return tf.tidy(() => {
    // Convert ImageData to tensor
    const tensor = tf.browser.fromPixels(imageData)
    
    // Resize to model input size (224x224)
    const resized = tf.image.resizeBilinear(tensor, [MODEL_INPUT_SIZE, MODEL_INPUT_SIZE])
    
    // Normalize pixel values to [0, 1] range (as used in training)
    const normalized = resized.div(255.0)
    
    // Add batch dimension
    const batched = normalized.expandDims(0)
    
    return batched as tf.Tensor4D
  })
}

export async function predict(imageData: ImageData): Promise<PredictionResult | null> {
  if (!model) {
    console.warn("Model not loaded")
    return null
  }
  
  try {
    const inputTensor = preprocessImage(imageData)
    
    // Run inference
    const predictions = model.predict(inputTensor) as tf.Tensor
    const probabilities = await predictions.data()
    
    // Clean up tensors
    inputTensor.dispose()
    predictions.dispose()
    
    // Get all predictions with confidence
    const allPredictions = BISINDO_LABELS.map((label, index) => ({
      label,
      confidence: probabilities[index] * 100,
    })).sort((a, b) => b.confidence - a.confidence)
    
    // Get top prediction
    const topPrediction = allPredictions[0]
    
    return {
      label: topPrediction.label,
      confidence: topPrediction.confidence,
      allPredictions,
    }
  } catch (error) {
    console.error("Prediction error:", error)
    return null
  }
}

// Demo mode: Generate simulated predictions when model is not available
export function simulatePrediction(): PredictionResult {
  const randomIndex = Math.floor(Math.random() * BISINDO_LABELS.length)
  const mainConfidence = 70 + Math.random() * 25 // 70-95%
  
  const allPredictions = BISINDO_LABELS.map((label, index) => ({
    label,
    confidence: index === randomIndex 
      ? mainConfidence 
      : Math.random() * (100 - mainConfidence) / (BISINDO_LABELS.length - 1),
  })).sort((a, b) => b.confidence - a.confidence)
  
  return {
    label: BISINDO_LABELS[randomIndex],
    confidence: mainConfidence,
    allPredictions,
  }
}

export function disposeModel(): void {
  if (model) {
    model.dispose()
    model = null
  }
}
