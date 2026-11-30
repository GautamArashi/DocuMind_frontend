import { useRef, useState } from 'react'
import { CheckCircle2, FileUp, RotateCcw, X, AlertCircle } from 'lucide-react'
import { Button, IconButton, Input, Modal, Spinner, Textarea, useToast } from '../ui'
import { useWorkspace } from '../../context/WorkspaceContext'
import { useTheme } from '../../context/ThemeContext'
import Folder from '../Folder'

const ACCEPT = '.pdf,.docx,.pptx,.xlsx,.csv,.txt,.md,.html,.htm'
const MAX_TEXT_CHARS = 2_000_000

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function AddSourcesModal({ open, onClose }) {
  const { uploadQueue, uploadFiles, retryUpload, removeUpload, addText } = useWorkspace()
  const { theme } = useTheme()
  const toast = useToast()
  const fileInputRef = useRef(null)

  const [tab, setTab] = useState('upload')
  const [dragging, setDragging] = useState(false)

  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [addingText, setAddingText] = useState(false)

  const handleFiles = (files) => {
    if (files && files.length > 0) {
      uploadFiles(files)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  const handleDropZoneKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      fileInputRef.current?.click()
    }
  }

  const trimmedLen = text.trim().length
  const totalLen = text.length
  const textTooShort = trimmedLen > 0 && trimmedLen < 20
  const textTooLong = totalLen > MAX_TEXT_CHARS

  const handleAddText = async (e) => {
    e.preventDefault()
    if (trimmedLen < 20 || textTooLong) return
    setAddingText(true)
    try {
      await addText({ title: title.trim(), text })
      setTitle('')
      setText('')
      onClose()
    } catch (err) {
      toast.error(err.message || 'Failed to add text source.')
    } finally {
      setAddingText(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add sources" maxWidth="max-w-xl">
      {/* Tabs */}
      <div role="tablist" className="mb-5 flex gap-2 rounded-xl border border-white/10 bg-white/5 p-1">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'upload'}
          onClick={() => setTab('upload')}
          className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'upload'
              ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_0_20px_var(--accent-glow)]'
              : 'text-[#a9a3c9] hover:text-[#f4f2ff]'
          }`}
        >
          Upload files
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'text'}
          onClick={() => setTab('text')}
          className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'text'
              ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_0_20px_var(--accent-glow)]'
              : 'text-[#a9a3c9] hover:text-[#f4f2ff]'
          }`}
        >
          Paste text
        </button>
      </div>

      {tab === 'upload' ? (
        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPT}
            onChange={(e) => {
              handleFiles(e.target.files)
              e.target.value = ''
            }}
            className="hidden"
          />

          <div
            role="button"
            tabIndex={0}
            aria-label="Upload files by dropping them here or pressing Enter to browse"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={handleDropZoneKeyDown}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              dragging
                ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                : 'border-white/15 bg-white/4 hover:border-[var(--accent)]/50 hover:bg-white/6'
            }`}
          >
            <div className="mb-3 pointer-events-none" aria-hidden="true">
              <Folder
                mode="flap"
                variant="glass"
                color={theme === 'Violet' ? '#8b5cf6' : '#d4f53c'}
                size={0.58}
                open={dragging}
                draggable={false}
                zoomOnClick={false}
                intro={false}
                label="Sources"
                items={[{ title: 'PDF' }, { title: 'DOCX' }, { title: 'PPTX' }]}
              />
            </div>
            <p className="text-sm font-medium text-[#f4f2ff]">
              Drop files here or click to browse
            </p>
            <p className="mt-1 text-xs text-[#a9a3c9]">
              PDF, DOCX, PPTX, XLSX, CSV, TXT, MD, HTML · Max 50 MB each
            </p>
          </div>

          <div aria-live="polite" className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {uploadQueue.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileUp className="h-4 w-4 shrink-0 text-[#c4b5fd]" />
                    <span className="truncate font-medium text-[#f4f2ff]" title={item.name}>
                      {item.name}
                    </span>
                    <span className="shrink-0 text-[#a9a3c9]">{formatBytes(item.size)}</span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.status === 'queued' && (
                      <span className="text-[#a9a3c9]">Queued</span>
                    )}
                    {item.status === 'uploading' && (
                      <span className="text-[#c4b5fd]">{item.progress}%</span>
                    )}
                    {item.status === 'processing' && (
                      <span className="inline-flex items-center gap-1 text-[#c4b5fd]">
                        <Spinner size="sm" /> Processing…
                      </span>
                    )}
                    {item.status === 'done' && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-label="Uploaded" />
                    )}
                    {item.status === 'failed' && (
                      <>
                        {item.canRetry && (
                          <IconButton
                            aria-label={`Retry ${item.name}`}
                            onClick={() => retryUpload(item.id)}
                            className="h-7 w-7"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </IconButton>
                        )}
                        <IconButton
                          aria-label={`Remove ${item.name}`}
                          onClick={() => removeUpload(item.id)}
                          className="h-7 w-7"
                        >
                          <X className="h-3.5 w-3.5" />
                        </IconButton>
                      </>
                    )}
                  </div>
                </div>

                {(item.status === 'uploading' || item.status === 'processing') && (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all duration-150"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}

                {item.status === 'failed' && item.error && (
                  <p className="mt-1.5 flex items-center gap-1 text-rose-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.error}</span>
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleAddText} className="space-y-4">
          <Input
            label="Title (optional)"
            placeholder="e.g. Lecture 4 Notes"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div>
            <Textarea
              label="Content"
              placeholder="Paste notes, articles, or study material here..."
              rows={7}
              value={text}
              onChange={(e) => setText(e.target.value)}
              error={
                textTooLong
                  ? `Text exceeds the ${MAX_TEXT_CHARS.toLocaleString()} character limit.`
                  : textTooShort
                    ? 'Enter at least 20 characters.'
                    : ''
              }
            />
            <div className="mt-1.5 flex justify-between text-[11px] text-[#a9a3c9]">
              <span>Minimum 20 characters</span>
              <span>
                {totalLen.toLocaleString()} / {MAX_TEXT_CHARS.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              loading={addingText}
              disabled={trimmedLen < 20 || textTooLong}
            >
              Add text
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
