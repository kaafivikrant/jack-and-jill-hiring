'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase,
  TrendingUp,
  Star,
  MessageSquare,
  User,
  ChevronRight,
  Sparkles,
  Zap,
  Award,
  MapPin,
  DollarSign,
  Clock,
  Loader2,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

interface Match {
  id: string;
  overallScore: number;
  status: string;
  job: {
    id: string;
    title: string;
    salaryMin: number;
    salaryMax: number;
    salaryCurrency: string;
    locationType: string;
    employer: { companyName: string };
  };
}

interface CandidateProfile {
  id: string;
  headline: string;
  summary: string;
  profileCompleteness: number;
  remotePreference: string;
  skills: Array<{
    skill: { name: string };
    proficiency: number;
    yearsExperience: number;
  }>;
  matches: Match[];
}

type Tab = 'overview' | 'chat' | 'matches';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function CandidateDashboard() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuthStore();
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }

    if (user?.role !== 'candidate') {
      router.push('/dashboard/employer');
      return;
    }

    const fetchProfile = async () => {
      try {
        const res = await api.get('/v1/candidates/me');
        setProfile(res.data);
      } catch {
        console.error('Failed to fetch profile');
      } finally {
        setIsLoading(false);
      }
    };

    if (user) fetchProfile();
  }, [user, authLoading, router]);

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <p className="text-slate-500">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const completeness = profile?.profileCompleteness || 0;
  const totalMatches = profile?.matches?.length || 0;
  const avgScore = totalMatches
    ? Math.round(
        profile!.matches.reduce((a, m) => a + (m.overallScore || 0), 0) / totalMatches
      )
    : 0;
  const interviews =
    profile?.matches?.filter((m) => ['interview', 'offer', 'hired'].includes(m.status))
      .length || 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card p-6"
            >
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                  <User className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h2 className="font-bold text-lg">{profile?.headline || 'Your Profile'}</h2>
                  <p className="text-sm text-slate-500">{user.email}</p>
                </div>
              </div>

              <div className="mb-6">
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-slate-700">Profile Strength</span>
                  <span className="font-bold text-blue-600">{completeness}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${completeness}%` }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500"
                  />
                </div>
              </div>

              <nav className="space-y-1">
                <SidebarButton
                  icon={TrendingUp}
                  label="Overview"
                  active={activeTab === 'overview'}
                  onClick={() => setActiveTab('overview')}
                  color="blue"
                />
                <SidebarButton
                  icon={MessageSquare}
                  label="Talk to Jack"
                  active={activeTab === 'chat'}
                  onClick={() => setActiveTab('chat')}
                  color="blue"
                />
                <SidebarButton
                  icon={Briefcase}
                  label="My Matches"
                  active={activeTab === 'matches'}
                  onClick={() => setActiveTab('matches')}
                  color="blue"
                />
              </nav>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-5"
            >
              <h3 className="font-semibold text-sm mb-3">Top Skills</h3>
              <div className="flex flex-wrap gap-2">
                {profile?.skills?.length ? (
                  profile.skills.map((s) => (
                    <span
                      key={s.skill.name}
                      className="badge-blue"
                    >
                      {s.skill.name}{' '}
                      <span className="text-blue-400">({s.proficiency}/5)</span>
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-slate-400">No skills added yet</span>
                )}
              </div>
            </motion.div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <AnimatePresence mode="wait">
              {activeTab === 'overview' && (
                <motion.div
                  key="overview"
                  variants={container}
                  initial="hidden"
                  animate="show"
                  exit={{ opacity: 0 }}
                  className="space-y-6"
                >
                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4">
                    <StatCard icon={Briefcase} label="Matches" value={totalMatches} color="blue" />
                    <StatCard icon={Star} label="Avg Score" value={avgScore} suffix="%" color="violet" />
                    <StatCard icon={Award} label="Interviews" value={interviews} color="emerald" />
                  </div>

                  {/* Quick Actions */}
                  <motion.div variants={item} className="glass-card p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold">Quick Actions</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        onClick={() => setActiveTab('chat')}
                        className="flex items-center gap-3 p-4 rounded-xl bg-blue-50 border border-blue-100 hover:bg-blue-100 transition-colors text-left"
                      >
                        <div className="w-10 h-10 rounded-lg bg-blue-500 flex items-center justify-center">
                          <MessageSquare className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">Talk to Jack</p>
                          <p className="text-xs text-slate-500">Find your next role</p>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveTab('matches')}
                        className="flex items-center gap-3 p-4 rounded-xl bg-violet-50 border border-violet-100 hover:bg-violet-100 transition-colors text-left"
                      >
                        <div className="w-10 h-10 rounded-lg bg-violet-500 flex items-center justify-center">
                          <Briefcase className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">View Matches</p>
                          <p className="text-xs text-slate-500">{totalMatches} opportunities</p>
                        </div>
                      </button>
                    </div>
                  </motion.div>

                  {/* Recent Matches */}
                  <motion.div variants={item} className="glass-card p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold">Recent Matches</h3>
                      <button
                        onClick={() => setActiveTab('matches')}
                        className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
                      >
                        View all <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-3">
                      {profile?.matches?.slice(0, 3).map((match, i) => (
                        <motion.div
                          key={match.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="flex items-center justify-between p-4 rounded-xl bg-slate-50 hover:bg-white hover:shadow-md border border-transparent hover:border-slate-100 transition-all cursor-pointer"
                        >
                          <div>
                            <p className="font-medium">{match.job.title}</p>
                            <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                              <span>{match.job.employer.companyName}</span>
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {match.job.locationType}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <ScoreRing score={match.overallScore || 0} />
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          </div>
                        </motion.div>
                      )) || (
                        <div className="text-center py-8">
                          <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                          <p className="text-slate-500">No matches yet.</p>
                          <p className="text-sm text-slate-400">Complete your profile to get started.</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </motion.div>
              )}

              {activeTab === 'chat' && (
                <motion.div
                  key="chat"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="h-[600px]"
                >
                  <ChatPanel agent="jack" />
                </motion.div>
              )}

              {activeTab === 'matches' && (
                <motion.div
                  key="matches"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  <div className="glass-card p-6">
                    <h3 className="font-semibold mb-4">All Matches</h3>
                    <div className="space-y-3">
                      {profile?.matches?.map((match) => (
                        <div
                          key={match.id}
                          className="flex items-center justify-between p-4 rounded-xl bg-slate-50 hover:bg-white hover:shadow-md border border-transparent hover:border-slate-100 transition-all"
                        >
                          <div className="flex-1">
                            <p className="font-medium">{match.job.title}</p>
                            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500 mt-1">
                              <span>{match.job.employer.companyName}</span>
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {match.job.locationType}
                              </span>
                              <span className="flex items-center gap-1">
                                <DollarSign className="w-3 h-3" />
                                {match.job.salaryCurrency}{' '}
                                {(match.job.salaryMin / 1000).toFixed(0)}k -{' '}
                                {(match.job.salaryMax / 1000).toFixed(0)}k
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <StatusBadge status={match.status} />
                            <ScoreRing score={match.overallScore || 0} />
                          </div>
                        </div>
                      )) || (
                        <p className="text-slate-500 py-8 text-center">No matches yet.</p>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

function SidebarButton({
  icon: Icon,
  label,
  active,
  onClick,
  color,
}: {
  icon: React.ElementType;
  label: string;
  active: boolean;
  onClick: () => void;
  color: 'blue' | 'violet';
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
        active
          ? color === 'blue'
            ? 'bg-blue-50 text-blue-700'
            : 'bg-violet-50 text-violet-700'
          : 'text-slate-600 hover:bg-slate-50'
      )}
    >
      <Icon className={cn('w-4 h-4', active && 'text-current')} />
      {label}
    </button>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  suffix = '',
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  suffix?: string;
  color: 'blue' | 'violet' | 'emerald';
}) {
  const colorMap = {
    blue: 'from-blue-500 to-blue-600',
    violet: 'from-violet-500 to-violet-600',
    emerald: 'from-emerald-500 to-emerald-600',
  };

  return (
    <motion.div
      variants={item}
      className="glass-card p-5"
    >
      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${colorMap[color]} flex items-center justify-center shadow-lg mb-3`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="text-3xl font-extrabold">
        {value}
        {suffix && <span className="text-lg font-semibold text-slate-400 ml-0.5">{suffix}</span>}
      </div>
      <div className="text-sm text-slate-500 font-medium">{label}</div>
    </motion.div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const color = score >= 80 ? '#3b82f6' : score >= 60 ? '#8b5cf6' : '#f59e0b';

  return (
    <div className="relative w-12 h-12 flex items-center justify-center">
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="4"
        />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-1000"
        />
      </svg>
      <span className="absolute text-xs font-bold">{score}</span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<
    string,
    { className: string; label: string }
  > = {
    suggested: { className: 'badge-blue', label: 'Suggested' },
    contacted: { className: 'badge-violet', label: 'Contacted' },
    screening: { className: 'badge-amber', label: 'Screening' },
    interview: { className: 'badge-violet', label: 'Interview' },
    offer: { className: 'badge-emerald', label: 'Offer' },
    hired: { className: 'badge-emerald', label: 'Hired' },
    rejected: { className: 'badge-rose', label: 'Rejected' },
    withdrawn: { className: 'badge-slate', label: 'Withdrawn' },
  };

  const c = config[status] || config.suggested;

  return <span className={c.className}>{c.label}</span>;
}

