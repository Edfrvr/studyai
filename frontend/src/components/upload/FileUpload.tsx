'use client'
import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { FileText, X, Upload } from 'lucide-react'

interface Props {
  onFileSelect: (file: File) => void
  selectedFile: File | null
  onClear: () => void
  isUploading?: boolean
}

export default function FileUpload({ onFileSelect, selectedFile, onClear, isUploading }: Props) {
  const onDrop = useCallback((accepted: File[]) => { if (accepted[0]) onFileSelect(accepted[0]) }, [onFileSelect])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'] },
    maxFiles: 1,
    disabled: isUploading,
  })

  if (selectedFile) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: '10px',
        background: 'var(--soft)', border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
        borderRadius: '10px', padding: '10px 12px',
      }}>
        <div style={{ width: '32px', height: '32px', background: 'var(--accent)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <FileText size={15} color="white" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: 600, color: 'var(--txt)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{selectedFile.name}</p>
          <p style={{ margin: 0, fontSize: '0.65rem', color: 'var(--txt3)' }}>{(selectedFile.size / 1024 / 1024).toFixed(1)} MB</p>
        </div>
        <button onClick={onClear} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--txt3)', padding: '2px', display: 'flex', alignItems: 'center', borderRadius: '4px' }}
          onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--txt3)')}>
          <X size={14} />
        </button>
      </div>
    )
  }

  return (
    <div {...getRootProps()} style={{
      border: `2px dashed ${isDragActive ? 'var(--accent)' : 'var(--border)'}`,
      borderRadius: '12px',
      padding: '1.25rem 1rem',
      textAlign: 'center',
      cursor: isUploading ? 'not-allowed' : 'pointer',
      transition: 'all 0.2s',
      background: isDragActive ? 'var(--soft)' : 'transparent',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <input {...getInputProps()} />

      {/* Animated glow when dragging */}
      {isDragActive && (
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(ellipse at center, color-mix(in srgb, var(--accent) 10%, transparent) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
      )}

      <div style={{
        width: '40px', height: '40px', margin: '0 auto 0.6rem',
        background: isDragActive ? 'var(--accent)' : 'var(--bg-hover)',
        borderRadius: '10px',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.2s',
        transform: isDragActive ? 'scale(1.1)' : 'scale(1)',
      }}>
        <Upload size={17} color={isDragActive ? 'white' : 'var(--txt3)'} />
      </div>

      <p style={{ margin: '0 0 4px', fontSize: '0.78rem', fontWeight: 600, color: isDragActive ? 'var(--accent)' : 'var(--txt2)' }}>
        {isDragActive ? 'Drop it here!' : 'Drag & drop or click to upload'}
      </p>
      <p style={{ margin: 0, fontSize: '0.65rem', color: 'var(--txt3)' }}>PDF or PPTX · max 20MB</p>
    </div>
  )
}