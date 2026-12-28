export default function Loader({ text = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 md:py-16">
      <div className="w-10 h-10 md:w-12 md:h-12 border-4 border-brand-200 border-t-brand-700 rounded-full animate-spin"></div>
      <p className="mt-3 md:mt-4 text-brand-600 text-xs md:text-sm font-medium">{text}</p>
    </div>
  )
}
