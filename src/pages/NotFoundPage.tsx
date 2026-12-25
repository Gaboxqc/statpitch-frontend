import { Link } from 'react-router'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

/**
 * The host sends every address to the app, so an unknown one is answered here.
 * The address itself is not repeated back: it is whatever somebody typed.
 */
function NotFoundPage() {
  useDocumentTitle('Page not found')

  return (
    <div className={'measure flex flex-col items-start gap-4 pt-16 pb-28 lg:pt-24'}>
      <h1 className={'text-2xl font-bold tracking-tight'}>Page not found</h1>
      <p className={'max-w-xl text-base text-ink-muted'}>
        There is nothing at this address. The link may be mistyped, or the page may have moved.
      </p>
      <Link
        to={'/'}
        className={
          'mt-2 inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-[filter,transform] duration-200 hover:brightness-110 active:scale-[0.98]'
        }
      >
        Go to the home page
      </Link>
    </div>
  )
}

export default NotFoundPage
