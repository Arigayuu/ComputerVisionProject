"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import {
  loadModel,
  isModelLoaded,
  predict,
  simulatePrediction,
  disposeModel,
  type PredictionResult,
} from "@/lib/bisindo-model"

interface UseBisindoRecognizerReturn {
  isModelLoaded: boolean
  isModelLoading: boolean
  isDemoMode: boolean
  isProcessing: boolean
  currentPrediction: PredictionResult | null
  predictionHistory: PredictionResult[]
  processFrame: (imageData: ImageData) => Promise<void>
  clearHistory: () => void
  addToWord: (prediction: PredictionResult) => void
  formedWord: string
  clearWord: () => void
}

// Minimum confidence threshold for accepting predictions
const MIN_CONFIDENCE_THRESHOLD = 50

// Stability check: require same prediction multiple times
const STABILITY_COUNT = 2

export function useBisindoRecognizer(): UseBisindoRecognizerReturn {
  const [modelLoaded, setModelLoaded] = useState(false)
  const [isModelLoading, setIsModelLoading] = useState(true)
  const [isDemoMode, setIsDemoMode] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [currentPrediction, setCurrentPrediction] = useState<PredictionResult | null>(null)
  const [predictionHistory, setPredictionHistory] = useState<PredictionResult[]>([])
  const [formedWord, setFormedWord] = useState("")
  
  // For stability checking
  const lastPredictionsRef = useRef<string[]>([])
  const stableCountRef = useRef(0)

  // Load model on mount
  useEffect(() => {
    async function initModel() {
      setIsModelLoading(true)
      const loaded = await loadModel()
      setModelLoaded(loaded)
      setIsDemoMode(!loaded)
      setIsModelLoading(false)
    }
    
    initModel()
    
    return () => {
      disposeModel()
    }
  }, [])

  const processFrame = useCallback(async (imageData: ImageData) => {
    if (isProcessing) return
    
    setIsProcessing(true)
    
    try {
      let result: PredictionResult | null = null
      
      if (modelLoaded && isModelLoaded()) {
        // Use actual model prediction
        result = await predict(imageData)
      } else {
        // Demo mode: simulate prediction
        result = simulatePrediction()
      }
      
      if (result && result.confidence >= MIN_CONFIDENCE_THRESHOLD) {
        // Check stability
        lastPredictionsRef.current.push(result.label)
        if (lastPredictionsRef.current.length > STABILITY_COUNT) {
          lastPredictionsRef.current.shift()
        }
        
        // Check if predictions are stable
        const isStable = lastPredictionsRef.current.length === STABILITY_COUNT &&
          lastPredictionsRef.current.every(p => p === result!.label)
        
        if (isStable) {
          setCurrentPrediction(result)
          stableCountRef.current++
        }
      }
    } catch (error) {
      console.error("Frame processing error:", error)
    } finally {
      setIsProcessing(false)
    }
  }, [isProcessing, modelLoaded])

  const addToWord = useCallback((prediction: PredictionResult) => {
    setPredictionHistory(prev => [...prev, prediction])
    setFormedWord(prev => prev + prediction.label)
  }, [])

  const clearHistory = useCallback(() => {
    setPredictionHistory([])
    lastPredictionsRef.current = []
    stableCountRef.current = 0
  }, [])

  const clearWord = useCallback(() => {
    setFormedWord("")
    clearHistory()
  }, [clearHistory])

  return {
    isModelLoaded: modelLoaded,
    isModelLoading,
    isDemoMode,
    isProcessing,
    currentPrediction,
    predictionHistory,
    processFrame,
    clearHistory,
    addToWord,
    formedWord,
    clearWord,
  }
}
