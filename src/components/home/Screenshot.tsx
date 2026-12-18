/**
 * A screenshot of the app in a quiet window frame. The frame is three dots and
 * an address, enough to say "this is the product" without dressing it up.
 */
interface ScreenshotProps {
  src: string
  alt: string
  path: string
  width: number
  height: number
  className?: string
  eager?: boolean
}

const asset = (name: string) => `${import.meta.env.BASE_URL}screens/${name}`

function Screenshot({ src, alt, path, width, height, className = '', eager }: ScreenshotProps) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-line bg-card shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] ${className}`}
    >
      <div className={'flex items-center gap-3 border-b border-line px-4 py-2.5'}>
        <span aria-hidden className={'flex gap-1.5'}>
          <span className={'h-2.5 w-2.5 rounded-full bg-line-strong'} />
          <span className={'h-2.5 w-2.5 rounded-full bg-line'} />
          <span className={'h-2.5 w-2.5 rounded-full bg-line'} />
        </span>
        <span className={'truncate text-xs text-ink-subtle'}>statpitch{path}</span>
      </div>
      <img
        src={asset(src)}
        alt={alt}
        width={width}
        height={height}
        loading={eager ? 'eager' : 'lazy'}
        decoding='async'
        className={'block h-auto w-full'}
      />
    </div>
  )
}

export default Screenshot
