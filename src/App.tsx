import { Routes, Route } from "react-router";
import DashboardLayout from "@/components/layout/DashboardLayout";
import Dashboard from "@/pages/Dashboard";
import CVs from "@/pages/CVs";
import Jobs from "@/pages/Jobs";
import UsersPage from "@/pages/Users";
import Messages from "@/pages/Messages";
import SettingsPage from "@/pages/Settings";
import Login from "@/pages/Login";

function ProtectedLayout() {
  return (
    <DashboardLayout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/cvs" element={<CVs />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/*" element={<ProtectedLayout />} />
    </Routes>
  );
}
