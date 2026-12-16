import { createApp } from './app.js';
import { activeModel, config, llmProvider } from './config.js';

createApp().listen(config.port, () => {
  console.log(`API running on http://localhost:${config.port}`);
  console.log(
    llmProvider()
      ? `Parser: ${llmProvider()} (${activeModel()})`
      : 'Parser: rule-based (set GEMINI_API_KEY or ANTHROPIC_API_KEY in server/.env to use AI)',
  );
});
