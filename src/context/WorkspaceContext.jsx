import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useToast } from '../components/ui'
import { useAuth } from './AuthContext'
import { del, get, patch, post, upload } from '../lib/api'

const WorkspaceContext = createContext(null)

const MAX_SELECTED = 10
const MAX_PARALLEL_UPLOADS = 2
const MAX_FILE_BYTES = 50 * 1024 * 1024
const ACCEPTED_EXTS = new Set(['.pdf', '.docx', '.pptx', '.xlsx', '.csv', '.txt', '.md', '.html', '.htm'])
const LEGACY_UPGRADE = { '.doc': '.docx', '.ppt': '.pptx', '.xls': '.xlsx' }
const LANG_KEY = 'documind_language'

const KIND_LABELS = {
  quiz: 'Quiz',
  summary: 'Summary',
  keypoints: 'Key points',
  notes: 'Study notes',
  compare: 'Comparison',
}

function validateFileClient(file) {
  const dot = file.name.lastIndexOf('.')
  const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : ''
  if (LEGACY_UPGRADE[ext]) {
    return `Save as ${LEGACY_UPGRADE[ext]} first.`
  }
  if (!ACCEPTED_EXTS.has(ext)) {
    return `Unsupported file type (${ext || 'unknown'}).`
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'File exceeds the 50 MB limit.'
  }
  return null
}

