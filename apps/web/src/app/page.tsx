'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  MessageCircle,
  Search,
  Shield,
  Zap,
  Users,
  TrendingUp,
  ArrowRight,
  Sparkles,
  Bot,
  Briefcase,
  Globe,
  Award,
  CheckCircle2,
} from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 overflow-hidden">
      {/* Navigation spacer */}
      <div className="h-16" />

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 px-4 overflow-hidden">
        {/* Background decorations */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-1/4 w-72 h-72 bg-jj-blue-400/10 rounded-full blur-3xl animate-float" />
          <div className="absolute top-40 right-1/4 w-96 h-96 bg-jj-violet-400/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
          <div className="absolute bottom-20 left-1/2 w-64 h-64 bg-jj-emerald-400/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-1.5s' }} />
        </div>

        <div className="max-w-7xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-jj-blue-200 rounded-full shadow-sm mb-8">
              <Sparkles className="w-4 h-4 text-jj-blue-500" />
              <span className="text-sm font-medium text-jj-navy">AI-Native Hiring Platform</span>
            </div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold mb-8 leading-tight"
          >
            Meet{' '}
            <span className="relative">
              <span className="text-jj-blue-600">Jack</span>
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.4, delay: 0.5 }}
                className="absolute -bottom-2 left-0 right-0 h-2 bg-jj-blue-200/60 rounded-full origin-left"
              />
            </span>{' '}
            and{' '}
            <span className="relative">
              <span className="text-jj-violet-600">Jill</span>
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.4, delay: 0.7 }}
                className="absolute -bottom-2 left-0 right-0 h-2 bg-jj-violet-200/60 rounded-full origin-left"
              />
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg sm:text-xl md:text-2xl text-slate-500 max-w-3xl mx-auto mb-12 leading-relaxed"
          >
            The first agent-to-agent hiring platform where{' '}
            <span className="font-semibold text-jj-navy">AI agents negotiate</span>{' '}
            before humans ever meet. 200,000+ professionals. 1,000+ startups.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link
              href="/register?role=candidate"
              className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-jj-blue-600 text-white rounded-2xl font-semibold text-lg shadow-xl shadow-jj-blue-500/25 hover:shadow-2xl hover:shadow-jj-blue-500/30 hover:-translate-y-0.5 transition-all duration-300"
            >
              <Bot className="w-5 h-5" />
              Find a Job with Jack
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href="/register?role=employer"
              className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-jj-violet-600 text-white rounded-2xl font-semibold text-lg shadow-xl shadow-jj-violet-500/25 hover:shadow-2xl hover:shadow-jj-violet-500/30 hover:-translate-y-0.5 transition-all duration-300"
            >
              <Briefcase className="w-5 h-5" />
              Hire with Jill
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>

          {/* Trust badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="mt-16 flex flex-wrap items-center justify-center gap-8 text-slate-400"
          >
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              <span className="text-sm">SOC 2 Certified</span>
            </div>
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4" />
              <span className="text-sm">GDPR Compliant</span>
            </div>
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4" />
              <span className="text-sm">$20M Seed Funding</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="py-12 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { value: '200K+', label: 'Professionals', icon: Users },
              { value: '1,000+', label: 'Startups', icon: Briefcase },
              { value: '14M+', label: 'Jobs Scanned Daily', icon: Search },
              { value: '$20M', label: 'Seed Funding', icon: TrendingUp },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="text-center"
              >
                <div className="flex justify-center mb-2">
                  <stat.icon className="w-5 h-5 text-jj-blue-500" />
                </div>
                <div className="text-3xl md:text-4xl font-extrabold gradient-text">{stat.value}</div>
                <div className="text-sm text-slate-500 font-medium mt-1">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-extrabold mb-4">How It Works</h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">
              Bot-to-bot negotiation powered by structured data exchange and automated deal-making
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: MessageCircle,
                color: 'blue',
                title: 'Talk to Jack',
                description:
                  'Your free AI career agent scans 14M+ jobs daily, runs mock interviews, benchmarks salary, and builds your structured profile from resumes and conversations.',
                features: ['Resume parsing', 'Mock interviews', 'Salary benchmarking', 'WhatsApp & Voice'],
              },
              {
                icon: Search,
                color: 'violet',
                title: 'Jill Finds Matches',
                description:
                  'Jill learns your hiring brief, then searches our pre-vetted network of 200,000+ professionals with evidence-based matching.',
                features: ['Skill taxonomy', 'Evidence packets', 'ATS sync', 'Bias audit'],
              },
              {
                icon: Zap,
                color: 'emerald',
                title: 'Negotiate & Hire',
                description:
                  'Jack and Jill negotiate salary, equity, remote policy, and start dates using structured contract schemas before humans meet.',
                features: ['Contract schemas', '3-round negotiation', 'Escalation logic', 'Compliance guardrails'],
              },
            ].map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                className="group relative bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-500"
              >
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 ${
                    feature.color === 'blue'
                      ? 'bg-jj-blue-50 text-jj-blue-600'
                      : feature.color === 'violet'
                      ? 'bg-jj-violet-50 text-jj-violet-600'
                      : 'bg-jj-emerald-50 text-jj-emerald-600'
                  }`}
                >
                  <feature.icon className="w-7 h-7" />
                </div>

                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-slate-500 mb-6 leading-relaxed">{feature.description}</p>

                <ul className="space-y-3">
                  {feature.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-slate-600">
                      <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${
                        feature.color === 'blue'
                          ? 'text-jj-blue-500'
                          : feature.color === 'violet'
                          ? 'text-jj-violet-500'
                          : 'text-jj-emerald-500'
                      }`} />
                      {f}
                    </li>
                  ))}
                </ul>

                <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-jj-blue-500/5 to-jj-violet-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* For Candidates / Employers */}
      <section className="py-24 px-4 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="bg-gradient-to-br from-jj-blue-500 to-jj-blue-700 rounded-3xl p-10 text-white relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full text-sm font-medium mb-6">
                  <Bot className="w-4 h-4" />
                  For Candidates
                </div>
                <h3 className="text-3xl font-bold mb-4">Let Jack find your next role</h3>
                <p className="text-blue-100 mb-8 leading-relaxed">
                  Free AI career coaching, real-time salary benchmarking, and mock interviews.
                  Talk to Jack on web, WhatsApp, or voice.
                </p>
                <ul className="space-y-3 mb-8">
                  {[
                    '500+ virtual coffee chats daily',
                    'Evidence packets with your work',
                    'Direct introductions to hiring managers',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2 text-blue-100">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register?role=candidate"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-jj-blue-700 rounded-xl font-semibold hover:bg-blue-50 transition"
                >
                  Get Started Free
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="bg-gradient-to-br from-jj-violet-500 to-jj-violet-700 rounded-3xl p-10 text-white relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full text-sm font-medium mb-6">
                  <Briefcase className="w-4 h-4" />
                  For Employers
                </div>
                <h3 className="text-3xl font-bold mb-4">Let Jill do the recruiting</h3>
                <p className="text-violet-100 mb-8 leading-relaxed">
                  AI pre-screening reduces time-to-hire by 70%. Integrates with Ashby,
                  Greenhouse, Lever, Workday, and SuccessFactors.
                </p>
                <ul className="space-y-3 mb-8">
                  {[
                    'Evidence-based candidate scoring',
                    'Bias-resistant screening',
                    'Automated negotiation protocols',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2 text-violet-100">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register?role=employer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-jj-violet-700 rounded-xl font-semibold hover:bg-violet-50 transition"
                >
                  Start Hiring
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ATS Integrations */}
      <section className="py-20 px-4 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h3 className="text-2xl font-bold text-slate-400 mb-8">
              Integrates with your existing ATS
            </h3>
            <div className="flex flex-wrap justify-center gap-8 items-center opacity-60">
              {['Ashby', 'Greenhouse', 'Lever', 'Workday', 'SuccessFactors'].map((name) => (
                <div
                  key={name}
                  className="px-6 py-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-500 font-semibold text-sm hover:border-jj-blue-300 hover:text-jj-navy transition-colors"
                >
                  {name}
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 bg-jj-navy text-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-jj-blue-500 to-jj-violet-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">J</span>
              </div>
              <span className="font-bold text-lg">Jack & Jill</span>
            </div>
            <p className="text-slate-400 text-sm">
              Tinker Tailor Talent Ltd. London & San Francisco.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
