"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { type PredictionResult, BISINDO_LABELS } from "@/lib/bisindo-model"
import { cn } from "@/lib/utils"

interface PredictionDisplayProps {
  prediction: PredictionResult | null
  isLoading?: boolean
  className?: string
}

export function PredictionDisplay({ prediction, isLoading, className }: PredictionDisplayProps) {
  return (
    <Card className={cn("h-full", className)}>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Hasil Prediksi</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Main prediction result */}
        <div className="text-center p-6 bg-muted rounded-lg">
          {isLoading ? (
            <div className="space-y-2">
              <div className="w-24 h-24 mx-auto bg-muted-foreground/20 rounded-lg animate-pulse" />
              <p className="text-muted-foreground text-sm">Mendeteksi...</p>
            </div>
          ) : prediction ? (
            <>
              <div className="w-24 h-24 mx-auto bg-primary text-primary-foreground rounded-lg flex items-center justify-center text-5xl font-bold mb-4">
                {prediction.label}
              </div>
              <p className="text-2xl font-semibold">{prediction.label}</p>
              <p className="text-muted-foreground">
                Confidence: {prediction.confidence.toFixed(1)}%
              </p>
            </>
          ) : (
            <div className="space-y-2">
              <div className="w-24 h-24 mx-auto bg-muted-foreground/10 rounded-lg flex items-center justify-center text-4xl text-muted-foreground">
                ?
              </div>
              <p className="text-muted-foreground text-sm">
                Arahkan tangan ke kamera untuk memulai deteksi
              </p>
            </div>
          )}
        </div>
        
        {/* Top predictions */}
        {prediction && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">Top 5 Prediksi</h4>
            <div className="space-y-2">
              {prediction.allPredictions.slice(0, 5).map((pred, index) => (
                <div key={pred.label} className="flex items-center gap-3">
                  <span className={cn(
                    "w-8 h-8 flex items-center justify-center rounded font-semibold text-sm",
                    index === 0 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-muted text-muted-foreground"
                  )}>
                    {pred.label}
                  </span>
                  <div className="flex-1">
                    <Progress value={pred.confidence} className="h-2" />
                  </div>
                  <span className="text-sm text-muted-foreground w-14 text-right">
                    {pred.confidence.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

interface PredictionHistoryProps {
  history: PredictionResult[]
  className?: string
}

export function PredictionHistory({ history, className }: PredictionHistoryProps) {
  const recentHistory = history.slice(-20).reverse()
  
  return (
    <Card className={className}>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Riwayat Deteksi</CardTitle>
      </CardHeader>
      <CardContent>
        {recentHistory.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {recentHistory.map((pred, index) => (
              <div
                key={index}
                className={cn(
                  "w-10 h-10 flex items-center justify-center rounded-lg font-semibold text-sm transition-all",
                  index === 0 
                    ? "bg-primary text-primary-foreground scale-110" 
                    : "bg-muted text-muted-foreground"
                )}
                title={`${pred.label} (${pred.confidence.toFixed(1)}%)`}
              >
                {pred.label}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            Belum ada riwayat deteksi
          </p>
        )}
        
        {/* Formed word from history */}
        {recentHistory.length > 0 && (
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Kata terbentuk:</p>
            <p className="text-lg font-mono tracking-wider">
              {recentHistory.map((p) => p.label).reverse().join("")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

interface AlphabetGridProps {
  highlightedLetter?: string
  className?: string
}

export function AlphabetGrid({ highlightedLetter, className }: AlphabetGridProps) {
  return (
    <Card className={className}>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Alfabet BISINDO (A-Z)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-9 gap-2">
          {BISINDO_LABELS.map((letter) => (
            <div
              key={letter}
              className={cn(
                "aspect-square flex items-center justify-center rounded-lg font-semibold text-sm transition-all",
                highlightedLetter === letter
                  ? "bg-primary text-primary-foreground scale-110 shadow-lg"
                  : "bg-muted text-muted-foreground hover:bg-muted-foreground/20"
              )}
            >
              {letter}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