export function WorkspaceProvider({ notebookId, children }) {
  const { user } = useAuth()
  const toast = useToast()

  const [notebook, setNotebook] = useState(null)
  const [loadingNotebook, setLoadingNotebook] = useState(true)
  const [notebookNotFound, setNotebookNotFound] = useState(false)

  const [sources, setSources] = useState([])
  const [loadingSources, setLoadingSources] = useState(true)
  const [selectedIds, setSelectedIds] = useState([])
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem(LANG_KEY)
    return saved === 'en' || saved === 'hi' || saved === 'auto' ? saved : 'auto'
  })
  const [uploadQueue, setUploadQueue] = useState([])
  const [items, setItems] = useState([])
  const [loadingItems, setLoadingItems] = useState(true)
  const [generating, setGenerating] = useState(null)
  const [quizScores, setQuizScores] = useState({})
  const [messages, setMessages] = useState([])
  const [loadingMessages, setLoadingMessages] = useState(true)

  const activeCountRef = useRef(0)
  const queueRef = useRef([])
  queueRef.current = uploadQueue
  const generatingRef = useRef(null)
  const genAbortRef = useRef(null)
  const notebookRef = useRef(null)
  notebookRef.current = notebook

  const storageKey = user?.id && notebookId ? `documind_selected_${user.id}_${notebookId}` : null
  const scoresKey = user?.id ? `documind_quiz_scores_${user.id}` : null

  const saveSelection = useCallback(
    (ids) => {
      if (storageKey) {
        localStorage.setItem(storageKey, JSON.stringify(ids))
      }
    },
    [storageKey]
  )

  const setLanguage = useCallback((lang) => {
    setLanguageState(lang)
    localStorage.setItem(LANG_KEY, lang)
  }, [])

  const refreshNotebook = useCallback(async () => {
    if (!user?.id || !notebookId) return null
    setLoadingNotebook(true)
    setNotebookNotFound(false)
    try {
      const nb = await get(`/api/notebooks/${notebookId}`)
      setNotebook(nb)
      return nb
    } catch (err) {
      if (err?.status === 404) {
        setNotebook(null)
        setNotebookNotFound(true)
      } else {
        toast.error(err?.message || 'Failed to load notebook.')
      }
      return null
    } finally {
      setLoadingNotebook(false)
    }
  }, [notebookId, toast, user?.id])

  const updateNotebook = useCallback(
    async ({ title, emoji }) => {
      if (!notebookId) return null
      try {
        const updated = await patch(`/api/notebooks/${notebookId}`, { title, emoji })
        setNotebook(updated)
        return updated
      } catch (err) {
        toast.error(err?.message || 'Failed to update notebook.')
        return null
      }
    },
    [notebookId, toast]
  )

  const autoSelectNew = useCallback(
    (newId) => {
      setSelectedIds((prev) => {
        if (prev.includes(newId)) return prev
        if (prev.length >= MAX_SELECTED) {
          toast.info('Max 10 sources can be selected at once.')
          return prev
        }
        const next = [newId, ...prev]
        saveSelection(next)
        return next
      })
    },
    [saveSelection, toast]
  )

  const refreshSources = useCallback(async () => {
    if (!user?.id || !notebookId) return
    setLoadingSources(true)
    try {
      const list = await get(`/api/sources?notebook_id=${encodeURIComponent(notebookId)}`)
      const listItems = Array.isArray(list) ? list : []
      setSources(listItems)

      const validSet = new Set(listItems.map((s) => s.id))
      setSelectedIds((prev) => {
        let base = prev
        if (base.length === 0 && storageKey) {
          try {
            const stored = JSON.parse(localStorage.getItem(storageKey) || '[]')
            if (Array.isArray(stored)) base = stored
          } catch {
            base = []
          }
        }
        const filtered = base.filter((id) => validSet.has(id)).slice(0, MAX_SELECTED)
        saveSelection(filtered)
        return filtered
      })
    } catch (err) {
      if (err?.status !== 404) {
        toast.error(err.message || 'Failed to load sources.')
      }
    } finally {
      setLoadingSources(false)
    }
  }, [notebookId, saveSelection, storageKey, toast, user?.id])

  const refreshItems = useCallback(async () => {
    if (!user?.id || !notebookId) {
      setItems([])
      setLoadingItems(false)
      return
    }
    setLoadingItems(true)
    try {
      const list = await get(`/api/studio?notebook_id=${encodeURIComponent(notebookId)}`)
      setItems(Array.isArray(list) ? list : [])
    } catch (err) {
      if (err?.status !== 404) {
        toast.error(err.message || 'Failed to load studio outputs.')
      }
    } finally {
      setLoadingItems(false)
    }
  }, [notebookId, toast, user?.id])

  const refreshMessages = useCallback(async () => {
    if (!user?.id || !notebookId) {
      setMessages([])
      setLoadingMessages(false)
      return
    }
    setLoadingMessages(true)
    try {
      const list = await get(`/api/notebooks/${notebookId}/messages`)
      setMessages(Array.isArray(list) ? list : [])
    } catch (err) {
      if (err?.status !== 404) {
        toast.error(err.message || 'Failed to load chat history.')
      }
    } finally {
      setLoadingMessages(false)
    }
  }, [notebookId, toast, user?.id])

  useEffect(() => {
    refreshNotebook()
    refreshSources()
    refreshItems()
    refreshMessages()
  }, [refreshNotebook, refreshSources, refreshItems, refreshMessages])

  const pumpQueue = useCallback(() => {
    const qItems = queueRef.current
    while (activeCountRef.current < MAX_PARALLEL_UPLOADS) {
      const nextItem = qItems.find((item) => item.status === 'queued')
      if (!nextItem) break

      activeCountRef.current += 1
      nextItem.status = 'uploading'

      setUploadQueue((prev) =>
        prev.map((q) => (q.id === nextItem.id ? { ...q, status: 'uploading', progress: 0, error: null } : q))
      )

      const formData = new FormData()
      formData.append('file', nextItem.file)
      if (notebookId) {
        formData.append('notebook_id', notebookId)
      }

      upload('/api/sources/upload', formData, {
        onProgress: (pct) => {
          setUploadQueue((prev) =>
            prev.map((q) =>
              q.id === nextItem.id
                ? { ...q, progress: pct, status: pct >= 100 ? 'processing' : 'uploading' }
                : q
            )
          )
        },
      })
        .then((created) => {
          setUploadQueue((prev) =>
            prev.map((q) => (q.id === nextItem.id ? { ...q, status: 'done', progress: 100 } : q))
          )
          toast.success(`Added "${created.name}"`)
          setSources((prev) => [created, ...prev.filter((s) => s.id !== created.id)])
          autoSelectNew(created.id)
          if (notebookRef.current?.title === 'Untitled notebook') {
            refreshNotebook()
          }
        })
        .catch((err) => {
          setUploadQueue((prev) =>
            prev.map((q) =>
              q.id === nextItem.id
                ? { ...q, status: 'failed', error: err.message || 'Upload failed' }
                : q
            )
          )
        })
        .finally(() => {
          activeCountRef.current = Math.max(0, activeCountRef.current - 1)
          setTimeout(pumpQueue, 0)
        })
    }
  }, [autoSelectNew, notebookId, refreshNotebook, toast])

  useEffect(() => {
    if (uploadQueue.some((q) => q.status === 'queued')) {
      pumpQueue()
    }
  }, [pumpQueue, uploadQueue])

  const uploadFiles = useCallback((fileList) => {
    const files = Array.from(fileList || [])
    if (files.length === 0) return

    const newEntries = files.map((file) => {
      const clientErr = validateFileClient(file)
      return {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        file,
        name: file.name,
        size: file.size,
        progress: 0,
        status: clientErr ? 'failed' : 'queued',
        error: clientErr,
        canRetry: !clientErr,
      }
    })

    setUploadQueue((prev) => [...newEntries, ...prev])
  }, [])

  const retryUpload = useCallback((itemId) => {
    setUploadQueue((prev) =>
      prev.map((q) =>
        q.id === itemId && q.canRetry ? { ...q, status: 'queued', progress: 0, error: null } : q
      )
    )
  }, [])

  const removeUpload = useCallback((itemId) => {
    setUploadQueue((prev) => prev.filter((q) => q.id !== itemId))
  }, [])

  const addText = useCallback(
    async ({ title, text }) => {
      const created = await post('/api/sources/text', {
        title,
        text,
        notebook_id: notebookId,
      })
      toast.success(`Added "${created.name}"`)
      setSources((prev) => [created, ...prev.filter((s) => s.id !== created.id)])
      autoSelectNew(created.id)
      if (notebookRef.current?.title === 'Untitled notebook') {
        refreshNotebook()
      }
      return created
    },
    [autoSelectNew, notebookId, refreshNotebook, toast]
  )

  const deleteSource = useCallback(
    async (id) => {
      await del(`/api/sources/${id}`)
      setSources((prev) => prev.filter((s) => s.id !== id))
      setSelectedIds((prev) => {
        const next = prev.filter((x) => x !== id)
        saveSelection(next)
        return next
      })
      toast.success('Source deleted.')
    },
    [saveSelection, toast]
  )

  const toggleSelect = useCallback(
    (id) => {
      setSelectedIds((prev) => {
        if (prev.includes(id)) {
          const next = prev.filter((x) => x !== id)
          saveSelection(next)
          return next
        }
        if (prev.length >= MAX_SELECTED) {
          toast.info('You can select up to 10 sources at a time.')
          return prev
        }
        const next = [...prev, id]
        saveSelection(next)
        return next
      })
    },
    [saveSelection, toast]
  )

  const selectAll = useCallback(() => {
    if (sources.length > MAX_SELECTED) {
      toast.info(`Selected the first ${MAX_SELECTED} sources (maximum allowed).`)
    }
    const next = sources.slice(0, MAX_SELECTED).map((s) => s.id)
    setSelectedIds(next)
    saveSelection(next)
  }, [saveSelection, sources, toast])

  const clearSelection = useCallback(() => {
    setSelectedIds([])
    saveSelection([])
  }, [saveSelection])

  // Load saved quiz scores per user from localStorage
  useEffect(() => {
    if (!scoresKey) {
      setQuizScores({})
      return
    }
    try {
      const raw = JSON.parse(localStorage.getItem(scoresKey) || '{}')
      setQuizScores(raw && typeof raw === 'object' ? raw : {})
    } catch {
      setQuizScores({})
    }
  }, [scoresKey])

  const saveQuizScore = useCallback(
    (itemId, score, total) => {
      if (!scoresKey || !itemId || !total || total <= 0) return
      setQuizScores((prev) => {
        const existing = prev[itemId]
        const nextRatio = score / total
        const prevRatio = existing && existing.total > 0 ? existing.score / existing.total : -1
        if (nextRatio < prevRatio) return prev
        if (nextRatio === prevRatio && existing && score <= existing.score) return prev
        const next = {
          ...prev,
          [itemId]: { score, total, updatedAt: Date.now() },
        }
        try {
          localStorage.setItem(scoresKey, JSON.stringify(next))
        } catch {
          // ignore storage quota errors
        }
        return next
      })
    },
    [scoresKey]
  )

  const cancelGeneration = useCallback(() => {
    if (genAbortRef.current) {
      genAbortRef.current.abort()
      genAbortRef.current = null
    }
  }, [])

  const generateOutput = useCallback(
    async ({ kind, source_ids, language: outputLang, count, difficulty, topic, chapter }) => {
      if (generatingRef.current) {
        toast.info('Another studio output is already generating.')
        return null
      }

      const controller = new AbortController()
      genAbortRef.current = controller
      generatingRef.current = kind
      setGenerating(kind)

      const label = KIND_LABELS[kind] || 'Output'

      try {
        const body = {
          kind,
          source_ids,
          language: outputLang,
          notebook_id: notebookId,
        }
        if (count !== undefined) body.count = count
        if (difficulty !== undefined) body.difficulty = difficulty
        if (topic && topic.trim()) body.topic = topic.trim()
        if (chapter) body.chapter = chapter

        const created = await post('/api/studio', body, { signal: controller.signal })
        setItems((prev) => [created, ...prev.filter((it) => it.id !== created.id)])
        toast.success(`${label} ready: "${created.title || label}"`)
        return created
      } catch (err) {
        if (err?.name === 'AbortError') {
          toast.info(`${label} generation cancelled.`)
          return null
        }
        toast.error(err?.message || `Failed to generate ${label.toLowerCase()}.`)
        throw err
      } finally {
        if (genAbortRef.current === controller) {
          genAbortRef.current = null
        }
        generatingRef.current = null
        setGenerating(null)
      }
    },
    [notebookId, toast]
  )

  const generateQuiz = useCallback(
    (opts) => generateOutput({ ...opts, kind: 'quiz' }),
    [generateOutput]
  )

  const deleteItem = useCallback(
    async (id) => {
      await del(`/api/studio/${id}`)
      setItems((prev) => prev.filter((it) => it.id !== id))
      if (scoresKey) {
        setQuizScores((prev) => {
          if (!(id in prev)) return prev
          const next = { ...prev }
          delete next[id]
          try {
            localStorage.setItem(scoresKey, JSON.stringify(next))
          } catch {
            // ignore
          }
          return next
        })
      }
      toast.success('Studio output deleted.')
    },
    [scoresKey, toast]
  )

  const clearMessages = useCallback(async () => {
    if (!notebookId) return
    await del(`/api/notebooks/${notebookId}/messages`)
    setMessages([])
  }, [notebookId])

  return (
    <WorkspaceContext.Provider
      value={{
        notebookId,
        notebook,
        loadingNotebook,
        notebookNotFound,
        refreshNotebook,
        updateNotebook,
        sources,
        loadingSources,
        selectedIds,
        language,
        setLanguage,
        uploadQueue,
        refreshSources,
        uploadFiles,
        retryUpload,
        removeUpload,
        addText,
        deleteSource,
        toggleSelect,
        selectAll,
        clearSelection,
        items,
        loadingItems,
        generating,
        quizScores,
        refreshItems,
        generateOutput,
        generateQuiz,
        cancelGeneration,
        deleteItem,
        saveQuizScore,
        messages,
        loadingMessages,
        setMessages,
        clearMessages,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) {
    throw new Error('useWorkspace must be used within WorkspaceProvider')
  }
  return ctx
}
