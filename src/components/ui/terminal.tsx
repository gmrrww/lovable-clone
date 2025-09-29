"use client"

import {
  Children,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { motion, MotionProps, useInView } from "framer-motion"
import { cn } from "@/lib/utils"

interface SequenceContextValue {
  completeItem: (index: number) => void
  activeIndex: number
  sequenceStarted: boolean
}

const SequenceContext = createContext<SequenceContextValue | null>(null)

const useSequence = () => useContext(SequenceContext)

const ItemIndexContext = createContext<number | null>(null)
const useItemIndex = () => useContext(ItemIndexContext)

interface AnimatedSpanProps extends MotionProps {
  children: React.ReactNode
  delay?: number
  className?: string
  startOnView?: boolean
}

export const AnimatedSpan = ({
  children,
  delay = 0,
  className,
  startOnView = false,
  ...props
}: AnimatedSpanProps) => {
  const elementRef = useRef<HTMLDivElement | null>(null)
  const isInView = useInView(elementRef as React.RefObject<Element>, {
    amount: 0.3,
    once: true,
  })

  const sequence = useSequence()
  const itemIndex = useItemIndex()
  const [hasStarted, setHasStarted] = useState(false)

  useEffect(() => {
    if (!sequence || itemIndex === null) return
    if (!sequence.sequenceStarted) return
    if (hasStarted) return
    if (sequence.activeIndex === itemIndex) {
      setHasStarted(true)
    }
  }, [sequence?.activeIndex, sequence?.sequenceStarted, hasStarted, itemIndex, sequence])

  const shouldAnimate = sequence ? hasStarted : startOnView ? isInView : true

  return (
    <motion.div
      ref={elementRef}
      initial={{ opacity: 0, y: -5 }}
      animate={shouldAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: -5 }}
      transition={{ duration: 0.3, delay: sequence ? 0 : delay / 1000 }}
      className={cn("grid text-sm font-mono tracking-tight text-gits-cyan", className)}
      onAnimationComplete={() => {
        if (!sequence) return
        if (itemIndex === null) return
        sequence.completeItem(itemIndex)
      }}
      {...props}
    >
      {children}
    </motion.div>
  )
}

interface TypingAnimationProps extends MotionProps {
  children: string
  className?: string
  duration?: number
  delay?: number
  as?: React.ElementType
  startOnView?: boolean
  prompt?: boolean
}

export const TypingAnimation = ({
  children,
  className,
  duration = 40,
  delay = 0,
  as: Component = "span",
  startOnView = true,
  prompt = false,
  ...props
}: TypingAnimationProps) => {
  if (typeof children !== "string") {
    throw new Error("TypingAnimation: children must be a string")
  }

  const MotionComponent = useMemo(
    () =>
      motion.create(Component, {
        forwardMotionProps: true,
      }),
    [Component]
  )

  const [displayedText, setDisplayedText] = useState<string>("")
  const [started, setStarted] = useState(false)
  const [showCursor, setShowCursor] = useState(true)
  const elementRef = useRef<HTMLElement | null>(null)
  const isInView = useInView(elementRef as React.RefObject<Element>, {
    amount: 0.3,
    once: true,
  })

  const sequence = useSequence()
  const itemIndex = useItemIndex()

  useEffect(() => {
    if (sequence && itemIndex !== null) {
      if (!sequence.sequenceStarted) return
      if (started) return
      if (sequence.activeIndex === itemIndex) {
        setStarted(true)
      }
      return
    }

    if (!startOnView) {
      const startTimeout = setTimeout(() => setStarted(true), delay)
      return () => clearTimeout(startTimeout)
    }

    if (!isInView) return

    const startTimeout = setTimeout(() => setStarted(true), delay)
    return () => clearTimeout(startTimeout)
  }, [
    delay,
    startOnView,
    isInView,
    started,
    sequence?.activeIndex,
    sequence?.sequenceStarted,
    itemIndex,
    sequence,
  ])

  useEffect(() => {
    if (!started) return

    let i = 0
    const typingEffect = setInterval(() => {
      if (i < children.length) {
        setDisplayedText(children.substring(0, i + 1))
        i++
      } else {
        clearInterval(typingEffect)
        setShowCursor(false)
        if (sequence && itemIndex !== null) {
          sequence.completeItem(itemIndex)
        }
      }
    }, duration)

    return () => {
      clearInterval(typingEffect)
    }
  }, [children, duration, started, itemIndex, sequence])

  // Blinking cursor effect
  useEffect(() => {
    if (!showCursor) return
    const cursorInterval = setInterval(() => {
      setShowCursor(prev => !prev)
    }, 500)
    return () => clearInterval(cursorInterval)
  }, [showCursor])

  const promptPrefix = prompt ? "root@qni_007:~$ " : ""
  const cursor = showCursor && displayedText.length === children.length ? "█" : ""

  return (
    <MotionComponent
      ref={elementRef}
      className={cn("text-sm font-mono tracking-tight text-gits-cyan", className)}
      {...props}
    >
      <span className="text-gits-green">{promptPrefix}</span>
      {displayedText}
      <span className="animate-pulse text-gits-cyan">{cursor}</span>
    </MotionComponent>
  )
}

