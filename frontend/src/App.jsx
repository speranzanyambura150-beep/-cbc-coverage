import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./store";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Layout from "./pages/Layout";
import Overview from "./pages/Overview";
import Reports from "./pages/Reports";
import Teachers from "./pages/Teachers";
import Curriculum from "./pages/Curriculum";
import Setup from "./pages/Setup";
import Alerts from "./pages/Alerts";
import MyTeaching from "./pages/MyTeaching";
import LogLesson from "./pages/LogLesson";
import Schemes from "./pages/Schemes";
import SchemeEditor from "./pages/SchemeEditor";
import SchemesReview from "./pages/SchemesReview";
import RecordsOfWork from "./pages/RecordsOfWork";
import Approvals from "./pages/Approvals";
import Profile from "./pages/Profile";
function Protected({ children }) {
  const access = useAuth((s) => s.access);
  return access ? children : <Navigate to="/login" replace />;
}
function AdminRoutes() {
  return (
    <>
      <Route index element={<Overview />} />
      <Route path="reports" element={<Reports />} />
      <Route path="schemes" element={<SchemesReview />} />
      <Route path="schemes/:id" element={<SchemeEditor />} />
      <Route path="approvals" element={<Approvals />} />
      <Route path="teachers" element={<Teachers />} />
      <Route path="curriculum" element={<Curriculum />} />
      <Route path="setup" element={<Setup />} />
      <Route path="alerts" element={<Alerts />} />
      <Route path="profile" element={<Profile />} />
    </>
  );
}
function TeacherRoutes() {
  return (
    <>
      <Route index element={<MyTeaching />} />
      <Route path="log" element={<LogLesson />} />
      <Route path="schemes" element={<Schemes />} />
      <Route path="schemes/:id" element={<SchemeEditor />} />
      <Route path="records" element={<RecordsOfWork />} />
      <Route path="profile" element={<Profile />} />
    </>
  );
}
export default function App() {
  const role = useAuth((s) => s.user?.role);
  const access = useAuth((s) => s.access);
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          access ? (
            <Protected>
              <Layout />
            </Protected>
          ) : (
            <Landing />
          )
        }
      >
        {role === "admin" ? AdminRoutes() : TeacherRoutes()}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}