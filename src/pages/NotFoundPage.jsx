import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../components/ui'

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-8xl font-medium tracking-tight text-[var(--accent)]">404</p>
      <h1 className="mt-6 text-3xl font-medium text-[#efeff3]">A little off the reading list.</h1>
      <p className="my-5 text-base leading-8 text-slate-300">
        This page isn&apos;t in our sources. Let&apos;s get you back to a familiar place.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/app">
          <Button>
            <ArrowLeft className="h-4 w-4" />
            Back to notebooks
          </Button>
        </Link>
        <Link to="/">
          <Button variant="secondary">Discover DocuMind</Button>
        </Link>
      </div>
    </main>
  )
}
