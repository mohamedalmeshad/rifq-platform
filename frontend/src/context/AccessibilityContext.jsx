import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const AccessibilityContext = createContext(null);
const FONT_SCALE_KEY = 'rifq_font_scale';

export const AccessibilityProvider = ({ children }) => {
  const [fontScale, setFontScale] = useState(() => {
    try {
      return localStorage.getItem(FONT_SCALE_KEY) === 'large' ? 'large' : 'normal';
    } catch {
      return 'normal';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.fontScale = fontScale;
    try {
      localStorage.setItem(FONT_SCALE_KEY, fontScale);
    } catch {
      // Ignore storage errors
    }
  }, [fontScale]);

  const toggleFontScale = () => {
    setFontScale((prev) => (prev === 'normal' ? 'large' : 'normal'));
  };

  const value = useMemo(
    () => ({
      fontScale,
      isLargeFont: fontScale === 'large',
      toggleFontScale,
    }),
    [fontScale]
  );

  return (
    <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>
  );
};

export const useAccessibility = () => {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return ctx;
};
