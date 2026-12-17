import { useState } from 'react';
import PortfolioView from './components/PortfolioView.jsx';
import ReviewPage from './components/ReviewPage.jsx';
import UploadPage from './components/UploadPage.jsx';

const STORAGE_KEY = 'resume-to-portfolio:last-result';

/**
 * State saved in sessionStorage so a page refresh doesn't lose your place:
 *   { result: { resume, meta }, stage: 'review' | 'portfolio' }
 */
function loadSaved() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    if (saved?.result?.resume) return saved;
    if (saved?.resume) return { result: saved, stage: 'portfolio' }; // older format
  } catch {
    // ignore: start from the upload page
  }
  return { result: null, stage: 'upload' };
}

function save(state) {
  try {
    if (state.result) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore: the app still works, it just won't survive a refresh
  }
}

/**
 * Three steps: upload a resume -> review what was extracted -> the portfolio.
 */
export default function App() {
  const [state, setState] = useState(loadSaved);
  const { result, stage } = state;

  const go = (next) => {
    save(next);
    setState(next);
    window.scrollTo(0, 0);
  };

  // Upload finished: show the review screen.
  const handleParsed = (data) => go({ result: data, stage: 'review' });

  // Review confirmed: keep the edited data and the flags still open, then show the portfolio.
  const handleConfirmed = (resume, openFlags) =>
    go({
      result: { resume, meta: { ...result.meta, review: { ...result.meta?.review, flags: openFlags } } },
      stage: 'portfolio',
    });

  const handleReset = () => go({ result: null, stage: 'upload' });

  if (!result) return <UploadPage onParsed={handleParsed} />;

  if (stage === 'review') {
    return (
      <ReviewPage
        resume={result.resume}
        review={result.meta?.review}
        onConfirm={handleConfirmed}
        onBack={handleReset}
      />
    );
  }

  return (
    <PortfolioView
      resume={result.resume}
      meta={result.meta}
      onReset={handleReset}
      onEdit={() => go({ result, stage: 'review' })}
    />
  );
}
