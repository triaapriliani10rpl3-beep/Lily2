import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ChevronRight,
  Database,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LilyBloomPopup } from './LilyBloomPopup';

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/buckets': 'My Buckets',
  '/files': 'File Manager',
  '/search': 'Search Files',
  '/activity': 'Recent Activity',
  '/trash': 'Trash',
  '/users': 'User Management',
  '/settings': 'Settings',
};

export function AppLayout({
  children,
  breadcrumbs,
}: {
  children: React.ReactNode;
  breadcrumbs?: { label: string; to?: string }[];
}) {
  const { profile, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [lilyPopupOpen, setLilyPopupOpen] = useState(false);

  const isAdmin = profile?.role === 'admin';
  const currentTitle = ROUTE_TITLES[location.pathname] || 'LILY STORAGE';

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, show: true },
    { to: '/buckets', label: 'My Buckets', icon: Database, show: true },
    { to: '/files', label: 'File Manager', icon: FolderOpen, show: true },
    { to: '/search', label: 'Search Files', icon: Search, show: true },
    { to: '/activity', label: 'Recent Activity', icon: Activity, show: true },
    { to: '/trash', label: 'Trash', icon: Trash2, show: true },
    { to: '/users', label: 'User Management', icon: Users, show: isAdmin },
    { to: '/settings', label: 'Settings', icon: Settings, show: true },
  ].filter((item) => item.show);

  const handleLogout = async () => {
    try {
      await logout();
      showToast('info', 'Berhasil Logout', 'Anda sekarang berada di halaman Login.');
    } finally {
      setMobileNavOpen(false);
      navigate('/login', { replace: true });
    }
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between border-r border-[#F9A8D4]/20 bg-gradient-to-b from-[#231120] via-[#190D18] to-[#281223] text-[#FFFDFD] px-4 py-6">
      <div>
        {/* Brand + UNPAM Logo */}
        <Link
          to="/dashboard"
          onClick={() => setMobileNavOpen(false)}
          className="flex items-center gap-3 px-2 pb-6 border-b border-[#F9A8D4]/15 group"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-[0_0_16px_rgba(244,114,182,0.45)] group-hover:scale-105 transition-transform">
            <img
              src="/assets/aistudio/Logo_Universitas_Pamulang__Unpam__961eef91.png"
              alt="Logo UNPAM"
              className="h-full w-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="min-w-0">
            <p className="font-serif text-base font-semibold tracking-tight text-white truncate">
              LILY STORAGE
            </p>
            <p className="text-[11px] text-[#F9B4D8]/90 truncate">UNPAM Hologram Vault</p>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="mt-6 space-y-1.5" aria-label="Menu Utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-[#FCE7F3] via-[#F9A8D4] to-[#F472B6] text-[#210C1B] font-semibold shadow-[0_6px_22px_rgba(244,114,182,0.42)]'
                      : 'text-[#FCE4EC]/75 hover:bg-[#F472B6]/15 hover:text-white hover:translate-x-1'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile + Cute Lily Trigger + Logout */}
      <div className="pt-4 border-t border-[#F9A8D4]/15 space-y-2.5">
        <button
          type="button"
          onClick={() => setLilyPopupOpen(true)}
          className="btn-holo-glass w-full flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#F9A8D4]" />
          Sentuh Bunga Lily
        </button>

        <div className="px-2 pt-1">
          <p className="text-xs font-semibold text-white truncate">{profile?.displayName}</p>
          <p className="text-[11px] text-[#FBCFE8]/75 truncate">
            {isAdmin ? 'Administrator' : 'Pengguna'} · {profile?.email}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#F9B4D8] hover:bg-[#F472B6]/18 hover:text-white transition-all active:scale-95"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-br from-[#190E18] via-[#241221] to-[#2F152A] text-[#FFFDFD] flex">
      {/* Ambient Holographic Pink-Dominant Nebula & Lily Watermark */}
      <div
        className="pointer-events-none fixed -top-32 left-48 h-[440px] w-[440px] rounded-full bg-[#F472B6]/22 blur-[115px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed bottom-0 right-0 h-[480px] w-[480px] rounded-full bg-[#EC4899]/18 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[340px] w-[340px] rounded-full bg-[#D8B4FE]/10 blur-[120px]"
        aria-hidden="true"
      />

      {/* Subtle Ambient Lily Silhouette Watermark */}
      <svg
        viewBox="0 0 240 240"
        className="pointer-events-none fixed -bottom-16 -right-12 h-80 w-80 opacity-[0.08]"
        aria-hidden="true"
      >
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <path
            key={deg}
            d="M120 120 C95 75, 102 35, 120 18 C138 35, 145 75, 120 120 Z"
            fill="none"
            stroke="#F9A8D4"
            strokeWidth="1.6"
            transform={`rotate(${deg} 120 120)`}
          />
        ))}
      </svg>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-20">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#140811]/75 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-white/75 hover:bg-white/10"
              aria-label="Tutup menu"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Top Holographic Header */}
        <header className="sticky top-0 z-30 border-b border-[#F9A8D4]/20 bg-[#231120]/80 backdrop-blur-xl px-4 sm:px-8 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden btn-holo-glass rounded-xl p-2"
                aria-label="Buka menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Breadcrumbs */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
                <Link
                  to="/dashboard"
                  className="text-[#FBCFE8]/75 hover:text-white whitespace-nowrap shrink-0 transition-colors"
                >
                  Lily Storage
                </Link>
                {(breadcrumbs || [{ label: currentTitle }]).map((crumb, idx, arr) => (
                  <React.Fragment key={crumb.label + idx}>
                    <ChevronRight className="h-3.5 w-3.5 text-[#F472B6]/80 shrink-0" />
                    {crumb.to && idx < arr.length - 1 ? (
                      <Link
                        to={crumb.to}
                        className="text-[#FBCFE8]/85 hover:text-white truncate transition-colors"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="font-semibold text-[#FFFDFD] truncate">{crumb.label}</span>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            </div>

            {/* Right Controls: Cute Lily Charm + User Profile */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setLilyPopupOpen(true)}
                title="Klik untuk membuka kejutan Bunga Lily"
                className="btn-holo-glass hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F9A8D4]" />
                Lily Charm
              </button>

              <Link
                to="/settings"
                className="flex items-center gap-3 rounded-xl px-2.5 py-1.5 hover:bg-[#F472B6]/15 transition-colors"
              >
                <div className="hidden sm:block text-right">
                  <p className="text-xs font-semibold text-white leading-tight">
                    {profile?.displayName}
                  </p>
                  <p className="text-[11px] text-[#F9B4D8]/80 leading-tight">
                    {isAdmin ? 'Admin' : 'User'}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FCE7F3] via-[#F9A8D4] to-[#F472B6] text-xs font-bold text-[#210C1B] shadow-[0_4px_14px_rgba(244,114,182,0.45)]">
                  {(profile?.displayName || 'U').slice(0, 2).toUpperCase()}
                </div>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title="Logout & kembali ke halaman Login"
                className="btn-holo-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium"
              >
                <LogOut className="h-3.5 w-3.5 text-[#F9B4D8]" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <LilyBloomPopup
        open={lilyPopupOpen}
        onClose={() => setLilyPopupOpen(false)}
        userName={profile?.displayName}
      />
    </div>
  );
}
