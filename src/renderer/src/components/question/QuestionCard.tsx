import LatexText from '../LatexText'

interface QuestionCardProps {
  /** Phrases de la question, déjà découpées par la page. */
  sentences: string[]
  /** Nombre de phrases actuellement révélées (1 au minimum). */
  visible: number
  /** URL de l'image associée (affichée à gauche si présente). */
  imageUrl?: string | null
}

/**
 * Classe CSS d'une phrase selon sa position par rapport à la révélation :
 *  - la phrase en cours d'affichage est surlignée (highlight) ;
 *  - les phrases pas encore révélées sont invisibles (hidden) mais gardent leur
 *    place : la carte garde ainsi sa taille, quelle que soit la progression.
 */
function sentenceClass(index: number, visible: number): string {
  if (index === visible - 1) return 'sentence highlight'
  if (index >= visible) return 'sentence hidden'
  return 'sentence'
}

/**
 * Carte de question : à l'image du mobile, elle n'affiche QUE le texte de la
 * question, révélé phrase par phrase. Les infos (thème, maîtrise, source,
 * dates…) ne sont plus sur la carte : elles vivent dans le menu Détails du
 * header. Chaque phrase passe par <LatexText> : les segments $..$ / $$..$$
 * sont rendus en KaTeX, le reste en texte natif.
 */
function QuestionCard({ sentences, visible, imageUrl }: QuestionCardProps): React.JSX.Element {
  return (
    <article className="question-card" style={{ paddingBottom: imageUrl ? 0 : undefined }}>
      <div
        style={{
          display: 'flex',
          gap: 'var(--spacing-4)',
          alignItems: 'center',
          minHeight: 0,
          flex: imageUrl ? 1 : undefined
        }}
      >
        {imageUrl ? (
          <div>
            <img
              className="question-image"
              src={imageUrl}
              alt="Illustration de la question"
              style={{
                display: 'block',
                flex: '0 1 50%',
                width: '100%',
                maxWidth: '50%',
                maxHeight: '100%',
                height: '100%',
                objectFit: 'contain',
                borderRadius: 'var(--radius-sm)',
                alignSelf: 'center'
              }}
            />
            <div style={{ width: 30 }} />
          </div>
        ) : null}
        <p className="question-text" spellCheck={false} style={{ margin: 0, flex: 1, alignSelf: 'center' }}>
          {sentences.map((sentence, index) => (
            <LatexText key={index} className={sentenceClass(index, visible)}>
              {`${sentence} `}
            </LatexText>
          ))}
        </p>
      </div>
    </article>
  )
}

export default QuestionCard
