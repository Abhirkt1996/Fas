import React, { createContext, useContext, useState, useEffect } from 'react';

const AppearanceContext = createContext(null);

export const AppearanceProvider = ({ children }) => {
  const getInitialTheme = () => {
    const saved = localStorage.getItem('theme_mode');
    if (saved) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };

  const [themeMode, setThemeMode] = useState(getInitialTheme);
  const [primaryColor, setPrimaryColor] = useState(() => localStorage.getItem('primary_color') || '#6366f1'); // Default Indigo
  const [isGoldenMode, setIsGoldenMode] = useState(() => localStorage.getItem('is_golden_mode') === 'true');
  const [goldenColor, setGoldenColor] = useState(() => localStorage.getItem('golden_color') || '#D4AF37'); // Classic Gold

  useEffect(() => {
    localStorage.setItem('theme_mode', themeMode);
    
    const applyTheme = (mode) => {
      document.documentElement.classList.remove('light', 'dark');
      document.body.classList.remove('light', 'dark');
      document.documentElement.classList.add(mode);
      document.body.classList.add(mode);
    };

    applyTheme(themeMode);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      if (!localStorage.getItem('theme_mode')) {
        applyTheme(e.matches ? 'dark' : 'light');
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem('primary_color', primaryColor);
    document.documentElement.style.setProperty('--brand-primary', primaryColor);
    
    const r = parseInt(primaryColor.slice(1, 3), 16);
    const g = parseInt(primaryColor.slice(3, 5), 16);
    const b = parseInt(primaryColor.slice(5, 7), 16);
    document.documentElement.style.setProperty('--brand-primary-rgb', `${r}, ${g}, ${b}`);
  }, [primaryColor]);

  useEffect(() => {
    localStorage.setItem('is_golden_mode', isGoldenMode);
    if (isGoldenMode) {
      document.documentElement.classList.add('golden-mode');
    } else {
      document.documentElement.classList.remove('golden-mode');
    }
  }, [isGoldenMode]);

  useEffect(() => {
    localStorage.setItem('golden_color', goldenColor);
    document.documentElement.style.setProperty('--gold-color', goldenColor);
    
    // Generate Gold RGB for overlays
    const r = parseInt(goldenColor.slice(1, 3), 16);
    const g = parseInt(goldenColor.slice(3, 5), 16);
    const b = parseInt(goldenColor.slice(5, 7), 16);
    document.documentElement.style.setProperty('--gold-color-rgb', `${r}, ${g}, ${b}`);
  }, [goldenColor]);

  const toggleTheme = () => setThemeMode(prev => prev === 'light' ? 'dark' : 'light');
  
  const resetToDefault = () => {
    setThemeMode('dark');
    setPrimaryColor('#6366f1');
    setIsGoldenMode(false);
    setGoldenColor('#D4AF37');
  };

  return (
    <AppearanceContext.Provider value={{ 
      themeMode, setThemeMode, 
      primaryColor, setPrimaryColor,
      isGoldenMode, setIsGoldenMode,
      goldenColor, setGoldenColor,
      toggleTheme, resetToDefault 
    }}>
      {children}
    </AppearanceContext.Provider>
  );
};

export const useAppearance = () => {
  const ctx = useContext(AppearanceContext);
  if (!ctx) throw new Error('useAppearance must be used within AppearanceProvider');
  return ctx;
};
