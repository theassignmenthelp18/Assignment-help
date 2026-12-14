import { FaCheckCircle, FaExclamationCircle } from 'react-icons/fa';
import { Alert, CopyButton } from './ui.jsx';

// Renders the result of POST /api/tools/:tool for each result type.
export default function ToolResult({ type, result }) {
  if (!result) return null;

  if (type === 'grammar') {
    return (
      <div className="tool-result">
        <h2>Results</h2>
        {result.issues.length === 0 ? (
          <Alert tone="success">No issues found in {result.words} words. Nice work!</Alert>
        ) : (
          <>
            <p>
              Found <strong>{result.issues.length}</strong> issue{result.issues.length === 1 ? '' : 's'} in {result.words} words.
            </p>
            <ul className="issue-list">
              {result.issues.map((i) => (
                <li key={`${i.index}-${i.original}`}>
                  <FaExclamationCircle aria-hidden="true" />
                  <span>
                    <del>{i.original.trim() || '␣'}</del> → <ins>{i.suggestion.trim() || '␣'}</ins>
                    <small>{i.message}</small>
                  </span>
                </li>
              ))}
            </ul>
            <h3>Corrected text</h3>
            <div className="result-text">{result.corrected}</div>
            <CopyButton text={result.corrected} label="Copy corrected text" />
          </>
        )}
      </div>
    );
  }

  if (type === 'plagiarism') {
    const tone = result.score <= 10 ? 'good' : result.score <= 25 ? 'warn' : 'bad';
    return (
      <div className="tool-result">
        <h2>Similarity report</h2>
        <div className={`score-meter ${tone}`}>
          <div className="score-ring" style={{ '--p': result.unique }}>
            <strong>{result.unique}%</strong>
            <small>unique</small>
          </div>
          <div>
            <p>
              <strong>{result.score}%</strong> similarity found in {result.words} words.
            </p>
            <p>{tone === 'good' ? 'Your text looks original.' : 'Review the passages below and add citations or rephrase them.'}</p>
          </div>
        </div>
        {result.matches.length > 0 && (
          <ul className="issue-list">
            {result.matches.map((m) => (
              <li key={m.sentence}>
                <FaExclamationCircle aria-hidden="true" />
                <span>
                  “{m.sentence}”<small>{m.source}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  if (type === 'outline') {
    return (
      <div className="tool-result">
        <h2>Outline: {result.title}</h2>
        <ol className="outline-list">
          {result.chapters.map((c) => (
            <li key={c.title}>
              <strong>{c.title}</strong> <small>({c.length})</small>
              <ul>
                {c.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <CopyButton text={result.chapters.map((c) => `${c.title}\n${c.points.map((p) => `- ${p}`).join('\n')}`).join('\n\n')} label="Copy outline" />
      </div>
    );
  }

  if (type === 'list') {
    return (
      <div className="tool-result">
        <h2>Results</h2>
        <ol className="result-list">
          {result.items.map((item) => (
            <li key={item}>
              <FaCheckCircle aria-hidden="true" />
              <span>{item}</span>
              <CopyButton text={item} label="Copy" className="link-btn copy-inline" />
            </li>
          ))}
        </ol>
      </div>
    );
  }

  // 'text': paraphraser, essay typer, AI essay writer, AI humanizer
  return (
    <div className="tool-result">
      <h2>{result.title || 'Result'}</h2>
      {result.note && <p className="muted">{result.note}</p>}
      <div className="result-text">
        {result.text.split(/\n{2,}/).map((p) => (
          <p key={p.slice(0, 40)}>{p}</p>
        ))}
      </div>
      <CopyButton text={result.text} label="Copy text" />
    </div>
  );
}
