import type { FreeFixture } from '../../types/api'

/**
 * Why the model prefers an outcome, in two or three sentences.
 *
 * The text is shown as it arrives and as plain text: an AI model can have
 * written it. The API has already checked it against the chances on this page.
 */
function WrittenExplanation({ fixture }: { fixture: FreeFixture }) {
  if (!fixture.explanation_text) return null

  return (
    <section className={'mt-8 flex w-full flex-col gap-2'}>
      <h3 className={'eyebrow text-ink-subtle'}>Why the model thinks so</h3>
      <p className={'max-w-prose text-sm leading-relaxed text-ink'}>{fixture.explanation_text}</p>
      {fixture.explanation_source === 'llm' && (
        <p className={'text-xs text-ink-subtle'}>Written by AI from the model&rsquo;s numbers.</p>
      )}
    </section>
  )
}

export default WrittenExplanation
