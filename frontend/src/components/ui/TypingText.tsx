import { useEffect, useState } from 'react'
import { usePageMotionStarted } from '../../utils/pageMotionGate'

interface TypingTextProps {
  text: string
  speedMs?: number
  delayMs?: number
  className?: string
  showCursor?: boolean
}

export default function TypingText({
  text,
  speedMs = 24,
  delayMs = 0,
  className = '',
  showCursor = true,
}: TypingTextProps) {
  const [displayed, setDisplayed] = useState('')
  const [isDone, setIsDone] = useState(false)
  const ready = usePageMotionStarted()

  useEffect(() => {
    setDisplayed('')
    setIsDone(false)
    if (!ready) return
    if (!text) {
      setIsDone(true)
      return
    }

    let index = 0
    let intervalId: ReturnType<typeof setInterval> | null = null

    const startTimeout = setTimeout(() => {
      intervalId = setInterval(() => {
        index += 1
        setDisplayed(text.slice(0, index))
        if (index >= text.length) {
          if (intervalId) clearInterval(intervalId)
          setIsDone(true)
        }
      }, speedMs)
    }, delayMs)

    return () => {
      clearTimeout(startTimeout)
      if (intervalId) clearInterval(intervalId)
    }
  }, [text, speedMs, delayMs, ready])

  return (
    <span className={className}>
      {displayed}
      {showCursor && !isDone && (
        <span className="inline-block w-[2px] h-[0.9em] align-middle ml-0.5 bg-current animate-pulse" />
      )}
    </span>
  )
}
