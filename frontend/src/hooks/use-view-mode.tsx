import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type ViewRole = 'student' | 'teacher';

interface ViewModeContextType {
  viewAs: ViewRole;
  setViewAs: (role: ViewRole) => void;
  toggle: () => void;
  isTeacherView: boolean;
}

const ViewModeContext = createContext<ViewModeContextType>({
  viewAs: 'student',
  setViewAs: () => {},
  toggle: () => {},
  isTeacherView: false,
});

export function ViewModeProvider({ children }: { children: ReactNode }) {
  const [viewAs, setViewAsState] = useState<ViewRole>(() => {
    return (localStorage.getItem('padhai_view_mode') as ViewRole) || 'student';
  });

  const setViewAs = (role: ViewRole) => {
    setViewAsState(role);
    localStorage.setItem('padhai_view_mode', role);
  };

  const toggle = () => setViewAs(viewAs === 'student' ? 'teacher' : 'student');

  return (
    <ViewModeContext.Provider value={{ viewAs, setViewAs, toggle, isTeacherView: viewAs === 'teacher' }}>
      {children}
    </ViewModeContext.Provider>
  );
}

export function useViewMode() {
  return useContext(ViewModeContext);
}
