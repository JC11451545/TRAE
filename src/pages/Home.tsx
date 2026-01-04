import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { Loader2, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

interface FoodRecord {
  id: string;
  food_name: string;
  total_calories: number;
  recorded_at: string;
  nutrition_details: {
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
  };
}

export default function Home() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<FoodRecord[]>([]);
  const [summary, setSummary] = useState({
    consumed: 0,
    goal: 2000, // Default goal, could be from profile
    left: 2000,
    protein: 0,
    fat: 0,
    carbs: 0
  });

  useEffect(() => {
    if (!user) return;

    const fetchTodayRecords = async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const { data, error } = await supabase
        .from('food_records')
        .select('*')
        .eq('user_id', user.id)
        .gte('recorded_at', today.toISOString())
        .lt('recorded_at', tomorrow.toISOString())
        .order('recorded_at', { ascending: false });

      if (error) {
        console.error('Error fetching records:', error);
      } else {
        setRecords(data || []);
        calculateSummary(data || []);
      }
      setLoading(false);
    };

    fetchTodayRecords();
  }, [user]);

  const calculateSummary = (data: FoodRecord[]) => {
    const consumed = data.reduce((sum, item) => sum + Number(item.total_calories), 0);
    const protein = data.reduce((sum, item) => sum + (item.nutrition_details?.protein || 0), 0);
    const fat = data.reduce((sum, item) => sum + (item.nutrition_details?.fat || 0), 0);
    const carbs = data.reduce((sum, item) => sum + (item.nutrition_details?.carbs || 0), 0);

    setSummary({
      consumed: Math.round(consumed),
      goal: 2000,
      left: Math.max(0, 2000 - Math.round(consumed)),
      protein: Math.round(protein),
      fat: Math.round(fat),
      carbs: Math.round(carbs)
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen pb-20">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="p-6 pb-24 bg-zinc-50 min-h-screen">
      <header className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">
            {t('home.hello')}, {user?.email?.split('@')[0]}
          </h1>
          <p className="text-zinc-500">{t('home.summary')}</p>
        </div>
        <div className="text-sm font-medium text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
          {format(new Date(), 'MMM d, yyyy')}
        </div>
      </header>

      {/* Summary Card */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-100 mb-6">
        <h2 className="font-semibold text-lg mb-6">Calories</h2>
        <div className="grid grid-cols-3 gap-4 text-center mb-8">
          <div>
            <div className="text-2xl font-bold text-emerald-600">{summary.consumed}</div>
            <div className="text-xs text-zinc-400 uppercase tracking-wide mt-1 font-medium">{t('home.eaten')}</div>
          </div>
          <div className="relative">
             {/* Simple Ring Chart Placeholder */}
            <div className="w-16 h-16 rounded-full border-4 border-zinc-100 mx-auto flex items-center justify-center">
              <span className="text-xs font-bold text-zinc-400">kcal</span>
            </div>
            <div className="text-xs text-zinc-400 uppercase tracking-wide mt-2 font-medium">{t('home.goal')} {summary.goal}</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-600">{summary.left}</div>
            <div className="text-xs text-zinc-400 uppercase tracking-wide mt-1 font-medium">{t('home.left')}</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <MacroBar label={t('home.protein')} value={summary.protein} total={150} color="bg-blue-500" />
          <MacroBar label={t('home.fat')} value={summary.fat} total={70} color="bg-yellow-500" />
          <MacroBar label={t('home.carbs')} value={summary.carbs} total={250} color="bg-orange-500" />
        </div>
      </div>

      {/* Recent Meals */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-lg text-zinc-900">{t('home.today_meals')}</h2>
          <Link to="/camera" className="text-sm font-medium text-emerald-600 hover:text-emerald-500 flex items-center gap-1">
            <Plus className="w-4 h-4" /> {t('home.add_meal')}
          </Link>
        </div>

        {records.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-dashed border-zinc-200">
            <div className="text-zinc-400 text-sm mb-4">{t('home.no_meals')}</div>
            <Link to="/camera" className="inline-flex items-center gap-2 text-sm font-medium text-emerald-600 bg-emerald-50 px-4 py-2 rounded-full hover:bg-emerald-100 transition-colors">
              {t('home.start_tracking')}
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {records.map((record) => (
              <div key={record.id} className="bg-white rounded-2xl p-4 shadow-sm border border-zinc-100 flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-sm">
                    {record.food_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-medium text-zinc-900">{record.food_name}</div>
                    <div className="text-xs text-zinc-500">
                      {format(new Date(record.recorded_at), 'h:mm a')} • {record.nutrition_details?.protein}g {t('home.protein')}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-emerald-600">{Math.round(record.total_calories)}</div>
                  <div className="text-xs text-zinc-400">kcal</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MacroBar({ label, value, total, color }: { label: string, value: number, total: number, color: string }) {
  const percent = Math.min(100, (value / total) * 100);
  return (
    <div className="bg-zinc-50 rounded-xl p-3">
      <div className="flex justify-between text-xs mb-1">
        <span className="font-medium text-zinc-600">{label}</span>
        <span className="text-zinc-400">{value}/{total}g</span>
      </div>
      <div className="h-1.5 bg-zinc-200 rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${percent}%` }}></div>
      </div>
    </div>
  );
}
