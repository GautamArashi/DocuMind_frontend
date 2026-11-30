import { Component } from 'react'
import { AlertTriangle, Home, RotateCcw } from 'lucide-react'
import { Button } from './Button'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error('Uncaught UI error:', error, info)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
    if (typeof this.props.onReset === 'function') {
      this.props.onReset()
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const { compact = false, panelName } = this.props

    if (compact) {
      return (
        <div
          role="alert"
          className="glass flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-rose-300">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#f4f2ff]">
              {panelName ? `${panelName} ran into an error` : 'Something went wrong'}
            </p>
            <p className="text-xs text-[#a9a3c9]">
              Try reloading this panel or refreshing the page.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={this.handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reload
          </Button>
        </div>
      )
    }

    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div
          role="alert"
          className="glass-strong w-full max-w-md space-y-5 p-8 text-center"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-rose-300">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-[#f4f2ff]">Something went wrong</h1>
            <p className="text-sm text-[#a9a3c9]">
              An unexpected error occurred while rendering this view.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button variant="primary" size="sm" onClick={() => window.location.reload()}>
              <RotateCcw className="h-4 w-4" />
              Reload
            </Button>
            <a
              href="/app"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-[#f4f2ff] hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-violet-400"
            >
              <Home className="h-3.5 w-3.5" />
              Back to home
            </a>
          </div>
        </div>
      </div>
    )
  }
}
