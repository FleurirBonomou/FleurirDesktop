import LatexText from './LatexText'

interface QuestionDetailsProps {
  title: string
  text: string | undefined
  minLines?: number
}

function QuestionDetails({ title, text, minLines }: QuestionDetailsProps): React.JSX.Element {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        margin: 'var(--spacing-3)'
      }}
    >
      <span className="card-subtext">{title}</span>
      <div
        style={
          minLines != null
            ? { minHeight: `calc(${minLines} * 1.6 * var(--font-size-md))` }
            : undefined
        }
      >
        <LatexText className="card-secondary-label">
          {text === undefined ? 'Sélectionner un cours' : text}
        </LatexText>
      </div>
    </div>
  )
}

interface QuestionCardProps {
  courseName: string | undefined
  source: string
  question: string
  answer: string
  history: string
  showAnswer: boolean
  imageUrl?: string | null
}

function QuestionCard({
  courseName,
  source,
  question,
  answer,
  history,
  showAnswer,
  imageUrl
}: QuestionCardProps): React.JSX.Element {
  return (
    <div className="card" style={{ width: '100%', flex: 1, padding: 'var(--spacing-5)' }}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          borderBottom: '1px solid var(--md-sys-color-outline)',
          padding: 'var(--spacing-3)',
          justifyContent: 'space-between'
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'baseline',
            marginBottom: 'var(--spacing-3)'
          }}
        >
          <span style={{ paddingRight: 'var(--spacing-2)' }} className="card-subtext">
            Cours
          </span>
          <LatexText className="latex-preview-text">{courseName ? courseName : ''}</LatexText>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'baseline'
          }}
        >
          <span style={{ paddingRight: 'var(--spacing-2)' }} className="card-subtext">
            Source
          </span>
          <LatexText className="latex-preview-text">{source}</LatexText>
        </div>
      </div>

      <QuestionDetails title="Question" text={question} minLines={4} />
      {showAnswer && (
        <>
          <QuestionDetails title="Réponse" text={answer} minLines={1} />
          <QuestionDetails title="Historique" text={history} minLines={1} />
        </>
      )}
      {imageUrl && (
        <div style={{ margin: 'var(--spacing-3)' }}>
          <img
            src={imageUrl}
            alt="Illustration"
            style={{
              display: 'block',
              width: '100%',
              maxHeight: 320,
              objectFit: 'contain',
              borderRadius: 'var(--radius-md)'
            }}
          />
        </div>
      )}
    </div>
  )
}

export default QuestionCard
