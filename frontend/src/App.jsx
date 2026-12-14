import { Navigate, Route, Routes } from 'react-router-dom';
import GuestRoute from './components/GuestRoute.jsx';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ApplicationDetail from './pages/ApplicationDetail.jsx';
import ApplicationForm from './pages/ApplicationForm.jsx';
import Applications from './pages/Applications.jsx';
import Dashboard from './pages/Dashboard.jsx';
import InterviewForm from './pages/InterviewForm.jsx';
import Interviews from './pages/Interviews.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/applications" element={<Applications />} />
          <Route path="/applications/new" element={<ApplicationForm />} />
          <Route path="/applications/:id" element={<ApplicationDetail />} />
          <Route path="/applications/:id/edit" element={<ApplicationForm />} />
          <Route path="/interviews" element={<Interviews />} />
          <Route path="/interviews/new" element={<InterviewForm />} />
          <Route path="/interviews/:id/edit" element={<InterviewForm />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
