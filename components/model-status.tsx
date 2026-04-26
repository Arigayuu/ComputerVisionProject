"use client"

import { CheckCircle, XCircle, Loader2, Info } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { cn } from "@/lib/utils"

interface ModelStatusProps {
  isLoaded: boolean
  isLoading: boolean
  isDemoMode: boolean
  className?: string
}

export function ModelStatus({ isLoaded, isLoading, isDemoMode, className }: ModelStatusProps) {
  if (isLoading) {
    return (
      <Alert className={className}>
        <Loader2 className="h-4 w-4 animate-spin" />
        <AlertTitle>Memuat Model</AlertTitle>
        <AlertDescription>
          Sedang memuat model MobileNetV2 untuk pengenalan BISINDO...
        </AlertDescription>
      </Alert>
    )
  }

  if (isDemoMode) {
    return (
      <Alert className={cn("border-amber-500/50 bg-amber-500/10", className)}>
        <Info className="h-4 w-4 text-amber-500" />
        <AlertTitle className="text-amber-500">Mode Demo</AlertTitle>
        <AlertDescription className="text-amber-500/80">
          Model TensorFlow.js belum tersedia. Sistem berjalan dalam mode demo dengan prediksi simulasi.
          Untuk menggunakan model Anda, konversi file <code className="bg-amber-500/20 px-1 rounded">model_bisindo_final.keras</code> ke format TensorFlow.js.
        </AlertDescription>
      </Alert>
    )
  }

  if (isLoaded) {
    return (
      <Alert className={cn("border-green-500/50 bg-green-500/10", className)}>
        <CheckCircle className="h-4 w-4 text-green-500" />
        <AlertTitle className="text-green-500">Model Aktif</AlertTitle>
        <AlertDescription className="text-green-500/80">
          Model MobileNetV2 berhasil dimuat. Sistem siap untuk mengenali bahasa isyarat BISINDO.
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <Alert variant="destructive" className={className}>
      <XCircle className="h-4 w-4" />
      <AlertTitle>Model Error</AlertTitle>
      <AlertDescription>
        Gagal memuat model. Pastikan file model tersedia di folder <code className="bg-destructive/20 px-1 rounded">/public/model/</code>
      </AlertDescription>
    </Alert>
  )
}
