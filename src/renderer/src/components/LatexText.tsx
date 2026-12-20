import { useMemo } from 'react'
import katex from 'katex'
import Prism from 'prismjs'
import 'prismjs/components/prism-markup-templating.js'
import 'prismjs/components/prism-javascript.js'
import 'prismjs/components/prism-typescript.js'
import 'prismjs/components/prism-jsx.js'
import 'prismjs/components/prism-tsx.js'
import 'prismjs/components/prism-python.js'
import 'prismjs/components/prism-json.js'
import 'prismjs/components/prism-bash.js'
import 'prismjs/components/prism-css.js'
import 'prismjs/components/prism-markdown.js'
import 'prismjs/components/prism-sql.js'
import { parseLatexSegments, type LatexSegment } from '../lib/latexSegments'

interface LatexTextProps {
  /* Text with LaTeX, code or an image */
  children: string
  /* className for encapsulating span */
  className?: string
  /* Render block segments as inline for one-line previews */
  compact?: boolean
}

/**
 * Render a rich segment
 * - $...$ -> KaTeX inline
 * - $$...$$ -> KaTeX with (displayMode: 'true') centered in a bloc
 * - ```lang ... ``` -> code bloc highlighted with Prism
 */
export default function LatexText({
  children,
  className,
  compact = false
}: LatexTextProps): React.JSX.Element {
  const segments = useMemo(() => parseLatexSegments(children), [children])

  // No rich segment, no imbricated span
  if (segments.length === 1 && segments[0].type === 'text') {
    return <span className={className}>{segments[0].content}</span>
  }

  // help the tree-shaker / readability: renderer of the mixed segments
  return (
    <span className={className}>
      {segments.map((seg, i) => (
        <RichSegmentNode key={i} segment={seg} compact={compact} />
      ))}
    </span>
  )
}

/* One segment rendered : text, KaTeX, code Prism or image */
function RichSegmentNode({
  segment,
  compact
}: {
  segment: LatexSegment
  compact: boolean
}): React.JSX.Element | string {
  switch (segment.type) {
    case 'text':
      return segment.content
    case 'latex-inline':
      return (
        <span
          className="latex-segment"
          dangerouslySetInnerHTML={{
            __html: renderLatex(segment.content, false)
          }}
        />
      )
    case 'latex-block':
      if (compact) {
        return (
          <span
            className="latex-segment"
            dangerouslySetInnerHTML={{
              __html: renderLatex(segment.content, false)
            }}
          />
        )
      }
      return (
        <div
          className="latex-segment latex-block"
          dangerouslySetInnerHTML={{
            __html: renderLatex(segment.content, true)
          }}
        />
      )
    case 'code':
      if (compact) {
        return <code className="code-inline">{segment.content}</code>
      }
      return (
        <pre className="code-block">
          <code
            className={segment.language ? `language-${segment.language}` : undefined}
            dangerouslySetInnerHTML={{ __html: renderCode(segment.content, segment.language) }}
          />
        </pre>
      )
    case 'code-inline':
      return <code className="code-inline">{segment.content}</code>
    case 'image':
      if (compact) {
        return <span className="content-image-placeholder">[image]</span>
      }
      return (
        <img
          className="content-image"
          src={toRenderableImageSrc(segment.content)}
          alt={segment.alt ?? ''}
        />
      )
  }
}

/** Convert an image URL as an printable URL */
function toRenderableImageSrc(src: string): string {
  if (!src.startsWith('file://')) return src
  const absPath = src.slice('file://'.length)
  return `fleuri-file://local/?path=${encodeURIComponent(absPath)}`
}

/* Render a Latex expression in HTML */
function renderLatex(expression: string, displayMode: boolean): string {
  return katex.renderToString(expression, {
    displayMode,
    throwOnError: false,
    errorColor: '#ff6b6b'
  })
}

/* Render highlighted code with Prism */
function renderCode(code: string, language?: string): string {
  const lang = language?.toLowerCase() ?? ''
  const grammar = lang ? Prism.languages[lang] : null
  if (!grammar) {
    return escapeHtml(code)
  }
  try {
    return Prism.highlight(code, grammar, lang)
  } catch {
    return escapeHtml(code)
  }
}

/* Escap the HTML for print without Prism */
function escapeHtml(code: string): string {
  return code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
