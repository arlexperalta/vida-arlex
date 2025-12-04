import { useEffect, useState } from 'react'

/**
 * Hook para animar números con efecto count-up
 */
export function useCountUp(end, duration = 1000, start = 0) {
  const [count, setCount] = useState(start)

  useEffect(() => {
    let startTime
    let animationFrame

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp
      const progress = timestamp - startTime
      const percentage = Math.min(progress / duration, 1)

      // Ease out cubic para una animación suave
      const easeOut = 1 - Math.pow(1 - percentage, 3)
      const current = start + (end - start) * easeOut

      setCount(current)

      if (percentage < 1) {
        animationFrame = requestAnimationFrame(animate)
      }
    }

    animationFrame = requestAnimationFrame(animate)

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame)
      }
    }
  }, [end, duration, start])

  return Math.floor(count)
}