interface TerminalProps {
  children: React.ReactNode
  className?: string
  sequence?: boolean
  startOnView?: boolean
  title?: string
}

export const Terminal = ({
  children,
  className,
  sequence = true,
  startOnView = true,
  title = "",
}: TerminalProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const isInView = useInView(containerRef as React.RefObject<Element>, {
    amount: 0.3,
    once: true,
  })

  const [activeIndex, setActiveIndex] = useState(0)
  const sequenceHasStarted = sequence ? !startOnView || isInView : false

  const contextValue = useMemo<SequenceContextValue | null>(() => {
    if (!sequence) return null
    return {
      completeItem: (index: number) => {
        setActiveIndex((current) => (index === current ? current + 1 : current))
      },
      activeIndex,
      sequenceStarted: sequenceHasStarted,
    }
  }, [sequence, activeIndex, sequenceHasStarted])

  const wrappedChildren = useMemo(() => {
    if (!sequence) return children
    const array = Children.toArray(children)
    return array.map((child, index) => (
      <ItemIndexContext.Provider key={index} value={index}>
        {child as React.ReactNode}
      </ItemIndexContext.Provider>
    ))
  }, [children, sequence])

  const content = (
    <div
      ref={containerRef}
      className={cn(
        "relative border-2 border-gits-cyan bg-gits-dark backdrop-blur-sm",
        "shadow-[0_0_20px_rgba(0,255,209,0.3)] rounded-lg overflow-hidden",
        "before:absolute before:inset-0 before:bg-gradient-to-b before:from-transparent before:via-gits-cyan/5 before:to-transparent",
        "before:animate-pulse before:pointer-events-none",
        className
      )}
    >
      {/* Terminal Header */}
      <div className="bg-gits-dark-secondary border-b border-gits-cyan/30 p-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(255,0,0,0.6)]"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500 shadow-[0_0_8px_rgba(255,255,0,0.6)]"></div>
            <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(0,255,0,0.6)]"></div>
          </div>
          {title && (
            <span className="text-xs font-mono text-gits-cyan/80 tracking-wider">
              {title}
            </span>
          )}
        </div>
        <div className="text-xs font-mono text-gits-green">
          ● SECURE CONNECTION
        </div>
      </div>

      {/* Terminal Content */}
      <div className="p-4 bg-gits-dark font-mono text-sm relative">
        {/* Scan lines effect */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gits-cyan/5 to-transparent opacity-20 pointer-events-none animate-pulse"></div>

        <code className="block space-y-2 relative z-10">{wrappedChildren}</code>
      </div>
    </div>
  )

  if (!sequence) return content

  return (
    <SequenceContext.Provider value={contextValue}>
      {content}
    </SequenceContext.Provider>
  )
}

// System status components for cyberpunk feel
export const SystemStatus = ({
  status = "ONLINE",
  className
}: {
  status?: "ONLINE" | "LOADING" | "ERROR" | "STANDBY"
  className?: string
}) => {
  const statusColors = {
    ONLINE: "text-gits-green",
    LOADING: "text-gits-amber",
    ERROR: "text-gits-red",
    STANDBY: "text-gits-cyan/60"
  }

  const statusSymbols = {
    ONLINE: "●",
    LOADING: "◐",
    ERROR: "✕",
    STANDBY: "○"
  }

  return (
    <span className={cn("font-mono text-xs", statusColors[status], className)}>
      <span className="animate-pulse">{statusSymbols[status]}</span> SYSTEM {status}
    </span>
  )
}

export const ProgressBar = ({
  value,
  max = 100,
  label = "PROGRESS",
  className
}: {
  value: number
  max?: number
  label?: string
  className?: string
}) => {
  const percentage = Math.round((value / max) * 100)
  const barWidth = Math.min(percentage, 100)

  return (
    <div className={cn("font-mono text-xs space-y-1", className)}>
      <div className="flex justify-between text-gits-cyan">
        <span>{label}:</span>
        <span>{percentage}%</span>
      </div>
      <div className="w-full bg-gits-dark-secondary border border-gits-cyan/30 h-2 relative overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-gits-cyan to-gits-green transition-all duration-300 relative"
          style={{ width: `${barWidth}%` }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse"></div>
        </div>
      </div>
    </div>
  )
}