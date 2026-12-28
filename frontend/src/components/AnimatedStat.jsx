import { useCountUp } from '../hooks/useCountUp'

export default function AnimatedStat({ value, label, suffix = '', decimals = 0, icon }) {
  const { value: displayValue, ref } = useCountUp(value, 2000, { decimals, suffix })

  return (
    <div ref={ref} className="text-center md:text-left">
      <div className="flex items-center justify-center md:justify-start gap-1.5">
        {icon && <span className="text-lg md:text-2xl">{icon}</span>}
        <div className="text-xl md:text-3xl font-bold tabular-nums">
          {displayValue}
          {suffix && <span className="text-accent-300">{suffix}</span>}
        </div>
      </div>
      <div className="text-[10px] md:text-sm text-brand-200 mt-0.5">{label}</div>
    </div>
  )
}
