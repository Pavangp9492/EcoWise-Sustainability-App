import { CheckCircle2, XCircle } from 'lucide-react';
import { QUIZ_CATEGORIES } from '../data/quizQuestions';

export default function QuizCard({
  question,
  questionIndex,
  totalQuestions,
  selectedAnswer,
  onSelectAnswer,
  onNext,
  isLast
}) {
  const hasAnswered = Boolean(selectedAnswer);
  const isCorrect = selectedAnswer === question.correctAnswer;

  return (
    <div className="card" style={{ maxWidth: '760px', margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '0.75rem',
          gap: '0.5rem'
        }}
      >
        <span className="pill tone-green">
          Question {questionIndex + 1} of {totalQuestions}
        </span>
        <span className="pill tone-amber">+20 pts per correct answer</span>
      </div>

      <div className="progress-track" style={{ marginBottom: '1.35rem' }}>
        <div
          className="progress-fill"
          style={{ width: `${((questionIndex + (hasAnswered ? 1 : 0)) / totalQuestions) * 100}%` }}
        />
      </div>

      <div style={{ marginBottom: '1.35rem' }}>
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--green-dark)' }}>
          ITEM: {question.item.toUpperCase()}
        </span>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.25rem' }}>
          {question.prompt}
        </h2>
      </div>

      <div className="grid-2" style={{ gap: '0.75rem' }}>
        {QUIZ_CATEGORIES.map((category) => {
          const isSelected = selectedAnswer === category;
          const isRightOption = category === question.correctAnswer;

          let style = {
            justifyContent: 'flex-start',
            padding: '0.85rem 1rem',
            border: '1px solid var(--border)',
            background: 'var(--white)',
            color: 'var(--text-dark)'
          };

          if (hasAnswered) {
            if (isRightOption) {
              style = {
                ...style,
                background: 'var(--green-light)',
                borderColor: 'var(--green-primary)',
                color: 'var(--green-darker)'
              };
            } else if (isSelected && !isRightOption) {
              style = {
                ...style,
                background: 'var(--red-light)',
                borderColor: 'var(--red)',
                color: '#991b1b'
              };
            }
          }

          return (
            <button
              key={category}
              type="button"
              className="btn"
              style={style}
              disabled={hasAnswered}
              onClick={() => onSelectAnswer(category)}
            >
              <span>{category}</span>
            </button>
          );
        })}
      </div>

      {hasAnswered && (
        <div
          className={`alert ${isCorrect ? 'alert-success' : 'alert-error'}`}
          style={{ marginTop: '1.25rem', marginBottom: '1rem' }}
        >
          {isCorrect ? (
            <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
          ) : (
            <XCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
          )}
          <div>
            <strong>
              {isCorrect ? 'Correct! +20 points' : `Incorrect — Correct bin: ${question.correctAnswer}`}
            </strong>
            <div style={{ marginTop: '0.25rem', fontSize: '0.9rem' }}>{question.explanation}</div>
          </div>
        </div>
      )}

      {hasAnswered && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-primary" onClick={onNext}>
            {isLast ? 'Finish Quiz & Save Score' : 'Next Question →'}
          </button>
        </div>
      )}
    </div>
  );
}
