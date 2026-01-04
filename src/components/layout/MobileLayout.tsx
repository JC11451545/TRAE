import { Outlet, NavLink } from 'react-router-dom';
import { Home, History, User, Camera } from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

export default function MobileLayout() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50">
      <main className="flex-1 pb-20">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-zinc-200 px-6 py-3 safe-area-bottom z-50">
        <div className="flex justify-between items-center max-w-md mx-auto">
          <NavLink
            to="/"
            className={({ isActive }) =>
              clsx(
                'flex flex-col items-center gap-1 transition-colors',
                isActive ? 'text-emerald-600' : 'text-zinc-400 hover:text-zinc-600'
              )
            }
          >
            <Home className="w-6 h-6" />
            <span className="text-[10px] font-medium">{t('nav.home')}</span>
          </NavLink>

          <NavLink
            to="/camera"
            className={({ isActive }) =>
              clsx(
                'flex flex-col items-center gap-1 transition-colors -mt-8',
                isActive ? 'text-emerald-600' : 'text-zinc-400 hover:text-zinc-600'
              )
            }
          >
            <div className="bg-emerald-500 p-4 rounded-full shadow-lg border-4 border-zinc-50">
              <Camera className="w-7 h-7 text-white" />
            </div>
            <span className="text-[10px] font-medium">{t('nav.scan')}</span>
          </NavLink>

          <NavLink
            to="/history"
            className={({ isActive }) =>
              clsx(
                'flex flex-col items-center gap-1 transition-colors',
                isActive ? 'text-emerald-600' : 'text-zinc-400 hover:text-zinc-600'
              )
            }
          >
            <History className="w-6 h-6" />
            <span className="text-[10px] font-medium">{t('nav.history')}</span>
          </NavLink>

          <NavLink
            to="/profile"
            className={({ isActive }) =>
              clsx(
                'flex flex-col items-center gap-1 transition-colors',
                isActive ? 'text-emerald-600' : 'text-zinc-400 hover:text-zinc-600'
              )
            }
          >
            <User className="w-6 h-6" />
            <span className="text-[10px] font-medium">{t('nav.profile')}</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
