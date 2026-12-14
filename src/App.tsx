import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { LoginView } from './components/auth/LoginView';
import { AdminDashboard } from './components/dashboards/AdminDashboard';
import { StudentDashboard } from './components/dashboards/StudentDashboard';
import { TeacherDashboard } from './components/dashboards/TeacherDashboard';
import { AppShell } from './components/layout/AppShell';
import { AuditLogView } from './components/modules/AuditLogView';
import { DashboardRouter } from './components/modules/DashboardRouter';
import { GuruView } from './components/modules/GuruView';
import { KelasView } from './components/modules/KelasView';
import { LaporanView } from './components/modules/LaporanView';
import { MuridView } from './components/modules/MuridView';
import { PenggunaView } from './components/modules/PenggunaView';
import { PenilaianView } from './components/modules/PenilaianView';
import { RekodTasmikView } from './components/modules/RekodTasmikView';
import { SejarahTasmikView } from './components/modules/SejarahTasmikView';
import { SesiAkademikView } from './components/modules/SesiAkademikView';
import { TetapanView } from './components/modules/TetapanView';
import { TasmikProvider, useTasmik } from './context/TasmikContext';
import { Role } from './types/tasmik';

function ProtectedAppRoutes() {
  const { currentUser } = useTasmik();
  const [rekodAddTrigger, setRekodAddTrigger] = useState(0);
  const [preselectedStudentId, setPreselectedStudentId] = useState<string | undefined>(undefined);
  const navigate = useNavigate();

  if (!currentUser) {
    return <LoginView />;
  }

  const role = currentUser.role;

  const handleQuickAddTasmik = (studentId?: string) => {
    setPreselectedStudentId(studentId);
    navigate('/rekod-tasmik');
    setRekodAddTrigger((prev) => prev + 1);
  };

  return (
    <AppShell onQuickAddTasmik={() => handleQuickAddTasmik()}>
      <Routes>
        <Route path="/" element={<DashboardRouter onOpenNewTasmik={handleQuickAddTasmik} />} />
        <Route
          path="/dashboard-pentadbir"
          element={
            role === Role.ADMIN ? (
              <AdminDashboard onOpenNewTasmik={handleQuickAddTasmik} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/dashboard-guru"
          element={
            role === Role.TEACHER ? (
              <TeacherDashboard onOpenNewTasmik={handleQuickAddTasmik} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/dashboard-murid"
          element={role === Role.STUDENT ? <StudentDashboard /> : <Navigate to="/" replace />}
        />
        <Route
          path="/guru"
          element={role === Role.ADMIN ? <GuruView /> : <Navigate to="/" replace />}
        />
        <Route path="/murid" element={<MuridView />} />
        <Route
          path="/kelas"
          element={role !== Role.STUDENT ? <KelasView /> : <Navigate to="/" replace />}
        />
        <Route
          path="/rekod-tasmik"
          element={
            <RekodTasmikView
              externalAddTrigger={rekodAddTrigger}
              preselectedStudentId={preselectedStudentId}
            />
          }
        />
        <Route
          path="/sejarah-tasmik"
          element={<SejarahTasmikView onOpenNewTasmik={() => handleQuickAddTasmik()} />}
        />
        <Route
          path="/sejarah-tasmik/:studentId"
          element={<SejarahTasmikView onOpenNewTasmik={() => handleQuickAddTasmik()} />}
        />
        <Route path="/penilaian" element={<PenilaianView />} />
        <Route
          path="/laporan"
          element={role !== Role.STUDENT ? <LaporanView /> : <Navigate to="/" replace />}
        />
        <Route
          path="/sesi-akademik"
          element={role === Role.ADMIN ? <SesiAkademikView /> : <Navigate to="/" replace />}
        />
        <Route
          path="/pengguna"
          element={role === Role.ADMIN ? <PenggunaView /> : <Navigate to="/" replace />}
        />
        <Route
          path="/log-audit"
          element={role === Role.ADMIN ? <AuditLogView /> : <Navigate to="/" replace />}
        />
        <Route
          path="/tetapan"
          element={role === Role.ADMIN ? <TetapanView /> : <Navigate to="/" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <TasmikProvider>
        <ProtectedAppRoutes />
      </TasmikProvider>
    </BrowserRouter>
  );
}
