import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Crown,
  Flame,
  Gavel,
  Layers,
  MessageSquare,
  MonitorPlay,
  Radio,
  Sparkles,
  Target,
  Volume2,
  Zap
} from 'lucide-react';
import {
  ChatBoxWidget,
  GoalTrackerWidget,
  TopGifterWidget
} from '../components/OverlayWidgets';
import type { LiveEvent } from '../types';

const DEMO_EVENTS: LiveEvent[] = [
  {
    id: 'demo-1',
    type: 'chat',
    uniqueId: 'rafi_id',
    nickname: 'Rafi Gaming',
    comment: 'Gila overlay-nya mulus banget kayak IndoFinity! 🔥',
    isSubscriber: true,
    timestamp: Date.now() - 12000
  },
  {
    id: 'demo-2',
    type: 'gift',
    uniqueId: 'sultan_kevin',
    nickname: 'Sultan Kevin',
    giftName: 'Galaxy',
    giftIcon: '🌌',
    giftTier: 'legendary',
    giftColor: '#818cf8',
    repeatCount: 1,
    coins: 1000,
    timestamp: Date.now() - 6000
  },
  {
    id: 'demo-3',
    type: 'follow',
    uniqueId: 'sinta_live',
    nickname: 'Sinta Live',
    timestamp: Date.now() - 2000
  }
];

