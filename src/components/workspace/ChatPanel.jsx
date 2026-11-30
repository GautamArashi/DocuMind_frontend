import { useCallback, useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  AlertCircle,
  ArrowDown,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react'
import { Badge, Button, EmptyState, IconButton, Modal, Skeleton } from '../ui'
import { useAuth } from '../../context/AuthContext'
import { useWorkspace } from '../../context/WorkspaceContext'
import { post } from '../../lib/api'
import { linkifyCitations } from '../../lib/citations'

const MAX_MESSAGES = 50
const MAX_QUESTION_CHARS = 2000

function TypingIndicator() {
  return (
    <div className="flex items-start gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 shadow-md shadow-violet-500/25">
        <Sparkles className="h-4 w-4 text-white" />
      </div>
      <div className="glass rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-1.5" aria-label="Thinking">
          <span className="h-2 w-2 animate-bounce rounded-full bg-[#c4b5fd] [animation-delay:-0.25s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-[#c4b5fd] [animation-delay:-0.12s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-[#c4b5fd]" />
        </div>
      </div>
    </div>
  )
}

function CitationList({ citations, onOpenCitation }) {
  const [open, setOpen] = useState(false)
  if (!citations || citations.length === 0) return null

  return (
    <div className="mt-3 border-t border-white/10 pt-2.5">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c4b5fd] hover:text-white cursor-pointer"
      >
        <BookOpen className="h-3.5 w-3.5" />
        <span>Sources ({citations.length})</span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {citations.map((cit) => (
            <button
              key={`${cit.source_id}-${cit.unit}-${cit.n}`}
              type="button"
              onClick={() => onOpenCitation(cit)}
              className="flex flex-col items-start gap-1 rounded-xl border border-white/10 bg-white/5 p-2.5 text-left transition-colors hover:border-violet-400/40 hover:bg-white/10 cursor-pointer"
            >
              <div className="flex w-full items-center gap-1.5">
                <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-md bg-violet-500/30 px-1 text-[11px] font-semibold text-[#c4b5fd]">
                  {cit.n}
                </span>
                <span className="truncate text-xs font-medium text-[#f4f2ff]">{cit.source_name}</span>
                <span className="ml-auto shrink-0 text-[11px] text-[#a9a3c9]">{cit.label}</span>
              </div>
              <p className="line-clamp-2 text-[11px] leading-snug text-[#a9a3c9]">{cit.text}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function AssistantMessage({ msg, onOpenCitation, onRetry }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(msg.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Ignore clipboard permission failure
    }
  }

  const processed = linkifyCitations(msg.content, msg.citations)

  return (
    <div className="flex items-start gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 shadow-md shadow-violet-500/25">
        <Sparkles className="h-4 w-4 text-white" />
      </div>

      <div
        className={`min-w-0 max-w-[88%] rounded-2xl rounded-tl-sm px-4 py-3 ${
          msg.error
            ? 'border border-rose-400/35 bg-rose-500/15 text-rose-100'
            : 'glass text-[#f4f2ff]'
        }`}
      >
        {msg.error ? (
          <div className="space-y-2 text-sm">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <p className="leading-relaxed">{msg.content}</p>
            </div>
            {msg.retryQuestion && (
              <Button size="sm" variant="secondary" onClick={() => onRetry(msg.retryQuestion)}>
                <RotateCcw className="h-3.5 w-3.5" /> Retry
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="prose prose-invert max-w-none text-sm leading-[1.75] text-[#f4f2ff]">
              <Markdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children }) => <h1 className="mt-3 mb-1.5 text-base font-bold text-[#f4f2ff]">{children}</h1>,
                  h2: ({ children }) => <h2 className="mt-3 mb-1.5 text-sm font-bold text-[#f4f2ff]">{children}</h2>,
                  h3: ({ children }) => <h3 className="mt-2.5 mb-1 text-sm font-semibold text-[#c4b5fd]">{children}</h3>,
                  p: ({ children }) => <p className="mb-2 last:mb-0 leading-[1.75]">{children}</p>,
                  ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5">{children}</ul>,
                  ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5">{children}</ol>,
                  blockquote: ({ children }) => (
                    <blockquote className="my-2 border-l-2 border-violet-400/60 pl-3 text-[#a9a3c9] italic">
                      {children}
                    </blockquote>
                  ),
                  code: ({ inline, children, ...props }) =>
                    inline ? (
                      <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-[#c4b5fd]" {...props}>
                        {children}
                      </code>
                    ) : (
                      <pre className="my-2 overflow-x-auto rounded-xl border border-white/10 bg-[#08041a]/80 p-3 text-xs text-[#f4f2ff]">
                        <code {...props}>{children}</code>
                      </pre>
                    ),
                  table: ({ children }) => (
                    <div className="my-2 overflow-x-auto rounded-xl border border-white/10">
                      <table className="w-full border-collapse text-left text-xs">{children}</table>
                    </div>
                  ),
                  th: ({ children }) => (
                    <th className="border-b border-white/15 bg-white/8 px-3 py-2 font-semibold text-[#c4b5fd]">
                      {children}
                    </th>
                  ),
                  td: ({ children }) => (
                    <td className="border-b border-white/8 px-3 py-2 text-[#f4f2ff]">{children}</td>
                  ),
                  a: ({ href, children }) => {
                    if (href && href.startsWith('#cite-')) {
                      const num = Number(href.slice('#cite-'.length))
                      const cit = msg.citations?.find((c) => c.n === num)
                      if (cit) {
                        return (
                          <button
                            type="button"
                            onClick={() => onOpenCitation(cit)}
                            className="mx-0.5 inline-flex h-4 min-w-[1.1rem] -translate-y-0.5 items-center justify-center rounded-md bg-violet-500/35 px-1 text-[10px] font-bold text-[#e9d5ff] ring-1 ring-violet-400/40 hover:bg-violet-500/55 cursor-pointer"
                            title={`${cit.source_name} (${cit.label})`}
                          >
                            {children}
                          </button>
                        )
                      }
                    }
                    return (
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#c4b5fd] underline hover:text-white"
                      >
                        {children}
                      </a>
                    )
                  },
                }}
              >
                {processed}
              </Markdown>
            </div>

            <div className="mt-2 flex items-center justify-end">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#a9a3c9] hover:bg-white/8 hover:text-[#f4f2ff] cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-300" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <CitationList citations={msg.citations} onOpenCitation={onOpenCitation} />
          </>
        )}
      </div>
    </div>
  )
}

export function ChatPanel({ onOpenCitation, onFocusSources }) {
  const {
    notebookId,
    selectedIds,
    language,
    messages,
    loadingMessages,
    setMessages,
    clearMessages,
  } = useWorkspace()

  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)
  const [showJump, setShowJump] = useState(false)

  const abortRef = useRef(null)
  const scrollRef = useRef(null)
  const textareaRef = useRef(null)
  const userScrolledUpRef = useRef(false)

  // Fetch suggestions when sources are selected, chat is empty, or selection/language changes
  const selectedKey = selectedIds.join(',')
  useEffect(() => {
    if (selectedIds.length === 0 || messages.length > 0 || loadingMessages) {
      setSuggestions([])
      return undefined
    }
    const ctrl = new AbortController()
    setLoadingSuggestions(true)

    post(
      '/api/suggestions',
      { source_ids: selectedIds, language, notebook_id: notebookId },
      { signal: ctrl.signal }
    )
      .then((data) => {
        setSuggestions(Array.isArray(data?.questions) ? data.questions : [])
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setSuggestions([])
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoadingSuggestions(false)
      })

    return () => ctrl.abort()
  }, [selectedKey, language, messages.length, loadingMessages, notebookId, selectedIds])

  // Auto-scroll to newest message unless user scrolled up
  const scrollToBottom = useCallback((behavior = 'smooth') => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior })
    userScrolledUpRef.current = false
    setShowJump(false)
  }, [])

  useEffect(() => {
    if (!userScrolledUpRef.current) {
      scrollToBottom('smooth')
    }
  }, [messages.length, sending, scrollToBottom])

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    const isUp = distanceFromBottom > 80
    userScrolledUpRef.current = isUp
    setShowJump(isUp)
  }

  // Auto-grow textarea up to ~6 lines
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`
  }, [input])

  const sendQuestion = async (rawQuestion) => {
    const clean = rawQuestion.trim()
    if (!clean || clean.length > MAX_QUESTION_CHARS || selectedIds.length === 0 || sending) return

    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: clean,
      citations: [],
    }

    const history = messages
      .filter((m) => !m.error)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }))

    setMessages((prev) => [...prev, userMsg].slice(-MAX_MESSAGES))
    setInput('')
    setSending(true)
    userScrolledUpRef.current = false

    const ctrl = new AbortController()
    abortRef.current = ctrl

    try {
      const res = await post(
        '/api/chat',
        {
          source_ids: selectedIds,
          question: clean,
          history,
          language,
          notebook_id: notebookId,
        },
        { signal: ctrl.signal }
      )
      const assistantMsg = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        citations: res.citations || [],
      }
      setMessages((prev) => [...prev, assistantMsg].slice(-MAX_MESSAGES))
    } catch (err) {
      if (err.name === 'AbortError') {
        // Remove the pending user message on Stop
        setMessages((prev) => prev.filter((m) => m.id !== userMsg.id))
        return
      }
      const msgText = err.message || 'Unable to get an answer.'
      const busyHint =
        msgText.includes('502') || msgText.includes('503') || msgText.toLowerCase().includes('busy')
          ? msgText
          : `${msgText}${msgText.endsWith('.') ? '' : '.'} (If the AI service is busy, please try again.)`
      const errMsg = {
        id: `e_${Date.now()}`,
        role: 'assistant',
        content: busyHint,
        citations: [],
        error: true,
        retryQuestion: clean,
      }
      setMessages((prev) => [...prev, errMsg].slice(-MAX_MESSAGES))
    } finally {
      abortRef.current = null
      setSending(false)
    }
  }

  const handleStop = () => {
    abortRef.current?.abort()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendQuestion(input)
    }
  }

  const handleClear = async () => {
    try {
      await clearMessages()
    } finally {
      setClearOpen(false)
    }
  }

  const noSources = selectedIds.length === 0
  const overLimit = input.length > MAX_QUESTION_CHARS

  return (
    <section className="glass relative flex h-full min-w-0 flex-1 flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-[#f4f2ff]">Chat</h2>
          <button
            type="button"
            onClick={onFocusSources}
            className="cursor-pointer lg:cursor-default"
          >
            <Badge tone={noSources ? 'neutral' : 'violet'}>
              {selectedIds.length} {selectedIds.length === 1 ? 'source' : 'sources'} selected
            </Badge>
          </button>
        </div>

        <IconButton
          aria-label="Clear chat"
          disabled={messages.length === 0 || sending}
          onClick={() => setClearOpen(true)}
          className="h-8 w-8"
        >
          <Trash2 className="h-4 w-4" />
        </IconButton>
      </div>

      {/* Messages area */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 space-y-4 overflow-y-auto p-4"
      >
        {loadingMessages && messages.length === 0 ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-12 w-2/3 ml-auto rounded-2xl" />
            <Skeleton className="h-20 w-4/5 rounded-2xl" />
            <Skeleton className="h-10 w-1/2 ml-auto rounded-2xl" />
          </div>
        ) : noSources && messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <EmptyState
              icon={<MessageSquare className="h-5 w-5" />}
              title="Select sources to start chatting"
              description="Check one or more sources on the left to ask questions and get cited answers."
              className="max-w-md border-white/10 bg-transparent"
            />
          </div>
        ) : messages.length === 0 ? (
          <div className="mx-auto flex max-w-lg flex-col items-center justify-center py-8 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-indigo-500/25 border border-violet-400/30 text-[#c4b5fd]">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-[#f4f2ff]">Ready to explore your sources</h3>
            <p className="mt-1 text-xs text-[#a9a3c9]">
              Ask anything in English or हिन्दी, or try one of these suggestions:
            </p>

            {loadingSuggestions ? (
              <div className="mt-5 w-full space-y-2">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-5/6 mx-auto" />
                <Skeleton className="h-9 w-4/5 mx-auto" />
              </div>
            ) : suggestions.length > 0 ? (
              <div className="mt-5 flex w-full flex-col gap-2">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendQuestion(q)}
                    className="rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-left text-xs text-[#f4f2ff] transition-colors hover:border-violet-400/45 hover:bg-violet-500/15 cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <>
            {messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-violet-500 to-indigo-500 px-4 py-2.5 text-sm leading-[1.75] text-white shadow-lg shadow-violet-500/20">
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  </div>
                </div>
              ) : (
                <AssistantMessage
                  key={msg.id}
                  msg={msg}
                  onOpenCitation={onOpenCitation}
                  onRetry={sendQuestion}
                />
              )
            )}
            {sending && <TypingIndicator />}
          </>
        )}
      </div>

      {/* Jump to latest */}
      {showJump && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => scrollToBottom('smooth')}
            className="pointer-events-auto shadow-lg"
          >
            <ArrowDown className="h-3.5 w-3.5" /> Jump to latest
          </Button>
        </div>
      )}

      {/* Composer */}
      <div className="border-t border-white/10 bg-white/3 p-3">
        <div className="glass flex items-end gap-2 rounded-2xl px-3 py-2">
          <textarea
            ref={textareaRef}
            rows={1}
            disabled={noSources || sending}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              noSources ? 'Select at least one source to ask a question…' : 'Ask anything about your sources…'
            }
            aria-label="Ask a question"
            className="max-h-36 flex-1 resize-none bg-transparent py-1.5 text-sm leading-relaxed text-[#f4f2ff] placeholder:text-[#a9a3c9]/65 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />

          {sending ? (
            <Button
              variant="danger"
              size="sm"
              onClick={handleStop}
              aria-label="Stop generating"
              className="shrink-0"
            >
              <Square className="h-3.5 w-3.5 fill-current" /> Stop
            </Button>
          ) : (
            <Button
              size="sm"
              disabled={noSources || !input.trim() || overLimit}
              onClick={() => sendQuestion(input)}
              aria-label="Send message"
              className="shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        {(input.length > 1500 || noSources) && (
          <div className="mt-1.5 flex items-center justify-between px-1 text-[11px]">
            <span className="text-[#a9a3c9]">
              {noSources ? 'Select sources in the Sources panel to enable chat.' : 'Enter to send · Shift+Enter for new line'}
            </span>
            {input.length > 1500 && (
              <span className={overLimit ? 'text-rose-300' : 'text-[#a9a3c9]'}>
                {input.length} / {MAX_QUESTION_CHARS}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Clear chat modal */}
      <Modal
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title="Clear chat"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-[#a9a3c9]">
          Clear your conversation history? This cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => setClearOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={handleClear}>
            Clear chat
          </Button>
        </div>
      </Modal>
    </section>
  )
}
