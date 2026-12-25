import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/designSystem.css';
import './styles/sections.css';
import './pages/programs.css';
import './styles/journeySteps.css';
import './styles/admissions.css';
import './styles/auroraClosing.css';
import './styles/redesign.css';
import { PlatformProvider } from './context/PlatformContext';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PlatformProvider>
      <App />
    </PlatformProvider>
  </StrictMode>
);
