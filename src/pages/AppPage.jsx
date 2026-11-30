import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, FolderOpen, MessageSquare, Sparkles } from 'lucide-react'
import { Badge, Button, EmptyState, ErrorBoundary, Spinner } from '../components/ui'
import { AddSourcesModal } from '../components/workspace/AddSourcesModal'
import { ChatPanel } from '../components/workspace/ChatPanel'
import { SourceViewer } from '../components/workspace/SourceViewer'
import { SourcesPanel } from '../components/workspace/SourcesPanel'
import { StudioPanel } from '../components/workspace/StudioPanel'
import { TopBar } from '../components/workspace/TopBar'
import { useWorkspace, WorkspaceProvider } from '../context/WorkspaceContext'

function WorkspaceShell() {
  const {
    notebook,
    loadingNotebook,
    notebookNotFound,
    sources,
    selectedIds,
  } = useWorkspace()
  const [searchParams, setSearchParams] = useSearchParams()

  const [sourcesCollapsed, setSourcesCollapsed] = useState(false)
  const [studioCollapsed, setStudioCollapsed] = useState(false)
  const [mobileTab, setMobileTab] = useState('sources')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [viewer, setViewer] = useState(null)

  useEffect(() => {
    if (notebook?.title) {
      document.title = `${notebook.title} - DocuMind AI`
    } else if (notebookNotFound) {
      document.title = 'Notebook not found - DocuMind AI'
    } else {
      document.title = 'DocuMind AI'
    }
  }, [notebook?.title, notebookNotFound])

  useEffect(() => {
    if (searchParams.get('addSources') === '1' && !notebookNotFound) {
      setAddModalOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('addSources')
      setSearchParams(next, { replace: true })
    }
  }, [notebookNotFound, searchParams, setSearchParams])

  if (loadingNotebook && !notebook) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  if (notebookNotFound) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <EmptyState
          icon={BookOpen}
          title="Notebook not found"
          description="This notebook may have been deleted or belongs to another account."
          action={
            <Link to="/app">
              <Button variant="primary">
                <ArrowLeft className="h-4 w-4" />
                Back to My notebooks
              </Button>
            </Link>
          }
          className="glass-strong max-w-md"
        />
      </div>
    )
  }

  const handleOpenSource = (src) => {
    setViewer({
      sourceId: src.id,
      sourceName: src.name,
      kind: src.kind,
      unit: 1,
      total: src.units,
      snippet: '',
    })
  }

  const handleOpenCitation = (cit) => {
    const src = sources.find((s) => s.id === cit.source_id)
    setViewer({
      sourceId: cit.source_id,
      sourceName: cit.source_name,
      kind: src?.kind || 'text',
      unit: cit.unit || 1,
      total: src?.units,
      label: cit.label,
      snippet: cit.text || '',
    })
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <TopBar />

      {/* Desktop 3-panel layout */}
      <div className="hidden min-h-0 flex-1 gap-3 p-4 lg:flex">
        <ErrorBoundary compact panelName="Sources">
          <SourcesPanel
            collapsed={sourcesCollapsed}
            onToggleCollapse={() => setSourcesCollapsed((p) => !p)}
            onOpenAddModal={() => setAddModalOpen(true)}
            onOpenSource={handleOpenSource}
          />
        </ErrorBoundary>
        <ErrorBoundary compact panelName="Chat">
          <ChatPanel onOpenCitation={handleOpenCitation} />
        </ErrorBoundary>
        <ErrorBoundary compact panelName="Studio">
          <StudioPanel
            collapsed={studioCollapsed}
            onToggleCollapse={() => setStudioCollapsed((p) => !p)}
          />
        </ErrorBoundary>
      </div>

      {/* Mobile single-panel layout */}
      <div className="flex min-h-0 flex-1 flex-col p-3 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:hidden">
        {mobileTab === 'sources' && (
          <ErrorBoundary compact panelName="Sources">
            <SourcesPanel
              onOpenAddModal={() => setAddModalOpen(true)}
              onOpenSource={handleOpenSource}
            />
          </ErrorBoundary>
        )}
        {mobileTab === 'chat' && (
          <ErrorBoundary compact panelName="Chat">
            <ChatPanel
              onOpenCitation={handleOpenCitation}
              onFocusSources={() => setMobileTab('sources')}
            />
          </ErrorBoundary>
        )}
        {mobileTab === 'studio' && (
          <ErrorBoundary compact panelName="Studio">
            <StudioPanel />
          </ErrorBoundary>
        )}
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Workspace panels"
        role="tablist"
        className="fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 flex rounded-full border border-white/15 bg-[#202129]/95 p-1.5 shadow-xl backdrop-blur-xl lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'sources'}
          onClick={() => setMobileTab('sources')}
          className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-medium transition-colors cursor-pointer ${
            mobileTab === 'sources'
              ? 'bg-[var(--accent)] text-[var(--on-accent)]'
              : 'text-[#c8c8d5]'
          }`}
        >
          <FolderOpen className="h-4 w-4" />
          <span>Sources</span>
          <Badge tone={mobileTab === 'sources' ? 'neutral' : 'accent'} className="px-1.5 py-0 text-[10px]">
            {selectedIds.length}
          </Badge>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'chat'}
          onClick={() => setMobileTab('chat')}
          className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-medium transition-colors cursor-pointer ${
            mobileTab === 'chat'
              ? 'bg-[var(--accent)] text-[var(--on-accent)]'
              : 'text-[#c8c8d5]'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          <span>Chat</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'studio'}
          onClick={() => setMobileTab('studio')}
          className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-medium transition-colors cursor-pointer ${
            mobileTab === 'studio'
              ? 'bg-[var(--accent)] text-[var(--on-accent)]'
              : 'text-[#c8c8d5]'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Studio</span>
        </button>
      </nav>

      <AddSourcesModal open={addModalOpen} onClose={() => setAddModalOpen(false)} />
      <SourceViewer
        viewer={viewer}
        onClose={() => setViewer(null)}
        onChangeUnit={(nextUnit) => setViewer((prev) => (prev ? { ...prev, unit: nextUnit, snippet: '' } : null))}
      />
    </div>
  )
}

export function AppPage() {
  const { id } = useParams()
  return (
    <WorkspaceProvider key={id} notebookId={id}>
      <WorkspaceShell />
    </WorkspaceProvider>
  )
}
