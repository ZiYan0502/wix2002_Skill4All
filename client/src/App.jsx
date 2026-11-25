import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/login/Login';
import Dashboard from './pages/NgoDashboard/NgoDashboard';
import StudentDashboard from './pages/StudentDashboard/StudentDashboard'; 
import StudentProgrammes from './pages/StudentDashboard/StudentProgrammes';
import StudentFriends from './pages/StudentDashboard/StudentFriends';
import StudentSettings from './pages/StudentDashboard/StudentSettings';
import NgoProgrammes from './pages/NgoDashboard/NgoProgrammes';
import NgoAttendees from './pages/NgoDashboard/NgoAttendees';
import NgoSettings from './pages/NgoDashboard/NgoSettings';
import StudentBadges from './pages/StudentDashboard/StudentBadges';
import StudentVerifiedHours from './pages/StudentDashboard/StudentVerifiedHours';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/org-dashboard" element={<Dashboard />} />
        <Route path="/student-dashboard" element={<StudentDashboard />} />
        <Route path="/student-programmes" element={<StudentProgrammes />} />
        <Route path="/student-friends" element={<StudentFriends />} />
        <Route path="/student-settings" element={<StudentSettings />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
        <Route path="/ngo-programmes" element={<NgoProgrammes />} />
        <Route path="/ngo-attendees" element={<NgoAttendees />} />
        <Route path="/ngo-settings" element={<NgoSettings />} />
        <Route path="/student-badges" element={<StudentBadges />} />
        <Route path="/student-verified-hours" element={<StudentVerifiedHours />} />
      </Routes>
    </BrowserRouter>
  );
}
