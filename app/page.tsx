"use client"

import { useCallback } from "react"
import { Hand, Trash2, Plus, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { WebcamCapture } from "@/components/webcam-capture"
import { PredictionDisplay, PredictionHistory, AlphabetGrid } from "@/components/prediction-display"
import { ModelStatus } from "@/components/model-status"
import { useBisindoRecognizer } from "@/hooks/use-bisindo-recognizer"

export default function BisindoRecognitionPage() {
  const {
    isModelLoaded,
    isModelLoading,
    isDemoMode,
    isProcessing,
    currentPrediction,
    predictionHistory,
    processFrame,
    addToWord,
    formedWord,
    clearWord,
  } = useBisindoRecognizer()

  const handleROIFrame = useCallback(
    (imageData: ImageData) => {
      processFrame(imageData)
    },
    [processFrame]
  )

  const handleAddLetter = useCallback(() => {
    if (currentPrediction) {
      addToWord(currentPrediction)
    }
  }, [currentPrediction, addToWord])

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <Hand className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold">BISINDO Recognition</h1>
              <p className="text-sm text-muted-foreground">
                Sistem Pengenalan Bahasa Isyarat Indonesia Real-Time
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {/* Model Status */}
        <ModelStatus
          isLoaded={isModelLoaded}
          isLoading={isModelLoading}
          isDemoMode={isDemoMode}
          className="mb-6"
        />

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column: Webcam */}
          <div className="lg:col-span-2 space-y-6">
            <WebcamCapture
              onROIFrame={handleROIFrame}
              isProcessing={isProcessing}
              captureInterval={300}
              showROI={true}
            />

            {/* Word Builder */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Pembentuk Kata</CardTitle>
                <CardDescription>
                  Tekan tombol tambah untuk menyimpan huruf yang terdeteksi
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <div className="flex-1 p-4 bg-muted rounded-lg min-h-[60px] flex items-center">
                    {formedWord ? (
                      <span className="text-2xl font-mono tracking-widest">
                        {formedWord}
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-sm">
                        Belum ada huruf
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <Button
                      onClick={handleAddLetter}
                      disabled={!currentPrediction}
                      size="sm"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Tambah
                    </Button>
                    <Button
                      onClick={clearWord}
                      variant="outline"
                      size="sm"
                      disabled={!formedWord}
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Hapus
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Info Card */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Info className="w-5 h-5 text-muted-foreground" />
                  <CardTitle className="text-lg">Petunjuk Penggunaan</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <p className="font-medium text-foreground">Cara Menggunakan:</p>
                    <ol className="list-decimal list-inside space-y-1">
                      <li>Klik &quot;Mulai Kamera&quot; untuk mengaktifkan webcam</li>
                      <li>Posisikan tangan Anda di dalam area deteksi</li>
                      <li>Tunjukkan isyarat huruf BISINDO</li>
                      <li>Sistem akan mendeteksi dan menampilkan hasil</li>
                      <li>Tekan &quot;Tambah&quot; untuk menyimpan huruf</li>
                    </ol>
                  </div>
                  <div className="space-y-2">
                    <p className="font-medium text-foreground">Tips:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Gunakan pencahayaan yang cukup</li>
                      <li>Pastikan latar belakang kontras</li>
                      <li>Tahan posisi tangan selama 1-2 detik</li>
                      <li>Posisikan tangan di tengah frame</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Results */}
          <div className="space-y-6">
            <PredictionDisplay
              prediction={currentPrediction}
              isLoading={isProcessing}
            />

            <Separator />

            <PredictionHistory history={predictionHistory} />

            <Separator />

            <AlphabetGrid highlightedLetter={currentPrediction?.label} />
          </div>
        </div>

        {/* Technical Info */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-lg">Informasi Teknis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-muted-foreground">Model</p>
                <p className="font-medium">MobileNetV2 (Transfer Learning)</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-muted-foreground">Input Size</p>
                <p className="font-medium">224 x 224 piksel</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-muted-foreground">Optimizer</p>
                <p className="font-medium">SGD</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-muted-foreground">Akurasi Training</p>
                <p className="font-medium">99.83%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="border-t mt-8">
        <div className="container mx-auto px-4 py-6 text-center text-sm text-muted-foreground">
          <p>
            Project Akhir Computer Vision - Sistem Pengenalan Bahasa Isyarat BISINDO
          </p>
          <p className="mt-1">
            Siti Nurvatika (F55123044) | Fransisca Aprilia Tarabu (F55123026) | I Wayan Arigayu Saputra (F55123044)
          </p>
        </div>
      </footer>
    </div>
  )
}
