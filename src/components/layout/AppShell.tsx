import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  CalendarRange,
  ChevronDown,
  ClipboardList,
  FileClock,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  School,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { Role } from '../../types/tasmik';

interface NavRouteItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
}

export const NAV_ROUTES: NavRouteItem[] = [
  { path: '/', label: 'Dashboard Utama', icon: LayoutDashboard, roles: [Role.ADMIN, Role.TEACHER, Role.STUDENT] },
  { path: '/guru', label: 'Pengurusan Guru', icon: Users, roles: [Role.ADMIN] },
  { path: '/murid', label: 'Pengurusan Murid', icon: GraduationCap, roles: [Role.ADMIN, Role.TEACHER, Role.STUDENT] },
  { path: '/kelas', label: 'Pengurusan Kelas', icon: School, roles: [Role.ADMIN, Role.TEACHER] },
  { path: '/rekod-tasmik', label: 'Rekod Tasmik', icon: ClipboardList, roles: [Role.ADMIN, Role.TEACHER, Role.STUDENT] },
  { path: '/sejarah-tasmik', label: 'Sejarah Tasmik', icon: History, roles: [Role.ADMIN, Role.TEACHER, Role.STUDENT] },
  { path: '/penilaian', label: 'Penilaian Bacaan', icon: Award, roles: [Role.ADMIN, Role.TEACHER, Role.STUDENT] },
  { path: '/laporan', label: 'Laporan Prestasi', icon: BarChart3, roles: [Role.ADMIN, Role.TEACHER] },
  { path: '/sesi-akademik', label: 'Sesi Akademik', icon: CalendarRange, roles: [Role.ADMIN] },
  { path: '/pengguna', label: 'Pengurusan Pengguna', icon: UserCog, roles: [Role.ADMIN] },
  { path: '/log-audit', label: 'Rekod Audit', icon: FileClock, roles: [Role.ADMIN] },
  { path: '/tetapan', label: 'Tetapan Sekolah', icon: Settings, roles: [Role.ADMIN] },
];

function roleLabelMalay(role?: Role): string {
  if (role === Role.ADMIN) return 'Pentadbir';
  if (role === Role.TEACHER) return 'Guru Tasmik';
  return 'Murid';
}

interface AppShellProps {
  onQuickAddTasmik: () => void;
  children: React.ReactNode;
}

