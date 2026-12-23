import React, { useState } from 'react';
import { LoginForm } from '../features/auth/components/LoginForm.jsx';
import { RegisterForm } from '../features/auth/components/RegisterForm.jsx';
import { SecurityQuestionRecovery } from '../features/auth/components/SecurityQuestionRecovery.jsx';
import { BrandLogo } from '../shared/components/ui/BrandLogo.jsx';
import { ShieldCheck } from 'lucide-react';

export default function Login() {
  const [view, setView] = useState('login'); // 'login' | 'register' | 'recover'

  return (
    <div className="min-h-screen auth-canvas-bg flex items-center justify-center p-4 sm:p-6">
      <div
        className={`w-full ${view === 'register' ? 'max-w-[490px]' : 'max-w-[420px]'} bg-[#182229] rounded-2xl p-7 sm:p-8 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.5)] border border-[#222d34]`}
      >
        {/* Logo and Brand Header */}
        <div className="flex flex-col items-center justify-center mb-6">
          <BrandLogo size="lg" />
          <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#8696a0]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#00a884]" />
            End-to-end encrypted messaging
          </div>
        </div>

        {/* Dynamic Form Mounting */}
        {view === 'login' && (
          <LoginForm
            onToggleForm={() => setView('register')}
            onToggleRecovery={() => setView('recover')}
          />
        )}
        {view === 'register' && (
          <RegisterForm onToggleForm={() => setView('login')} />
        )}
        {view === 'recover' && (
          <SecurityQuestionRecovery onCancel={() => setView('login')} />
        )}
      </div>
    </div>
  );
}
