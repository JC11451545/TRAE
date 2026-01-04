import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface FoodRecord {
  id: string;
  food_name: string;
  total_calories: number;
  recorded_at: string;
}

export default function History() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<FoodRecord[]>([]);

  useEffect(() => {
    if (!user) return;

    const fetchHistory = async () => {
      const { data, error } = await supabase
        .from('food_records')
        .select('*')
        .eq('user_id', user.id)
        .order('recorded_at', { ascending: false });

      if (error) {
        console.error('Error fetching history:', error);
      } else {
        setRecords(data || []);
      }
      setLoading(false);
    };

    fetchHistory();
  }, [user]);

  // Group records by date
  const groupedRecords = records.reduce((groups, record) => {
    const date = format(new Date(record.recorded_at), 'yyyy-MM-dd');
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(record);
    return groups;
  }, {} as Record<string, FoodRecord[]>);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen pb-20">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="p-6 pb-24 bg-zinc-50 min-h-screen">
      <h1 className="text-2xl font-bold text-zinc-900 mb-6">{t('history.title')}</h1>
      
      {Object.keys(groupedRecords).length === 0 ? (
        <div className="text-center py-10 text-zinc-400">{t('history.empty')}</div>
      ) : (
        <div className="space-y-6">
          {Object.keys(groupedRecords).map((date) => (
            <div key={date}>
              <h3 className="text-sm font-medium text-zinc-500 mb-3 ml-1">
                {format(new Date(date), 'EEEE, MMMM d')}
              </h3>
              <div className="space-y-3">
                {groupedRecords[date].map((record) => (
                  <div key={record.id} className="bg-white rounded-xl p-4 shadow-sm border border-zinc-100 flex justify-between items-center">
                    <div>
                      <div className="font-medium text-zinc-900">{record.food_name}</div>
                      <div className="text-xs text-zinc-500">
                        {format(new Date(record.recorded_at), 'h:mm a')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-zinc-700">{Math.round(record.total_calories)} kcal</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