const DEMO_LEADERBOARD = [
  { uniqueId: 'sultan_kevin', nickname: 'Sultan Kevin', totalCoins: 4250, giftCount: 7, avatar: '' },
  { uniqueId: 'rafi_id', nickname: 'Rafi Gaming', totalCoins: 1850, giftCount: 12, avatar: '' },
  { uniqueId: 'putri_chan', nickname: 'Putri Chan', totalCoins: 920, giftCount: 5, avatar: '' }
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [quickRoom, setQuickRoom] = useState('demo');

  const handleQuickStart = (e: React.FormEvent) => {
    e.preventDefault();
    const slug =
      quickRoom
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '') || 'demo';
    navigate(`/dashboard/${slug}`);
  };

  return (
    <div className="min-h-screen bg-[#070913] text-slate-100">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070913]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 shadow-lg shadow-fuchsia-500/25">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                D<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-400">finity</span>
              </span>
              <span className="ml-2 hidden rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-300 ring-1 ring-violet-500/30 sm:inline-block">
                ID STREAM TOOLS
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#fitur" className="transition hover:text-white">
              Fitur Overlay
            </a>
            <a href="#cara-kerja" className="transition hover:text-white">
              Cara Pakai OBS
            </a>
            <a href="#harga" className="transition hover:text-white">
              Gratis & Add-on
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/overlay/demo/all"
              target="_blank"
              className="hidden rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 sm:inline-flex sm:items-center sm:gap-1.5"
            >
              <MonitorPlay className="h-3.5 w-3.5 text-cyan-400" /> Live Demo OBS
            </Link>
            <Link
              to="/dashboard/demo"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-fuchsia-600/30 transition hover:brightness-110"
            >
              Buka Dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="cyber-grid-bg relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-28">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="pointer-events-none absolute top-24 right-1/4 h-96 w-96 rounded-full bg-cyan-500/15 blur-[120px]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-bold text-cyan-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
                Terhubung Real-Time ke TikTok LIVE & OBS Studio
              </div>

              <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[54px]">
                Bikin Siaran{' '}
                <span className="bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
                  TikTok LIVE
                </span>{' '}
                Makin Interaktif & Ramai Gift
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Platform all-in-one bergaya IndoFinity untuk kreator Indonesia. Pasang{' '}
                <strong className="text-white">Chat Overlay, Goal Tracker, Top Gifter, Alert Gift + TTS Indonesia</strong>{' '}
                langsung ke OBS atau TikTok LIVE Studio dalam hitungan detik.
              </p>

              {/* Quick Launch Form */}
              <form
                onSubmit={handleQuickStart}
                className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
              >
                <div className="relative flex-1">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-xs text-slate-400">
                    room/
                  </span>
                  <input
                    type="text"
                    value={quickRoom}
                    onChange={(e) => setQuickRoom(e.target.value)}
                    placeholder="nama-channel-kamu"
                    className="w-full rounded-xl border border-white/15 bg-slate-900/80 py-3.5 pr-4 pl-14 text-sm font-semibold text-white placeholder-slate-500 outline-none ring-violet-500/40 transition focus:border-violet-400 focus:ring-4"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-fuchsia-600/30 transition hover:brightness-110"
                >
                  Mulai Gratis Sekarang <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-400" /> Tanpa install aplikasi berat
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-400" /> Ada Simulator Event Live
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-400" /> Support OBS & TikTok Studio
                </span>
              </div>
            </div>

            {/* Right Interactive Live Preview */}
            <div className="lg:col-span-6">
              <div className="relative rounded-3xl border border-white/15 bg-gradient-to-b from-slate-900/90 to-[#0a0f22]/95 p-5 shadow-[0_24px_80px_rgba(139,92,246,0.25)]">
                <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 font-mono text-xs text-slate-400">
                      OBS Browser Source Preview
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-300 ring-1 ring-rose-500/30">
                    <Radio className="h-3 w-3 animate-pulse" /> LIVE PREVIEW
                  </span>
                </div>

                <div className="space-y-4">
                  <GoalTrackerWidget
                    config={{
                      title: 'Target Mabar + Giveaway 2000 Koin',
                      metric: 'coins',
                      current: 1450,
                      target: 2000,
                      theme: 'gradient',
                      accentColor: '#8b5cf6',
                      secondaryColor: '#ec4899',
                      showPercentage: true,
                      celebrateOnComplete: true
                    }}
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <ChatBoxWidget
                      events={DEMO_EVENTS}
                      config={{
                        theme: 'cyber',
                        fontSize: 13,
                        maxMessages: 3,
                        showAvatar: true,
                        showBadges: true,
                        showTimestamp: false,
                        accentColor: '#22d3ee',
                        autoFadeSeconds: 0
                      }}
                    />
                    <TopGifterWidget
                      leaderboard={DEMO_LEADERBOARD}
                      config={{
                        title: 'Top Sultan Live',
                        maxItems: 3,
                        theme: 'gold',
                        showCoins: true,
                        accentColor: '#f59e0b'
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features Grid */}
      <section id="fitur" className="border-t border-white/10 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold tracking-widest text-cyan-400 uppercase">
              Fitur Utama Streamer
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Semua Overlay Penting dalam Satu Dashboard
            </h2>
            <p className="mt-3 text-sm text-slate-400 sm:text-base">
              Dirancang khusus untuk alur kerja streamer TikTok LIVE Indonesia — cepat disetting,
              ringan di OBS, dan langsung bereaksi secara real-time.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: MessageSquare,
                color: 'from-cyan-500 to-blue-600',
                title: 'Live Chat Box Overlay',
                desc: 'Tampilkan komentar penonton, badge MOD/SUB, serta sorotan khusus untuk gift dan follow langsung di layar live dengan 4 tema modern.'
              },
              {
                icon: Target,
                color: 'from-violet-500 to-fuchsia-600',
                title: 'Goal Tracker Real-Time',
                desc: 'Progress bar otomatis untuk target Koin Gift, Followers baru, atau Likes dengan animasi shimmer dan warna gradien yang bisa dikustomisasi.'
              },
              {
                icon: Crown,
                color: 'from-amber-400 to-orange-500',
                title: 'Top Gifter Leaderboard',
                desc: 'Peringkat sultan penyumbang gift terbanyak lengkap dengan medali emas/perak/perunggu untuk memicu kompetisi seru antar penonton.'
              },
              {
                icon: Sparkles,
                color: 'from-pink-500 to-rose-600',
                title: 'Alert Gift, Follow & Share',
                desc: 'Notifikasi pop-up animasi dengan efek suara synth bawaan serta pembacaan Text-to-Speech (TTS) bahasa Indonesia otomatis.'
              },
              {
                icon: Radio,
                color: 'from-emerald-500 to-teal-600',
                title: 'Konektor TikTok LIVE Asli',
                desc: 'Cukup ketik @username TikTok yang sedang live untuk menerima event chat, gift, like, follow, dan jumlah viewer secara real-time via WebSocket.'
              },
              {
                icon: Gavel,
                color: 'from-amber-500 to-rose-600',
                title: 'Lelang Koin TikTok (Anti-Snipe)',
                desc: 'Adakan lelang mabar, promote akun, atau hadiah live pakai gift koin TikTok lengkap dengan countdown timer, fitur Anti-Snipe otomatis, dan pengumuman pemenang TTS.'
              },
              {
                icon: Flame,
                color: 'from-indigo-500 to-purple-600',
                title: 'Panel Simulator Event',
                desc: 'Uji tampilan overlay, suara alert, perang bid lelang, dan urutan top gifter kapan saja menggunakan tombol simulasi Rose hingga TikTok Universe.'
              }
            ].map((item) => (
              <div
                key={item.title}
                className="group rounded-2xl border border-white/10 bg-slate-900/50 p-6 transition hover:border-violet-500/40 hover:bg-slate-900/80"
              >
                <div
                  className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${item.color} text-white shadow-lg`}
                >
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Step OBS Setup */}
      <section id="cara-kerja" className="border-t border-white/10 bg-[#0a0d1c] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold tracking-widest text-fuchsia-400 uppercase">
              Setup 60 Detik
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Cara Pasang ke OBS Studio / TikTok LIVE Studio
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: Radio,
                title: 'Hubungkan Username TikTok',
                desc: 'Buka Dashboard Dfinity, masukkan @username akun TikTok kamu yang sedang LIVE, lalu klik Hubungkan.'
              },
              {
                step: '02',
                icon: Layers,
                title: 'Salin Link Browser Source',
                desc: 'Pilih overlay yang diinginkan (Chat, Goal, Top Gifter, Alert, atau Paket All-in-One) dan klik tombol Salin URL.'
              },
              {
                step: '03',
                icon: Volume2,
                title: 'Tempel di OBS & Uji Simulator',
                desc: 'Tambahkan sumber "Browser" di OBS Studio, tempel link overlay transparan, lalu tes langsung dengan Panel Simulator!'
              }
            ].map((s) => (
              <div
                key={s.step}
                className="relative rounded-2xl border border-white/10 bg-[#0d1226] p-6"
              >
                <span className="font-mono text-4xl font-extrabold text-white/10">{s.step}</span>
                <div className="mt-3 flex items-center gap-2.5">
                  <s.icon className="h-5 w-5 text-cyan-400" />
                  <h3 className="font-display text-lg font-bold text-white">{s.title}</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transparent Pricing (IndoFinity-inspired Freemium) */}
      <section id="harga" className="border-t border-white/10 py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold tracking-widest text-emerald-400 uppercase">
              Model Freemium Transparan
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Mulai 100% Gratis, Upgrade Saat Siap
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-white/15 bg-slate-900/60 p-7">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-white">Starter Gratis</h3>
                <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                  Aktif Sekarang
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-display text-4xl font-extrabold text-white">Rp 0</span>
                <span className="text-sm text-slate-400">/ selamanya</span>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-slate-300">
                {[
                  'Chat Box, Goal Tracker, Top Gifter & Alert Gift/Follow',
                  'Koneksi TikTok LIVE real-time tanpa watermark',
                  'Sound Effect Synth & Text-to-Speech Bahasa Indonesia',
                  'Panel Simulator Event & Preset OBS transparan'
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/dashboard/demo"
                className="mt-8 block w-full rounded-xl bg-white/10 py-3 text-center text-sm font-bold text-white transition hover:bg-white/20"
              >
                Langsung Buka Dashboard
              </Link>
            </div>

            <div className="relative overflow-hidden rounded-3xl border border-violet-500/50 bg-gradient-to-b from-violet-950/60 to-slate-900/80 p-7 shadow-2xl shadow-violet-600/20">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-white">Creator Pro Add-on</h3>
                <span className="rounded-full bg-fuchsia-500/25 px-3 py-1 text-xs font-bold text-fuchsia-200 ring-1 ring-fuchsia-400/40">
                  Segera Hadir
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-display text-4xl font-extrabold text-white">Rp 29.000</span>
                <span className="text-sm text-slate-400">/ bulan</span>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-slate-200">
                {[
                  'Integrasi Webhook Saweria, Trakteer & SociaBuzz',
                  'Custom Soundboard & Aksi Kontrol Game (Minecraft/GTA)',
                  'Multi-preset overlay & suara AI TTS Premium',
                  'Spin Roulette, Giveaway Bot & Subathon Timer'
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-400" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/dashboard/demo"
                className="mt-8 block w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3 text-center text-sm font-bold text-white shadow-lg transition hover:brightness-110"
              >
                Coba Dashboard Gratis Dulu
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-slate-300">
            <Zap className="h-4 w-4 text-fuchsia-400" />
            <span className="font-display font-bold">Dfinity</span> — Built for Indonesian TikTok
            LIVE Creators
          </div>
          <div>Terinspirasi dari ekosistem IndoFinity • Real-time Socket.IO & OBS Browser Source</div>
        </div>
      </footer>
    </div>
  );
}
