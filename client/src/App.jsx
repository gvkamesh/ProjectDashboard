import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './components/Login';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import ProjectTable from './components/ProjectTable';
import ProjectForm from './components/ProjectForm';
import ExcelUpload from './components/ExcelUpload';

function AppContent() {
  const { user, loading } = useAuth();
  const [page, setPage] = useState('dashboard');
  const [editProject, setEditProject] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Login />;

  function handleEdit(project) {
    setEditProject(project);
    setPage('add');
  }

  function handleFormComplete() {
    setEditProject(null);
    setRefreshKey(k => k + 1);
    setPage('projects');
  }

  function handleNavigate(p) {
    if (p !== 'add') setEditProject(null);
    setPage(p);
  }

  function handleImportComplete() {
    setRefreshKey(k => k + 1);
  }

  function handleDeleteComplete() {
    setRefreshKey(k => k + 1);
  }

  return (
    <Layout activePage={page} onNavigate={handleNavigate}>
      {page === 'dashboard' && <Dashboard />}
      {page === 'projects' && (
        <ProjectTable
          onEdit={handleEdit}
          onDelete={handleDeleteComplete}
          refreshKey={refreshKey}
        />
      )}
      {page === 'add' && (
        <div className="space-y-6">
          <ProjectForm editProject={editProject} onComplete={handleFormComplete} />
          {!editProject && <ExcelUpload onImportComplete={handleImportComplete} />}
        </div>
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
