'use client'
import { useEffect, useRef } from 'react'

interface Vector { x: number; y: number; label?: string; color?: string }
interface Point  { x: number; y: number; label?: string }

interface DiagramData {
  type: string
  vectors?: Vector[]
  points?: Point[]
  title?: string
}

interface Props { data: DiagramData }

export default function DiagramCanvas({ data }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = canvas.width  = 400
    const H = canvas.height = 400
    const cx = W / 2
    const cy = H / 2
    const scale = 40

    // Background
    ctx.fillStyle = '#111827'
    ctx.fillRect(0, 0, W, H)

    // Grid
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 1
    for (let x = 0; x <= W; x += scale) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke()
    }
    for (let y = 0; y <= H; y += scale) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
    }

    // Axes
    ctx.strokeStyle = '#4b5563'
    ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke()

    // Axis labels
    ctx.fillStyle = '#6b7280'
    ctx.font = '12px monospace'
    ctx.fillText('x', W - 15, cy - 8)
    ctx.fillText('y', cx + 8, 15)

    // Axis tick numbers
    ctx.font = '10px monospace'
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue
      ctx.fillStyle = '#4b5563'
      ctx.fillText(String(i), cx + i * scale - 4, cy + 14)
      ctx.fillText(String(-i), cx + 6, cy + i * scale + 4)
    }

    // Draw arrow helper
    const drawArrow = (
      fromX: number, fromY: number,
      toX: number, toY: number,
      color: string, label?: string
    ) => {
      const headLen = 12
      const angle = Math.atan2(toY - fromY, toX - fromX)

      ctx.strokeStyle = color
      ctx.fillStyle = color
      ctx.lineWidth = 2.5

      // Line
      ctx.beginPath()
      ctx.moveTo(fromX, fromY)
      ctx.lineTo(toX, toY)
      ctx.stroke()

      // Arrowhead
      ctx.beginPath()
      ctx.moveTo(toX, toY)
      ctx.lineTo(toX - headLen * Math.cos(angle - 0.4), toY - headLen * Math.sin(angle - 0.4))
      ctx.lineTo(toX - headLen * Math.cos(angle + 0.4), toY - headLen * Math.sin(angle + 0.4))
      ctx.closePath()
      ctx.fill()

      // Label
      if (label) {
        ctx.font = 'bold 13px serif'
        ctx.fillStyle = color
        const midX = (fromX + toX) / 2
        const midY = (fromY + toY) / 2
        ctx.fillText(label, midX + 8, midY - 8)
      }
    }

    // Draw vectors from origin
    if (data.vectors) {
      data.vectors.forEach(v => {
        const color = v.color || '#60a5fa'
        drawArrow(cx, cy, cx + v.x * scale, cy - v.y * scale, color, v.label)
      })
    }

    // Draw points
    if (data.points) {
      data.points.forEach(p => {
        const px = cx + p.x * scale
        const py = cy - p.y * scale
        ctx.beginPath()
        ctx.arc(px, py, 4, 0, Math.PI * 2)
        ctx.fillStyle = '#f59e0b'
        ctx.fill()
        if (p.label) {
          ctx.fillStyle = '#f59e0b'
          ctx.font = 'bold 12px monospace'
          ctx.fillText(p.label, px + 7, py - 7)
        }
      })
    }

    // Title
    if (data.title) {
      ctx.fillStyle = '#9ca3af'
      ctx.font = '12px monospace'
      ctx.fillText(data.title, 10, 18)
    }

  }, [data])

  return (
    <div style={{ marginTop:'12px', borderRadius:'12px', overflow:'hidden', border:'1px solid var(--border)', display:'inline-block' }}>
      <canvas ref={canvasRef} style={{ display: 'block' }} />
    </div>
  )
}