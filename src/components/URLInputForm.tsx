'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { urlSchema } from '@/lib/utils';

const formSchema = z.object({
  url: urlSchema,
});

type FormData = z.infer<typeof formSchema>;

interface URLInputFormProps {
  onAnalyze?: (url: string) => void;
  loading?: boolean;
  className?: string;
}

export function URLInputForm({ onAnalyze, loading = false, className = '' }: URLInputFormProps) {
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
  });

  const onSubmit = async (data: FormData) => {
    setError(null);
    
    if (onAnalyze) {
      onAnalyze(data.url);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={`w-full ${className}`}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <input
              {...register('url')}
              type="text"
              placeholder="https://example.com"
              disabled={loading}
              style={{
                width: '100%',
                padding: '0.875rem 1rem',
                fontSize: '1rem',
                border: '2px solid #E5E7EB',
                borderRadius: '0.5rem',
                outline: 'none',
                transition: 'all 0.15s ease',
                backgroundColor: loading ? '#F9FAFB' : 'white',
                color: '#111827',
                cursor: loading ? 'not-allowed' : 'text'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#00A6A6';
                e.target.style.boxShadow = '0 0 0 3px rgba(0, 166, 166, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#E5E7EB';
                e.target.style.boxShadow = 'none';
              }}
            />
            {errors.url && (
              <p className="mt-2 text-sm" style={{ color: '#EF4444', fontWeight: '500' }}>
                {errors.url.message}
              </p>
            )}
            {error && (
              <p className="mt-2 text-sm" style={{ color: '#EF4444', fontWeight: '500' }}>
                {error}
              </p>
            )}
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="btn-primary whitespace-nowrap px-8 py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            style={{ minWidth: '140px' }}
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Analyzing...
              </>
            ) : (
              'Analyze'
            )}
          </button>
        </div>
        
        {loading && (
          <div className="text-sm text-center" style={{ color: '#6B7280' }}>
            Scanning page for StackAdapt pixels... This may take up to 30 seconds.
          </div>
        )}
      </div>
    </form>
  );
}