function ChatPanel({ agent }: { agent: 'jack' | 'jill' }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'agent' as const,
      content: agent === 'jack'
        ? "Hello! I'm Jack, your AI career agent. I'd love to help you find your next opportunity. To get started, could you tell me a bit about your current role and what you're looking for next?"
        : "Hello! I'm Jill, your AI recruiting assistant. I can help you find the perfect candidates for your open roles. What position are you looking to fill today?",
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user' as const, content: input };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const agentMsg = {
        id: `a-${Date.now()}`,
        role: 'agent' as const,
        content:
          agent === 'jack'
            ? "Thanks for sharing! Based on what you've told me, I can see some great opportunities. Let me search for roles that match your profile."
            : 'Great! I understand your requirements. Let me search our network of pre-vetted candidates and get back to you with matches.',
      };
      setMessages((m) => [...m, agentMsg]);
      setIsTyping(false);
    }, 1500);
  };

  return (
    <div className="flex flex-col h-full glass-card overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3">
        <div className={`w-2.5 h-2.5 rounded-full ${agent === 'jack' ? 'bg-blue-500' : 'bg-violet-500'} animate-pulse`} />
        <div>
          <h3 className="font-semibold capitalize">{agent}</h3>
          <p className="text-xs text-slate-500">{agent === 'jack' ? 'AI Career Agent' : 'AI Recruiter'}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((msg, i) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i === messages.length - 1 ? 0 : 0 }}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'agent' && (
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                agent === 'jack' ? 'bg-blue-100' : 'bg-violet-100'
              }`}>
                <Sparkles className={`w-4 h-4 ${agent === 'jack' ? 'text-blue-600' : 'text-violet-600'}`} />
              </div>
            )}
            <div
              className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {msg.content}
            </div>
          </motion.div>
        ))}

        {isTyping && (
          <div className="flex gap-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              agent === 'jack' ? 'bg-blue-100' : 'bg-violet-100'
            }`}>
              <Sparkles className={`w-4 h-4 ${agent === 'jack' ? 'text-blue-600' : 'text-violet-600'}`} />
            </div>
            <div className="bg-slate-100 px-4 py-3 rounded-2xl flex gap-1">
              <div className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-100">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={`Message ${agent}...`}
            className="input-jj flex-1"
            disabled={isTyping}
          />
          <button
            onClick={handleSend}
            disabled={isTyping || !input.trim()}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-violet-600 text-white rounded-xl hover:shadow-lg disabled:opacity-50 transition-all"
          >
            <Zap className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
