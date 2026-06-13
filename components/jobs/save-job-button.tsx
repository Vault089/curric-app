// @ts-nocheck
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Bookmark, BookmarkCheck, Loader2 } from 'lucide-react'

interface SaveJobButtonProps {
  jobId: string
  initialSaved: boolean
}

export function SaveJobButton({ jobId, initialSaved }: SaveJobButtonProps) {
  const [isSaved, setIsSaved] = useState(initialSaved)
  const [isLoading, setIsLoading] = useState(false)

  const handleToggle = async () => {
    setIsLoading(true)
    try {
      const method = isSaved ? 'DELETE' : 'POST'
      const response = await fetch('/api/saved-jobs', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: jobId }),
      })

      if (response.ok) {
        setIsSaved(!isSaved)
      }
    } catch (err) {
      console.error('Failed to toggle save:', err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Button
      variant="outline"
      className="w-full"
      onClick={handleToggle}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
      ) : isSaved ? (
        <BookmarkCheck className="h-4 w-4 mr-2" />
      ) : (
        <Bookmark className="h-4 w-4 mr-2" />
      )}
      {isSaved ? 'Saved' : 'Save Job'}
    </Button>
  )
}
