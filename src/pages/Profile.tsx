import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

export default function Profile() {
  const { user, signOut } = useAuth();
  const { t, i18n } = useTranslation();

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-zinc-900 mb-6">{t('profile.title')}</h1>
      
      <div className="bg-white rounded-xl p-4 shadow-sm border border-zinc-100 mb-6">
        <div className="text-sm text-zinc-500 mb-1">{t('profile.email')}</div>
        <div className="font-medium">{user?.email}</div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-zinc-100 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Globe className="w-4 h-4 text-emerald-600" />
          <div className="text-sm font-medium text-zinc-900">{t('profile.language')}</div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => changeLanguage('en')}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
              i18n.language === 'en' 
                ? 'bg-emerald-100 text-emerald-700' 
                : 'bg-zinc-50 text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            English
          </button>
          <button
            onClick={() => changeLanguage('zh')}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
              i18n.language === 'zh' 
                ? 'bg-emerald-100 text-emerald-700' 
                : 'bg-zinc-50 text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            中文
          </button>
        </div>
      </div>

      <button
        onClick={() => signOut()}
        className="w-full bg-red-50 text-red-600 py-3 rounded-xl font-medium hover:bg-red-100 transition-colors"
      >
        {t('profile.sign_out')}
      </button>
    </div>
  );
}
