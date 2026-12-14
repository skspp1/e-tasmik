import React, { useState } from 'react';
import { Eye, EyeOff, GraduationCap, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { Role } from '../../types/tasmik';

const SCHOOL_LOGO_URL = '/assets/aistudio/Logo-SK-Sri-Pulai-Perdana-01_51d67197.jpg';

const ROLE_OPTIONS: {
  role: Role;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    role: Role.ADMIN,
    label: 'Pentadbir',
    subtitle: 'Pengurusan sekolah & laporan',
    icon: ShieldCheck,
  },
  {
    role: Role.TEACHER,
    label: 'Guru Tasmik',
    subtitle: 'Rekod & penilaian bacaan',
    icon: UserCheck,
  },
  {
    role: Role.STUDENT,
    label: 'Murid',
    subtitle: 'Kemaskini & semak kemajuan',
    icon: GraduationCap,
  },
];

export function LoginView() {
  const { loginByRole, schoolSettings } = useTasmik();
  const [selectedRole, setSelectedRole] = useState<Role>(Role.ADMIN);
  const [kataLaluan, setKataLaluan] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const schoolName = schoolSettings.namaSekolah || 'SK Sri Pulai Perdana';

  const handleSelectRole = (role: Role) => {
    setSelectedRole(role);
    setKataLaluan('');
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = loginByRole(selectedRole, kataLaluan);
    if (!res.ok) {
      setError(res.error || 'Gagal log masuk.');
    }
  };

  const activeRoleInfo = ROLE_OPTIONS.find((item) => item.role === selectedRole);

  return (
    <div className="min-h-screen bg-[#06281E] flex items-center justify-center p-4 sm:p-8">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-[#195341] bg-white shadow-2xl lg:grid-cols-12">
        {/* Left Branding Panel */}
        <div className="flex flex-col justify-between bg-[#0B3B2E] p-7 text-white sm:p-8 lg:col-span-5">
          <div>
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-[#C59B27]/80 bg-white p-1 shadow-sm">
                <img
                  src={SCHOOL_LOGO_URL}
                  alt={`Logo ${schoolName}`}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-base font-bold tracking-tight text-white">
                  {schoolName}
                </p>
                <p className="text-xs font-medium text-[#E6C567]">
                  SISTEM e-TASMIK SEKOLAH
                </p>
              </div>
            </div>

            <h1 className="mt-8 font-display text-2xl font-bold leading-snug text-white [text-wrap:balance]">
              Sistem Pengurusan dan Pemantauan Tasmik Bacaan al-Quran
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-[#C2D6CE]">
              Portal rasmi {schoolName} untuk guru penyelaras, guru tasmik dan murid sekolah rendah mengurus bacaan Iqra&apos; (1–6), al-Quran (Juzuk 1–30) serta pemantauan kemajuan tasmik.
            </p>
          </div>

          <div className="mt-8 border-t border-[#1A5544] pt-5">
            <div className="rounded-lg border border-[#1E5947] bg-[#083024] p-3.5 text-xs leading-relaxed text-[#C2D6CE]">
              <p className="font-semibold text-[#E6C567]">Akses Sulit &amp; Terkawal</p>
              <p className="mt-1 text-[11px] text-[#B4CEC4]">
                Kata laluan setiap peranan adalah sulit dan diuruskan oleh Guru Penyelaras Tasmik {schoolName} bagi mengelakkan penyalahgunaan akses.
              </p>
            </div>
          </div>
        </div>

        {/* Right Form Panel: Role + Password Only */}
        <div className="flex flex-col justify-center bg-white p-7 sm:p-10 lg:col-span-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7417]">
              {schoolName}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-[#0B3B2E]">
              Log Masuk Pengguna
            </h2>
            <p className="mt-1 text-sm text-[#566962]">
              Pilih peranan anda dan masukkan kata laluan rasmi untuk mengakses sistem.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            {/* Step 1: Role Selector */}
            <div>
              <span className="block text-xs font-semibold text-[#293B34]">
                1. Pilih Peranan Pengguna
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {ROLE_OPTIONS.map((item) => {
                  const Icon = item.icon;
                  const isActive = selectedRole === item.role;
                  return (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => handleSelectRole(item.role)}
                      aria-pressed={isActive}
                      className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                        isActive
                          ? 'border-[#0B3B2E] bg-[#EEF5F2] ring-2 ring-[#C59B27]/70'
                          : 'border-[#D4DFD9] bg-white hover:border-[#8DB2A2] hover:bg-[#F8FBFA]'
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                          isActive
                            ? 'bg-[#0B3B2E] text-[#E6C567]'
                            : 'bg-[#F0F5F2] text-[#0B3B2E]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="mt-2.5 text-xs font-bold text-[#0B3B2E]">
                        {item.label}
                      </span>
                      <span className="mt-0.5 text-[11px] leading-tight text-[#5D736B]">
                        {item.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Password Only */}
            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#293B34]">
                2. Kata Laluan ({activeRoleInfo?.label})
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8077]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Masukkan kata laluan anda"
                  value={kataLaluan}
                  onChange={(e) => {
                    setKataLaluan(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full rounded-lg border border-[#D4DFD9] bg-white py-2.5 pl-9 pr-10 text-sm text-[#111C18] outline-none focus:border-[#0B3B2E] focus:ring-1 focus:ring-[#0B3B2E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata laluan' : 'Tunjukkan kata laluan'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6B8077] hover:bg-[#F0F5F2] hover:text-[#0B3B2E]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#0B3B2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F4C3A]"
            >
              Log Masuk sebagai {activeRoleInfo?.label}
            </button>
          </form>

          <div className="mt-6 border-t border-[#E6ECE9] pt-4 text-xs text-[#647870]">
            Sila hubungi Guru Penyelaras Tasmik sekolah sekiranya anda memerlukan kata laluan akses atau bantuan log masuk.
          </div>
        </div>
      </div>
    </div>
  );
}
