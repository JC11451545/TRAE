import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera as CameraIcon, Upload, Loader2, Check, AlertCircle } from 'lucide-react';
import { identifyFood } from '../lib/gemini';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

interface NutritionInfo {
  food_name: string;
  weight_grams: number;
  calories_per_100g: number;
  total_calories: number;
  nutrition: {
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
  };
  confidence: number;
}

export default function Camera() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [image, setImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<NutritionInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setImage(base64String);
        setResult(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerCamera = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const analyzeImage = async () => {
    if (!image) return;

    setAnalyzing(true);
    setError(null);
    
    try {
      // Remove data:image/jpeg;base64, prefix
      const base64Data = image.split(',')[1];
      const data = await identifyFood(base64Data);
      
      if (!data) {
        throw new Error('Could not identify food in image');
      }
      
      setResult(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || t('camera.error_analyze'));
    } finally {
      setAnalyzing(false);
    }
  };

  const saveRecord = async () => {
    if (!result || !user) return;
    
    setSaving(true);
    try {
      const { error } = await supabase.from('food_records').insert({
        user_id: user.id,
        food_name: result.food_name,
        weight_grams: result.weight_grams,
        total_calories: result.total_calories,
        nutrition_details: result.nutrition,
        image_path: null, // We could upload image to storage here if bucket exists
      });

      if (error) throw error;
      
      navigate('/');
    } catch (err: any) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="p-6 pb-24 min-h-screen bg-zinc-50">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900">{t('camera.title')}</h1>
        <p className="text-zinc-500">{t('camera.subtitle')}</p>
      </header>

      {/* Image Preview Area */}
      <div 
        className={clsx(
          "relative aspect-square rounded-2xl overflow-hidden shadow-sm border-2 border-dashed border-zinc-200 bg-zinc-100 mb-6 flex flex-col items-center justify-center transition-all",
          image ? "border-solid border-transparent" : "hover:bg-zinc-200 hover:border-zinc-300 cursor-pointer"
        )}
        onClick={() => !image && triggerCamera()}
      >
        {image ? (
          <img src={image} alt="Food preview" className="w-full h-full object-cover" />
        ) : (
          <div className="text-center p-6">
            <div className="bg-emerald-100 p-4 rounded-full inline-flex mb-4">
              <CameraIcon className="w-8 h-8 text-emerald-600" />
            </div>
            <p className="text-zinc-500 font-medium">{t('camera.tap_to_take')}</p>
          </div>
        )}
        
        <input 
          type="file" 
          accept="image/*" 
          capture="environment"
          className="hidden" 
          ref={fileInputRef}
          onChange={handleImageSelect}
        />
        
        {image && !analyzing && !result && (
           <button 
             onClick={(e) => { e.stopPropagation(); triggerCamera(); }}
             className="absolute bottom-4 right-4 bg-white/90 backdrop-blur p-2 rounded-full shadow text-zinc-600 hover:text-zinc-900"
           >
             <Upload className="w-5 h-5" />
           </button>
        )}
      </div>

      {/* Actions & Results */}
      <div className="space-y-4">
        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            {error}
          </div>
        )}

        {image && !result && (
          <button
            onClick={analyzeImage}
            disabled={analyzing}
            className="w-full bg-emerald-600 text-white py-4 rounded-xl font-semibold shadow-lg shadow-emerald-200 hover:bg-emerald-500 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {t('camera.analyzing')}
              </>
            ) : (
              t('camera.analyze')
            )}
          </button>
        )}

        {result && (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-zinc-100 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-xl font-bold text-zinc-900">{result.food_name}</h2>
                <p className="text-zinc-500 text-sm">
                  {t('camera.confidence')}: {Math.round(result.confidence * 100)}%
                </p>
              </div>
              <div className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-sm font-medium">
                {result.total_calories} kcal
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 mb-6">
              <NutrientBox label={t('home.protein')} value={`${result.nutrition.protein}g`} color="bg-blue-50 text-blue-700" />
              <NutrientBox label={t('home.fat')} value={`${result.nutrition.fat}g`} color="bg-yellow-50 text-yellow-700" />
              <NutrientBox label={t('home.carbs')} value={`${result.nutrition.carbs}g`} color="bg-orange-50 text-orange-700" />
              <NutrientBox label={t('home.carbs')} value={`${result.nutrition.fiber}g`} color="bg-green-50 text-green-700" />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => { setImage(null); setResult(null); }}
                className="flex-1 py-3 px-4 rounded-xl border border-zinc-200 text-zinc-600 font-medium hover:bg-zinc-50"
              >
                {t('camera.retake')}
              </button>
              <button
                onClick={saveRecord}
                disabled={saving}
                className="flex-1 bg-emerald-600 text-white py-3 px-4 rounded-xl font-medium shadow hover:bg-emerald-500 flex items-center justify-center gap-2"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    {t('camera.save')}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function NutrientBox({ label, value, color }: { label: string, value: string, color: string }) {
  return (
    <div className={clsx("rounded-xl p-2 text-center", color)}>
      <div className="font-bold text-sm">{value}</div>
      <div className="text-[10px] opacity-80 uppercase tracking-wide">{label}</div>
    </div>
  );
}
