import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Plus, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  EmptyState,
  GlassCard,
  IconButton,
  Input,
  Modal,
  Skeleton,
  Spinner,
  Textarea,
  useToast,
} from '../components/ui'

export function DevUiPage() {
  const toast = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [textVal, setTextVal] = useState('')
  const [passVal, setPassVal] = useState('secret123')

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#f4f2ff]">DocuMind UI Kit (/dev-ui)</h1>
          <p className="text-sm text-[#a9a3c9]">
            Preview of all reusable glassmorphic components and states (हिंदी समर्थन सहित).
          </p>
        </div>
        <Link to="/login">
          <Button variant="secondary" size="sm">Back to Login</Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <GlassCard className="p-6 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#c4b5fd]">Buttons</h2>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="primary" loading>Loading</Button>
            <Button variant="secondary" disabled>Disabled</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <IconButton aria-label="Add item"><Plus className="h-4 w-4" /></IconButton>
            <IconButton aria-label="Delete item" disabled><Trash2 className="h-4 w-4" /></IconButton>
            <Spinner size="sm" />
            <Spinner size="md" />
            <Spinner size="lg" />
          </div>
        </GlassCard>

        <GlassCard strong className="p-6 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#c4b5fd]">Badges &amp; Toasts</h2>
          <div className="flex flex-wrap gap-2">
            <Badge tone="neutral">Neutral</Badge>
            <Badge tone="violet">Violet</Badge>
            <Badge tone="success">Success</Badge>
            <Badge tone="warning">Warning</Badge>
            <Badge tone="danger">Danger</Badge>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button size="sm" variant="secondary" onClick={() => toast.success('Source indexed successfully.')}>
              Success Toast
            </Button>
            <Button size="sm" variant="secondary" onClick={() => toast.error('Could not process PDF file.')}>
              Error Toast
            </Button>
            <Button size="sm" variant="secondary" onClick={() => toast.info('Generating study notes...')}>
              Info Toast
            </Button>
            <Button size="sm" onClick={() => setModalOpen(true)}>Open Modal</Button>
          </div>
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#c4b5fd]">Inputs</h2>
          <Input
            label="Source Title"
            placeholder="e.g. Quantum Mechanics Notes"
            value={textVal}
            onChange={(e) => setTextVal(e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            value={passVal}
            onChange={(e) => setPassVal(e.target.value)}
          />
          <Input
            label="Email (Error state)"
            defaultValue="invalid-email"
            error="Please enter a valid email address."
          />
          <Textarea label="Pasted Text" placeholder="Paste study notes or हिंदी पाठ..." rows={3} />
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#c4b5fd]">
            Empty State &amp; Skeletons
          </h2>
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="No sources added yet"
            description="Upload a PDF, DOCX, PPTX, XLSX, or paste text to start chatting."
            action={<Button size="sm">Add Source</Button>}
          />
          <div className="space-y-2 pt-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </GlassCard>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Glass Modal">
        <p className="text-sm text-[#a9a3c9]">
          Press <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-[#f4f2ff]">Escape</kbd> or click
          outside to close. Focus is trapped inside this modal.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button size="sm" onClick={() => setModalOpen(false)}>Confirm</Button>
        </div>
      </Modal>
    </main>
  )
}
