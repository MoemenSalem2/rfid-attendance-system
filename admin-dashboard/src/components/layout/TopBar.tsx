'use client';

import { useAuth } from '@/lib/auth-context';
import { useTheme } from 'next-themes';
import { useI18n } from '@/lib/i18n-context';
import { Button } from '@/components/ui/button';
import { LogOut, Bell, Globe, Moon, Sun } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { useEffect, useState } from 'react';

export function TopBar() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useI18n();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <div className="w-full bg-background border-b px-6 py-2 flex items-center justify-between text-sm text-muted-foreground transition-colors">
      <div className="flex items-center space-x-2">
        <span className="font-semibold text-foreground">{t('Vistula University in Warsaw')}</span>
      </div>
      
      <div className="flex items-center space-x-4">
        {user && (
          <div className="flex items-center space-x-2">
            <span>{t('User')}: <strong>{user.username}</strong></span>
            <span className="px-2 border-l border-r border-border">{user.role}</span>
          </div>
        )}
        
        <div className="flex items-center space-x-1">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6"
            onClick={() => setLang('EN')}
          >
            <span className={lang === 'EN' ? 'font-bold text-foreground' : ''}>EN</span>
          </Button>
          <span className="text-border">|</span>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6"
            onClick={() => setLang('PL')}
          >
            <span className={lang === 'PL' ? 'font-bold text-foreground' : ''}>PL</span>
          </Button>
        </div>

        {mounted && (
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        )}

        <Button variant="ghost" size="sm" onClick={logout} className="h-6 px-2 text-muted-foreground hover:text-foreground">
          <LogOut className="w-3 h-3 mr-1" />
          {t('Log out')}
        </Button>
      </div>
    </div>
  );
}