export function AppShell({ onQuickAddTasmik, children }: AppShellProps) {
  const {
    currentUser,
    academicSessions,
    schoolSettings,
    firebaseReady,
    logout,
    toasts,
    dismissToast,
  } = useTasmik();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const role = currentUser?.role || Role.STUDENT;
  const visibleNav = NAV_ROUTES.filter((r) => r.roles.includes(role)).map((item) => {
    if (role === Role.TEACHER && item.path === '/murid') return { ...item, label: 'Murid Seliaan' };
    if (role === Role.TEACHER && item.path === '/kelas') return { ...item, label: 'Kelas Tugas' };
    if (role === Role.TEACHER && item.path === '/') return { ...item, label: 'Dashboard Guru' };
    if (role === Role.STUDENT && item.path === '/') return { ...item, label: 'Dashboard Murid' };
    if (role === Role.STUDENT && item.path === '/murid') return { ...item, label: 'Profil Saya' };
    if (role === Role.STUDENT && item.path === '/rekod-tasmik') return { ...item, label: 'Rekod Tasmik Saya' };
    if (role === Role.STUDENT && item.path === '/sejarah-tasmik') return { ...item, label: 'Sejarah Tasmik Saya' };
    if (role === Role.STUDENT && item.path === '/penilaian') return { ...item, label: 'Penilaian Guru' };
    return item;
  });

  const activeRoute =
    visibleNav.find((item) =>
      item.path === '/'
        ? location.pathname === '/'
        : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
    ) ?? visibleNav[0];

  const activeSession = academicSessions.find((s) => s.aktif);

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#111C18] flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#06281E]/60 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[268px] shrink-0 flex-col bg-[#0B3B2E] text-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#185242] px-5 py-4">
          <button
            type="button"
            onClick={() => {
              navigate('/');
              setSidebarOpen(false);
            }}
            className="flex items-center gap-3 text-left focus:outline-none min-w-0"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#C59B27]/80 bg-white p-1 shadow-sm">
              <img
                src="/assets/aistudio/Logo-SK-Sri-Pulai-Perdana-01_51d67197.jpg"
                alt={`Logo ${schoolSettings.namaSekolah}`}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold tracking-tight text-white truncate">
                {schoolSettings.namaSekolah}
              </div>
              <div className="text-[11px] font-medium text-[#E6C567] truncate">
                SISTEM e-TASMIK
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup menu sisi"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B4CEC4] hover:bg-[#144F3E] hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigasi Utama">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `group flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#145240] text-white ring-1 ring-[#C59B27]/50 font-semibold'
                      : 'text-[#C6DBD2] hover:bg-[#114838] hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-[#E6C567]' : 'text-[#89AC9F] group-hover:text-[#E6C567]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#185242] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C59B27] font-display text-sm font-bold text-[#06281E]">
              {currentUser?.nama.charAt(0) || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{currentUser?.nama}</p>
              <p className="truncate text-[11px] text-[#E6C567]">
                {roleLabelMalay(currentUser?.role)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#1E5D4B] bg-[#093126] px-3 py-2 text-xs font-medium text-[#D3E4DD] transition-colors hover:bg-[#124B3B] hover:text-white whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Log Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2EAE6] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#DCE5E0] text-[#0B3B2E] hover:bg-[#F3F7F5] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-[#5D736B] sm:inline whitespace-nowrap">
                {schoolSettings.namaSekolah} · e-TASMIK
              </span>
              <span className="hidden text-[#9BB0A8] sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-[#0B3B2E] truncate">
                {activeRoute?.label || 'Dashboard'}
              </span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {/* Role & Profile Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-lg border border-[#D7E2DC] bg-white px-3 py-2 text-xs font-medium text-[#21352D] hover:bg-[#F5F8F6] whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#C59B27]" />
                <span className="hidden sm:inline max-w-[150px] truncate">
                  {roleLabelMalay(currentUser?.role)}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#667B73]" />
              </button>

              {accountMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAccountMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-[#DCE5E0] bg-white p-2 shadow-lg">
                    <div className="px-3 py-2">
                      <p className="text-xs font-semibold text-[#0B3B2E]">
                        {currentUser?.nama}
                      </p>
                      <p className="text-[11px] text-[#60756D]">
                        {roleLabelMalay(currentUser?.role)} · {currentUser?.emel}
                      </p>
                    </div>
                    <div className="mt-1 border-t border-[#EDF2EF] pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          logout();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Log Keluar</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {role !== Role.STUDENT && (
              <button
                type="button"
                onClick={onQuickAddTasmik}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F4C3A] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4 text-[#E6C567]" />
                <span>Tambah Rekod Tasmik</span>
              </button>
            )}
          </div>
        </header>

        {/* Sub-bar identifying active session & demonstration data boundary */}
        <div className="no-print border-b border-[#E7EEEA] bg-[#FBFDFC] px-4 py-2 text-xs text-[#4C6159] sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-medium text-[#0B3B2E]">{schoolSettings.namaSekolah}</span>
              <span aria-hidden="true"> · </span>
              <span>{activeSession?.namaSesi || 'Tiada Sesi Aktif'}</span>
            </div>
            <div className="flex items-center gap-2">
              {schoolSettings.tunjukDataDemonstrasi ? (
                <span className="font-medium text-[#9A7417]">
                  Mod Data Contoh Aktif
                </span>
              ) : (
                <span className="font-medium text-[#156C47]">
                  Sedia Digunakan · Sesi 2027
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {firebaseReady ? 'Firebase Disambungkan' : 'Simpanan Tempatan (Sedia Disambung Firebase)'}
              </span>
            </div>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>

        <footer className="border-t border-[#E4ECE8] bg-white px-4 py-4 text-xs text-[#5E736B] sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1400px] flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/aistudio/Logo-SK-Sri-Pulai-Perdana-01_51d67197.jpg"
                alt={`Logo ${schoolSettings.namaSekolah}`}
                className="h-5 w-5 rounded border border-[#DCE5E0] bg-white object-contain p-0.5"
              />
              <span>
                {schoolSettings.namaSekolah} · SISTEM e-TASMIK · Sistem Pengurusan dan Pemantauan Tasmik Bacaan al-Quran
              </span>
            </div>
            <div>
              <span>Pengguna: </span>
              <span className="font-medium text-[#0B3B2E]">{currentUser?.nama}</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs font-medium shadow-lg ${
              toast.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : toast.type === 'info'
                ? 'border-[#C59B27]/40 bg-[#FBF6E8] text-[#6B4F0D]'
                : 'border-[#B9D8CA] bg-[#0B3B2E] text-white'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-70 hover:opacity-100"
              aria-label="Tutup notifikasi"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
