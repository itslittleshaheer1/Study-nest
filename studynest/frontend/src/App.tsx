import { useTheme } from './hooks/useTheme';
import { MainLayout } from './layouts/MainLayout';
import { HomePage } from './pages/HomePage';

export function App() {
  const { theme, toggleTheme } = useTheme();

  return (
    <MainLayout theme={theme} onToggleTheme={toggleTheme}>
      <HomePage />
    </MainLayout>
  );
}

export default App;
