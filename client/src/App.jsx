import { useState } from 'react';
import PortfolioView from './components/PortfolioView.jsx';
import UploadPage from './components/UploadPage.jsx';

const STORAGE_KEY = 'resume-to-portfolio:last-result';

const loadSaved = () => {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
};

/**
 * Two screens: the upload page, and the generated portfolio.
 * The last result is kept in sessionStorage so a page refresh doesn't lose it.
 */
export default function App() {
  const [result, setResult] = useState(loadSaved);

  const handleParsed = (data) => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    setResult(data);
    window.scrollTo(0, 0);
  };

  const handleReset = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setResult(null);
    window.scrollTo(0, 0);
  };

  return result ? (
    <PortfolioView resume={result.resume} meta={result.meta} onReset={handleReset} />
  ) : (
    <UploadPage onParsed={handleParsed} />
  );
}
