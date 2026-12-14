import { useTasmik } from '../../context/TasmikContext';
import { Role } from '../../types/tasmik';
import { AdminDashboard } from '../dashboards/AdminDashboard';
import { StudentDashboard } from '../dashboards/StudentDashboard';
import { TeacherDashboard } from '../dashboards/TeacherDashboard';

export function DashboardRouter({
  onOpenNewTasmik,
}: {
  onOpenNewTasmik: (studentId?: string) => void;
}) {
  const { currentUser } = useTasmik();

  if (currentUser?.role === Role.ADMIN) {
    return <AdminDashboard onOpenNewTasmik={onOpenNewTasmik} />;
  }
  if (currentUser?.role === Role.TEACHER) {
    return <TeacherDashboard onOpenNewTasmik={onOpenNewTasmik} />;
  }
  return <StudentDashboard />;
}
