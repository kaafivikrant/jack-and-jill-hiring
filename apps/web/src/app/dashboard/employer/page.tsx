'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase,
  Users,
  Plus,
  MessageSquare,
  BarChart3,
  ChevronRight,
  MapPin,
  DollarSign,
  Globe,
  Loader2,
  Sparkles,
  Zap,
  TrendingUp,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

interface Job {
  id: string;
  title: string;
  status: string;
  locationType: string;
  salaryMin: number;
  salaryMax: number;
  salaryCurrency: string;
  _count: { matches: number };
}

interface EmployerProfile {
  id: string;
  companyName: string;
  domain: string;
  domainVerified: boolean;
  logoUrl: string;
  size: string;
  industry: string;
  jobs: Job[];
}

type Tab = 'overview' | 'chat' | 'jobs';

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

export default function EmployerDashboard() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuthStore();
  const [profile, setProfile] = useState<EmployerProfile | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [showJobForm, setShowJobForm] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }

    if (user?.role !== 'employer') {
      router.push('/dashboard/candidate');
      return;
    }

    const fetchProfile = async () => {
      try {
        const res = await api.get('/v1/employers/me');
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
          <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
          <p className="text-slate-500">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const activeJobs = profile?.jobs?.filter((j) => j.status === 'published').length || 0;
  const totalMatches =
    profile?.jobs?.reduce((acc, j) => acc + (j._count?.matches || 0), 0) || 0;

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
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
                  <Building2 className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h2 className="font-bold text-lg">
                    {profile?.companyName || 'Your Company'}
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-500">{profile?.domain}</span>
                    {profile?.domainVerified && (
                      <span className="badge-emerald">
                        <CheckCircle2 className="w-3 h-3" /> Verified
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm mb-6">
                <div className="p-3 rounded-xl bg-slate-50">
                  <p className="text-slate-500">Size</p>
                  <p className="font-semibold">{profile?.size || 'N/A'}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50">
                  <p className="text-slate-500">Industry</p>
                  <p className="font-semibold">{profile?.industry || 'N/A'}</p>
                </div>
              </div>

              <nav className="space-y-1">
                <SidebarButton
                  icon={BarChart3}
                  label="Overview"
                  active={activeTab === 'overview'}
                  onClick={() => setActiveTab('overview')}
                  color="violet"
                />
                <SidebarButton
                  icon={MessageSquare}
                  label="Talk to Jill"
                  active={activeTab === 'chat'}
                  onClick={() => setActiveTab('chat')}
                  color="violet"
                />
                <SidebarButton
                  icon={Briefcase}
                  label="Job Postings"
                  active={activeTab === 'jobs'}
                  onClick={() => setActiveTab('jobs')}
                  color="violet"
                />
              </nav>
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
                  <div className="grid grid-cols-3 gap-4">
                    <StatCard icon={Briefcase} label="Active Jobs" value={activeJobs} color="violet" />
                    <StatCard icon={Users} label="Total Matches" value={totalMatches} color="blue" />
                    <StatCard icon={TrendingUp} label="Fill Rate" value={0} suffix="%" color="emerald" />
                  </div>

                  <motion.div variants={item} className="glass-card p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold">Recent Jobs</h3>
                      <button
                        onClick={() => setShowJobForm(true)}
                        className="btn-primary text-sm py-2 px-4 flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        Post Job
                      </button>
                    </div>
                    <div className="space-y-3">
                      {profile?.jobs?.slice(0, 4).map((job, i) => (
                        <motion.div
                          key={job.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="flex items-center justify-between p-4 rounded-xl bg-slate-50 hover:bg-white hover:shadow-md border border-transparent hover:border-slate-100 transition-all cursor-pointer"
                        >
                          <div className="flex-1">
                            <p className="font-medium">{job.title}</p>
                            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500 mt-1">
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {job.locationType}
                              </span>
                              <span className="flex items-center gap-1">
                                <DollarSign className="w-3 h-3" />
                                {job.salaryCurrency}{' '}
                                {(job.salaryMin / 1000).toFixed(0)}k -{' '}
                                {(job.salaryMax / 1000).toFixed(0)}k
                              </span>
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {job._count.matches} matches
                              </span>
                            </div>
                          </div>
                          <JobStatusBadge status={job.status} />
                        </motion.div>
                      )) || (
                        <div className="text-center py-8">
                          <Briefcase className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                          <p className="text-slate-500">No jobs posted yet.</p>
                          <button
                            onClick={() => setShowJobForm(true)}
                            className="mt-3 btn-primary text-sm"
                          >
                            Post Your First Job
                          </button>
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
                  <ChatPanel agent="jill" />
                </motion.div>
              )}

              {activeTab === 'jobs' && (
                <motion.div
                  key="jobs"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  <div className="glass-card p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="font-semibold">All Jobs</h3>
                      <button
                        onClick={() => setShowJobForm(true)}
                        className="btn-primary text-sm py-2 px-4 flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        Post Job
                      </button>
                    </div>
                    <div className="space-y-3">
                      {profile?.jobs?.map((job) => (
                        <div
                          key={job.id}
                          className="flex items-center justify-between p-4 rounded-xl bg-slate-50 hover:bg-white hover:shadow-md border border-transparent hover:border-slate-100 transition-all"
                        >
                          <div>
                            <p className="font-medium">{job.title}</p>
                            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500 mt-1">
                              <span className="flex items-center gap-1">
                                <Globe className="w-3 h-3" />
                                {job.locationType}
                              </span>
                              <span>{job._count.matches} matches</span>
                            </div>
                          </div>
                          <JobStatusBadge status={job.status} />
                        </div>
                      )) || (
                        <p className="text-slate-500 py-8 text-center">No jobs posted yet.</p>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showJobForm && (
          <JobPostModal
            onClose={() => setShowJobForm(false)}
            onSuccess={() => {
              setShowJobForm(false);
              api.get('/v1/employers/me').then((res) => setProfile(res.data));
            }}
          />
        )}
      </AnimatePresence>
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

function JobStatusBadge({ status }: { status: string }) {
  const config: Record<string, string> = {
    published: 'badge-emerald',
    draft: 'badge-slate',
    paused: 'badge-amber',
    closed: 'badge-rose',
    filled: 'badge-blue',
  };

  return <span className={cn(config[status] || config.draft)}>
    {status.charAt(0).toUpperCase() + status.slice(1)}
  </span>;
}

function ChatPanel({ agent }: { agent: 'jack' | 'jill' }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'agent' as const,
      content: agent === 'jill'
        ? "Hello! I'm Jill, your AI recruiting assistant. I can help you find the perfect candidates for your open roles. What position are you looking to fill today?"
        : "Hello! I'm Jack, your AI career agent.",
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
          agent === 'jill'
            ? "Great! I understand your requirements. Let me search our network of pre-vetted candidates and get back to you with matches."
            : "Thanks for sharing! Let me search for roles that match your profile.",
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
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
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
            className="px-4 py-2 bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-xl hover:shadow-lg disabled:opacity-50 transition-all"
          >
            <Zap className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function JobPostModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [locationType, setLocationType] = useState('hybrid');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await api.post('/v1/jobs', {
        title,
        description,
        location: { type: locationType },
        compensation: {
          salary: {
            currency: 'USD',
            min: parseInt(salaryMin),
            max: parseInt(salaryMax),
            period: 'yearly',
          },
        },
      });
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to create job');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center">
              <Plus className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-xl font-bold">Post a New Job</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400 transition-colors"
          >
            ✕
          </button>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mb-4 p-3 bg-red-50 text-red-600 rounded-xl text-sm border border-red-100"
          >
            {error}
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Job Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-jj"
              placeholder="e.g. Senior Full Stack Engineer"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-jj h-32 resize-none"
              placeholder="Describe the role, requirements, and responsibilities..."
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Location Type</label>
            <div className="flex gap-2">
              {['remote', 'hybrid', 'onsite'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setLocationType(type)}
                  className={cn(
                    'flex-1 py-2.5 rounded-xl text-sm font-medium transition-all border',
                    locationType === type
                      ? 'bg-violet-50 border-violet-300 text-violet-700'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                  )}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Salary Min (USD)</label>
              <input
                type="number"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                className="input-jj"
                placeholder="180000"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Salary Max (USD)</label>
              <input
                type="number"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                className="input-jj"
                placeholder="240000"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full btn-primary flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-white/70 animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 rounded-full bg-white/70 animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 rounded-full bg-white/70 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            ) : (
              <>
                Post Job
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}
