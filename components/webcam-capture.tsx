"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { Camera, CameraOff, AlertCircle, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useWebcam } from "@/hooks/use-webcam"
import { cn } from "@/lib/utils"

interface ROIConfig {
  x: number
  y: number
  width: number
  height: number
}

interface WebcamCaptureProps {
  onFrame?: (imageData: ImageData) => void
  onROIFrame?: (imageData: ImageData) => void
  isProcessing?: boolean
  captureInterval?: number
  className?: string
  showROI?: boolean
}

export function WebcamCapture({
  onFrame,
  onROIFrame,
  isProcessing = false,
  captureInterval = 300,
  className,
  showROI = true,
}: WebcamCaptureProps) {
  const { videoRef, canvasRef, isStreaming, error, startCamera, stopCamera, captureFrame } = useWebcam({
    width: 640,
    height: 480,
    facingMode: "user",
  })
  
  const roiCanvasRef = useRef<HTMLCanvasElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const [frameCount, setFrameCount] = useState(0)
  
  // ROI Configuration - area untuk deteksi tangan
  const [roi] = useState<ROIConfig>({
    x: 0.25, // 25% dari kiri
    y: 0.1,  // 10% dari atas
    width: 0.5, // 50% dari lebar
    height: 0.75, // 75% dari tinggi
  })

  // Capture frame dari ROI saja
  const captureROIFrame = useCallback(() => {
    if (!videoRef.current || !roiCanvasRef.current || !isStreaming) return null
    
    const video = videoRef.current
    const canvas = roiCanvasRef.current
    const ctx = canvas.getContext('2d')
    
    if (!ctx || video.videoWidth === 0) return null
    
    // Calculate actual ROI coordinates
    const roiX = Math.floor(video.videoWidth * roi.x)
    const roiY = Math.floor(video.videoHeight * roi.y)
    const roiWidth = Math.floor(video.videoWidth * roi.width)
    const roiHeight = Math.floor(video.videoHeight * roi.height)
    
    // Set canvas to 224x224 for model input
    canvas.width = 224
    canvas.height = 224
    
    // Draw ROI region, resized to 224x224
    // Mirror the image horizontally for selfie view
    ctx.save()
    ctx.scale(-1, 1)
    ctx.drawImage(
      video,
      roiX, roiY, roiWidth, roiHeight, // Source (ROI area)
      -224, 0, 224, 224 // Destination (224x224, mirrored)
    )
    ctx.restore()
    
    return ctx.getImageData(0, 0, 224, 224)
  }, [isStreaming, roi, videoRef])

  // Start capturing frames when streaming
  useEffect(() => {
    if (isStreaming && (onFrame || onROIFrame)) {
      intervalRef.current = setInterval(() => {
        // Capture full frame
        if (onFrame) {
          const frame = captureFrame()
          if (frame) {
            onFrame(frame)
          }
        }
        
        // Capture ROI frame for model prediction
        if (onROIFrame) {
          const roiFrame = captureROIFrame()
          if (roiFrame) {
            onROIFrame(roiFrame)
            setFrameCount((prev) => prev + 1)
          }
        }
      }, captureInterval)
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [isStreaming, onFrame, onROIFrame, captureFrame, captureROIFrame, captureInterval])

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardContent className="p-0 relative">
        {/* Video element */}
        <div className="relative aspect-[4/3] bg-muted flex items-center justify-center">
          <video
            ref={videoRef}
            className={cn(
              "w-full h-full object-cover scale-x-[-1]",
              !isStreaming && "hidden"
            )}
            playsInline
            muted
          />
          
          {/* Hidden canvas for frame capture */}
          <canvas ref={canvasRef} className="hidden" />
          <canvas ref={roiCanvasRef} className="hidden" />
          
          {/* Placeholder when camera is off */}
          {!isStreaming && !error && (
            <div className="flex flex-col items-center justify-center gap-4 text-muted-foreground">
              <Camera className="w-16 h-16" />
              <p className="text-sm">Kamera belum aktif</p>
              <p className="text-xs text-center max-w-xs">
                Klik tombol &quot;Mulai Kamera&quot; untuk mengaktifkan webcam dan mulai deteksi bahasa isyarat
              </p>
            </div>
          )}
          
          {/* Error state */}
          {error && (
            <div className="flex flex-col items-center justify-center gap-4 text-destructive p-4 text-center">
              <AlertCircle className="w-16 h-16" />
              <p className="text-sm">{error}</p>
              <p className="text-xs text-muted-foreground">
                Pastikan browser memiliki izin akses kamera
              </p>
            </div>
          )}
          
          {/* Processing indicator overlay */}
          {isStreaming && isProcessing && (
            <div className="absolute top-2 right-2 bg-background/80 px-3 py-1 rounded-full text-xs flex items-center gap-2">
              <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
              Memproses...
            </div>
          )}
          
          {/* ROI overlay - Region of Interest */}
          {isStreaming && showROI && (
            <>
              {/* Semi-transparent overlay outside ROI */}
              <div className="absolute inset-0 pointer-events-none">
                {/* Top overlay */}
                <div 
                  className="absolute left-0 right-0 top-0 bg-black/40"
                  style={{ height: `${roi.y * 100}%` }}
                />
                {/* Bottom overlay */}
                <div 
                  className="absolute left-0 right-0 bottom-0 bg-black/40"
                  style={{ height: `${(1 - roi.y - roi.height) * 100}%` }}
                />
                {/* Left overlay */}
                <div 
                  className="absolute left-0 bg-black/40"
                  style={{ 
                    top: `${roi.y * 100}%`,
                    width: `${roi.x * 100}%`,
                    height: `${roi.height * 100}%`
                  }}
                />
                {/* Right overlay */}
                <div 
                  className="absolute right-0 bg-black/40"
                  style={{ 
                    top: `${roi.y * 100}%`,
                    width: `${(1 - roi.x - roi.width) * 100}%`,
                    height: `${roi.height * 100}%`
                  }}
                />
              </div>
              
              {/* ROI border */}
              <div 
                className="absolute border-2 border-primary rounded-lg pointer-events-none"
                style={{
                  left: `${roi.x * 100}%`,
                  top: `${roi.y * 100}%`,
                  width: `${roi.width * 100}%`,
                  height: `${roi.height * 100}%`,
                }}
              >
                {/* Corner indicators */}
                <div className="absolute -top-1 -left-1 w-4 h-4 border-t-4 border-l-4 border-primary rounded-tl" />
                <div className="absolute -top-1 -right-1 w-4 h-4 border-t-4 border-r-4 border-primary rounded-tr" />
                <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-4 border-l-4 border-primary rounded-bl" />
                <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-4 border-r-4 border-primary rounded-br" />
                
                {/* Label */}
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap">
                  <Square className="w-3 h-3 inline mr-1" />
                  Area Deteksi Tangan
                </div>
                
                {/* Instructions inside ROI */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-primary/60 text-center">
                    <p className="text-sm font-medium">Posisikan tangan di sini</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
        
        {/* Controls */}
        <div className="p-4 flex items-center justify-between gap-4 bg-muted/50">
          <div className="text-sm text-muted-foreground">
            {isStreaming ? (
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                Frame: {frameCount} | ROI: 224x224
              </span>
            ) : (
              "Siap untuk memulai"
            )}
          </div>
          
          <Button
            onClick={isStreaming ? stopCamera : startCamera}
            variant={isStreaming ? "destructive" : "default"}
            size="sm"
          >
            {isStreaming ? (
              <>
                <CameraOff className="w-4 h-4 mr-2" />
                Stop Kamera
              </>
            ) : (
              <>
                <Camera className="w-4 h-4 mr-2" />
                Mulai Kamera
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
