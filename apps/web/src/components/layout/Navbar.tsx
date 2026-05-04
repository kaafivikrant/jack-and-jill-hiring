'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/stores/authStore';
import { LogOut, User, Briefcase, Sparkles } from 'lucide-react';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="sticky top-0 z-50">
      <div className="glass border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/" className="flex items-center gap-2.5 group">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:shadow-blue-500/30 transition-shadow">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold text-xl tracking-tight">
                  Jack <span className="text-slate-300">&</span> Jill
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-2">
              {isAuthenticated && user ? (
                <>
                  <Link
                    href={
                      user.role === 'candidate'
                        ? '/dashboard/candidate'
                        : '/dashboard/employer'
                    }
                    className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100/80 transition-colors text-sm font-medium"
                  >
                    {user.role === 'candidate' ? (
                      <User className="w-4 h-4 text-blue-500" />
                    ) : (
                      <Briefcase className="w-4 h-4 text-violet-500" />
                    )}
                    <span className="capitalize hidden sm:inline">{user.role}</span>
                  </Link>
                  <button
                    onClick={logout}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-red-50 text-slate-600 hover:text-red-600 transition-colors text-sm font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Logout</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-4 py-2 rounded-xl hover:bg-slate-100 text-sm font-medium transition-colors"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="btn-primary text-sm py-2 px-5"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.nav>
  );
}
