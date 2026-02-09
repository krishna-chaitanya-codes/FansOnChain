'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion, useScroll, useTransform, useSpring, AnimatePresence } from 'framer-motion'
import { ArrowRight, Shield, Menu, X, Instagram, Twitter, Facebook, Crown, Zap, PieChart, Users, Lock, ChevronDown } from 'lucide-react'
import api from '@/lib/api/services'
import { APP_VERSION_LABEL } from '@/lib/config/appVersion'
import { SiteFooter } from '@/components/SiteFooter'
import LanguageSwitcher from '@/components/LanguageSwitcher'

// --- Main Page Component ---
export default function Home() {
  const [loading, setLoading] = useState(true)
  const [homepageData, setHomepageData] = useState(null)

  // Fake loading sequence
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false)
    }, 2000)
    return () => clearTimeout(timer)
  }, [])

  // Fetch data
  useEffect(() => {
    const fetchHomepageData = async () => {
      try {
        if (api && typeof api.getHomepageContent === 'function') {
          const data = await api.getHomepageContent()
          if (data) setHomepageData(data)
        }
      } catch (error) {
        console.warn('Failed to fetch homepage data', error)
      }
    }
    fetchHomepageData()
  }, [])

  return (
    <div className="bg-[#0A0118] min-h-screen font-sans selection:bg-pink-500 selection:text-white text-white">
      <AnimatePresence mode="wait">
        {loading && <LoadingScreen key="loader" />}
      </AnimatePresence>

      {!loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Navbar />
          <HeroSection />
          <CreatorHorizontalRefined />
          <StorySection />
          <FansSkewedSection />
          {/* <SecuritySection /> */}
          <CycleStackingSection />
          <SiteFooter />
        </motion.div>
      )}
    </div>
  )
}

// --- Components ---

function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-40 px-4 md:px-6 py-4 md:py-6 flex justify-between items-center bg-gradient-to-b from-[#0A0118] to-transparent pointer-events-none">
      <div className="pointer-events-auto">
        <Link href="/" className="flex items-center gap-3">
          <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/10 shadow-[0_0_15px_rgba(236,72,153,0.3)]">
            <Image src="/foc-logo.jpg" alt="FOC" fill className="object-cover" />
          </div>
          <div className="flex flex-col">
            <span className="font-oswald font-bold text-xl tracking-tighter leading-none">FANS ON CHAIN</span>
            <span className="text-[9px] font-bold text-white/50 tracking-widest uppercase">{APP_VERSION_LABEL}</span>
          </div>
        </Link>
      </div>

      <div className="pointer-events-auto flex items-center gap-4">
        {/* Language Selector */}
        <LanguageSwitcher />

        {/* Sign In */}
        <Link href="/sign-in" className="text-sm font-bold uppercase tracking-wider text-white hover:text-pink-500 transition-colors px-4 py-2">
          Sign In
        </Link>

        {/* Get Started */}
        <Link href="/creator/signup" className="hidden sm:inline-flex items-center justify-center px-6 py-2 bg-white text-black font-bold uppercase tracking-wider rounded-full hover:bg-gray-200 transition-all">
          Get Started
        </Link>
      </div>
    </nav>
  )
}

function LoadingScreen() {
  return (
    <motion.div
      className="fixed inset-0 z-50 bg-[#0A0118] flex items-center justify-center overflow-hidden"
      exit={{ y: '-100%', transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] } }}
    >
      <div className="absolute inset-0 z-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-pink-600/20 rounded-full blur-[120px] animate-pulse" />
      </div>

      <div className="relative z-10 flex flex-col items-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1 }}
          className="relative w-24 h-24 mb-8"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-pink-500 to-purple-600 rounded-full blur-xl opacity-60 animate-pulse" />
          <Image src="/foc-logo.jpg" alt="Logo" fill className="object-cover rounded-full relative z-10 border-2 border-white/20" />
        </motion.div>

        <motion.h1
          className="font-oswald text-white text-[10vw] md:text-[8vw] font-bold leading-none tracking-tighter mix-blend-screen"
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
        >
          FANS ON CHAIN
        </motion.h1>
      </div>

      <motion.div
        className="absolute bottom-10 right-10 flex items-center gap-3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <div className="w-2 h-2 rounded-full bg-pink-500 animate-ping" />
        <span className="text-white/60 font-mono text-xs tracking-widest">INITIALIZING WEB3...</span>
      </motion.div>
    </motion.div>
  )
}

// 1. Hero Section
function HeroSection() {
  const { scrollY } = useScroll()
  const { scrollYProgress } = useScroll()
  const y = useTransform(scrollY, [0, 1000], [0, 400])
  const opacity = useTransform(scrollYProgress, [0, 0.2], [1, 0])

  return (
    <section className="relative h-screen w-full flex flex-col justify-center items-center overflow-hidden bg-[#0A0118]">
      <motion.div style={{ y }} className="absolute inset-0 z-0">
        {/* Lighter, purple-tinted overlay to keep image visible */}
        <Image src="/hero_FOC.png" alt="Hero" fill className="object-cover opacity-100" priority />
        <div className="absolute inset-0 bg-[#0A0118]/60" /> {/* Base darkness */}
        <div className="absolute inset-0 bg-black/60 mix-blend-overlay" /> {/* Black Tint */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0118] via-transparent to-black/40" />
      </motion.div>

      <div className="z-10 text-center flex flex-col items-center max-w-6xl px-4 mt-10 relative">
        {/* Backdrop Blur Container for Text */}
        <div className="absolute inset-0 bg-black/30 blur-3xl -z-10 rounded-full" />

        <motion.h1
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="font-oswald font-bold text-[10vw] md:text-[8vw] leading-[0.85] tracking-tighter uppercase drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)]"
        >
          FANS ON <br />
          {/* Colored CHAIN */}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500">CHAIN</span>
        </motion.h1>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="flex flex-row gap-8 items-center mt-6 text-sm md:text-lg font-bold tracking-widest uppercase text-white drop-shadow-md"
        >
          <span>Web3-powered</span>
          <span className="w-1.5 h-1.5 rounded-full bg-pink-500" />
          <span>Fan-driven</span>
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
          <span>Creator-owned</span>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-8 max-w-2xl text-center text-gray-200 leading-relaxed font-bold drop-shadow-md text-lg"
        >
          Get paid instantly. No chargebacks. Spend your earnings anywhere.
        </motion.p>



        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
          className="flex flex-col sm:flex-row gap-4 md:gap-6 mt-8 md:mt-12 w-full sm:w-auto px-6 sm:px-0"
        >
          {/* Colored Buttons */}
          <Link href="/creator/signup" className="px-6 py-3 md:px-10 md:py-5 bg-pink-600 text-white font-bold uppercase tracking-wider hover:bg-pink-700 transition-all shadow-[0_0_20px_rgba(236,72,153,0.3)] rounded-full text-sm md:text-base flex justify-center items-center whitespace-nowrap">
            Start Creating
          </Link>
          <Link href="/explore" className="px-6 py-3 md:px-10 md:py-5 bg-white/10 border border-white/20 text-white font-bold uppercase tracking-wider hover:bg-white/20 hover:border-white/40 transition-all backdrop-blur-md rounded-full text-sm md:text-base flex justify-center items-center whitespace-nowrap">
            Become a Fan
          </Link>
        </motion.div>
      </div>

      <motion.div style={{ opacity }} className="absolute bottom-6 md:bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-white/80 z-20 pointer-events-none w-max">
        <span className="text-[9px] md:text-xs font-bold tracking-[0.2em] animate-pulse whitespace-nowrap">SCROLL TO EXPLORE</span>
        <div className="w-4 h-7 md:w-6 md:h-10 border-2 border-white/30 rounded-full flex justify-center p-1 shadow-[0_0_15px_rgba(255,255,255,0.1)] backdrop-blur-sm">
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
            className="w-1 h-1.5 md:h-2 bg-pink-500 rounded-full shadow-[0_0_10px_rgba(236,72,153,0.8)]"
          />
        </div>
      </motion.div>
    </section>
  )
}

// 2. Story Section (Idea -> Foundation -> Governance)
function StorySection() {
  const targetRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start start", "end end"]
  })

  // Smooth out the scroll progress with spring physics
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  })

  // --- ANIMATION PHASES ---
  // PHASE 1: THE IDEA (0% -> 40%) - Enters from Top-Left
  const ideaOpacity = useTransform(smoothProgress, [0, 0.2, 0.35, 0.45], [0, 1, 1, 0])
  const ideaX = useTransform(smoothProgress, [0, 0.2, 0.35, 0.45], ["-50%", "0%", "0%", "-50%"])
  const ideaY = useTransform(smoothProgress, [0, 0.2, 0.35, 0.45], ["-50%", "0%", "0%", "20%"]) // Exit down

  // PHASE 2: THE FOUNDATION (30% -> 70%) - Enters from Bottom-Right
  const foundationOpacity = useTransform(smoothProgress, [0.3, 0.45, 0.65, 0.75], [0, 1, 1, 0])
  const foundationX = useTransform(smoothProgress, [0.3, 0.45, 0.65, 0.75], ["50%", "0%", "0%", "50%"])
  const foundationY = useTransform(smoothProgress, [0.3, 0.45, 0.65, 0.75], ["50%", "0%", "0%", "20%"])

  // PHASE 3: GOVERNANCE (60% -> 100%) - Enters from Top-Right
  const governanceOpacity = useTransform(smoothProgress, [0.65, 0.8, 1], [0, 1, 1])
  const governanceX = useTransform(smoothProgress, [0.65, 0.8, 1], ["50%", "0%", "0%"])
  const governanceY = useTransform(smoothProgress, [0.65, 0.8, 1], ["-50%", "0%", "0%"])

  // Background Text Movement (Continuous)
  const xMovement = useTransform(smoothProgress, [0, 1], ["0%", "-50%"])

  return (
    <section ref={targetRef} className="relative h-[500vh] bg-[#0A0118]">
      <div className="sticky top-0 h-screen overflow-hidden flex flex-col justify-center items-center">

        {/* Dynamic Background Texture */}
        <motion.div
          style={{ x: xMovement }}
          className="absolute inset-0 opacity-5 pointer-events-none whitespace-nowrap font-oswald text-[30vh] font-bold text-white leading-none select-none flex items-center"
        >
          IDEA FOUNDATION GOVERNANCE TRUST TRANSPARENCY OWNERSHIP
        </motion.div>

        {/* --- BLOCK 1: THE IDEA --- */}
        <motion.div
          style={{ opacity: ideaOpacity, x: ideaX, y: ideaY }}
          className="absolute max-w-4xl px-6 w-full z-10"
        >
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-10 md:p-16 rounded-3xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-pink-500/20 rounded-full blur-3xl -z-10" />
            <h2 className="font-oswald text-5xl md:text-7xl font-bold uppercase mb-8 text-pink-500">
              The Idea
            </h2>
            <h3 className="text-2xl md:text-3xl text-white font-light italic mb-8">
              Ownership. Credibility. Permanence.
            </h3>
            <p className="text-gray-400 text-lg leading-relaxed max-w-2xl">
              Fans On Chain exists beyond the creator economy hype cycle.
              It is infrastructure — designed to outlast platforms built on attention alone.
            </p>
          </div>
        </motion.div>

        {/* --- BLOCK 2: THE FOUNDATION --- */}
        <motion.div
          style={{ opacity: foundationOpacity, x: foundationX, y: foundationY }}
          className="absolute max-w-5xl px-6 w-full z-20"
        >
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <h2 className="font-oswald text-5xl md:text-7xl font-bold uppercase mb-8 text-white text-right md:text-left">
                Foundation
              </h2>
              <p className="text-xl text-gray-300 mb-8 font-light text-right md:text-left">
                Built on principles that cannot be edited or erased.
              </p>
            </div>
            <ul className="space-y-6">
              {[
                { title: "Economic Transparency", desc: "Every transaction is recorded on-chain." },
                { title: "No Hidden Fees", desc: "No private recalculations. No trust gaps." },
                { title: "Visible Revenue", desc: "Every revenue split is visible to all parties." }
              ].map((item, i) => (
                <li key={i} className="flex gap-4 p-4 bg-white/5 rounded-xl border border-white/5 hover:border-cyan-500/30 transition-colors">
                  <div className="w-1 h-full bg-cyan-500 rounded-full" />
                  <div>
                    <h4 className="text-lg font-bold uppercase text-cyan-300 mb-1">{item.title}</h4>
                    <p className="text-gray-400 text-sm">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>

        {/* --- BLOCK 3: GOVERNANCE --- */}
        {/* <motion.div
          style={{ opacity: governanceOpacity, x: governanceX, y: governanceY }}
          className="absolute max-w-4xl px-6 w-full z-30"
        >
          <div className="bg-[#05010a]/90 backdrop-blur-2xl border border-white/10 p-12 md:p-20 rounded-3xl text-center shadow-2xl relative">
            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/10 to-transparent rounded-3xl pointer-events-none" />
            <Shield className="w-20 h-20 text-white/90 mx-auto mb-8" />
            <h2 className="font-oswald text-5xl md:text-7xl font-bold uppercase mb-6 text-white">
              Governance
            </h2>
            <p className="text-2xl text-gray-300 mb-12 font-light italic">
              "Freedom without structure collapses."
            </p>
            <div className="grid md:grid-cols-3 gap-4 text-left">
              <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
                <h4 className="font-bold text-pink-400 uppercase text-sm mb-2">Oversight</h4>
                <p className="text-xs text-gray-400">Active platform management.</p>
              </div>
              <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
                <h4 className="font-bold text-cyan-400 uppercase text-sm mb-2">Strict KYC</h4>
                <p className="text-xs text-gray-400">Verified identities only.</p>
              </div>
              <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
                <h4 className="font-bold text-purple-400 uppercase text-sm mb-2">Trust</h4>
                <p className="text-xs text-gray-400">Enforced by smart contracts.</p>
              </div>
            </div>
          </div>
        </motion.div> */}

      </div>
    </section>
  )
}



// 3. Horizontal Scroll (For Creators)
function CreatorHorizontalRefined() {
  const targetRef = useRef(null)
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 768);
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start start", "end end"]
  })

  // 5 Panels -> Move 400vw relative to 500vw width -> -80%
  const x = useTransform(scrollYProgress, [0, 1], ["0%", "-80%"])

  const features = [
    { icon: Zap, title: "Web3 Digital Payments", description: "Settle instantly. No chargebacks. Global reach from day one." },
    { icon: Lock, title: "Premium Content", description: "Precise access control for your VIPs. You own the keys." },
    { icon: PieChart, title: "Deep Analytics", description: "Know exactly who is watching and why. No black boxes." },
    { icon: Users, title: "Community Tools", description: "Turn audiences into true supporters with owned engagement." }
  ]

  // Animation props for mobile (fade up)
  const mobileAnim = isDesktop ? {} : {
    initial: { opacity: 0, y: 50 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-10%" },
    transition: { duration: 0.8, ease: "easeOut" }
  };

  return (
    <section ref={targetRef} className="relative h-auto md:h-[600vh] bg-[#0A0118]">
      <div className="relative md:sticky top-0 h-auto md:h-screen overflow-visible md:overflow-hidden flex items-start md:items-center">
        <motion.div
          style={{ x: isDesktop ? x : 0 }}
          className="flex flex-col md:flex-row h-auto md:h-full w-full md:w-[500vw]"
        >

          {/* Panel 1: Intro / About */}
          <motion.div {...mobileAnim} className="w-full md:w-[100vw] h-screen md:h-full flex items-center justify-center p-4 md:p-8 bg-[#0A0118] border-b md:border-b-0 md:border-r border-white/5 flex-shrink-0">
            <div className="max-w-7xl w-full grid md:grid-cols-2 gap-8 md:gap-16 items-center">
              <div className="text-center md:text-left">
                <h2 className="font-oswald text-[12vw] md:text-[8vw] leading-none font-bold uppercase text-white mb-4 md:mb-6">
                  FOR <br /><span className="text-pink-600">CREATORS</span>
                </h2>
                <h3 className="text-xl md:text-3xl text-white mb-4 md:mb-6">Creators are not participants. They are owners.</h3>
                <p className="text-gray-400 text-sm md:text-lg max-w-lg mx-auto md:mx-0">
                  You decide how your work is accessed. You decide how you get paid. You decide who represents you.
                  Your business. Your terms.
                </p>
              </div>
              <div className="relative w-full aspect-video bg-gray-900 rounded-xl overflow-hidden border border-white/10 shadow-2xl">
                <Image src="/creator-dashboard.png" alt="Creator Dashboard Interface" fill className="object-cover opacity-80 hover:opacity-100 transition-opacity duration-500" />
              </div>
            </div>
          </motion.div>

          {/* PANEL 2: THE VISION (NEW) */}
          {/* <motion.div {...mobileAnim} className="w-full md:w-[100vw] h-auto min-h-screen md:h-full flex-shrink-0 flex items-center justify-center p-6 md:p-20 border-b md:border-b-0 md:border-r border-white/5 bg-[#0A0118] relative">
            <div className="absolute top-[20%] left-[10%] w-[50vw] md:w-[30vw] h-[50vw] md:h-[30vw] bg-purple-900/10 rounded-full blur-[100px]" />
            <div className="max-w-4xl relative z-10 pl-0 md:pl-0 text-center md:text-left">
              <h2 className="font-oswald text-[10vw] leading-none font-bold uppercase mb-8 text-white">
                BEYOND <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500">ECONOMY</span>
              </h2>
              <div className="grid md:grid-cols-2 gap-10">
                <p className="text-lg md:text-xl text-gray-300 font-light leading-relaxed px-4 md:px-0">
                  A transparent, secure ecosystem where artists thrive and fans genuinely interact.
                  Built on <span className="text-white font-semibold">trust</span>, powered by <span className="text-white font-semibold">blockchain</span>.
                </p>
                <div className="flex flex-col justify-end items-center md:items-start">
                  <Link href="/creator/signup" className="group flex items-center gap-4 text-white font-bold uppercase tracking-wider hover:text-pink-500 transition-colors">
                    Start Creating
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div> */}

          {/* PANEL 3: THE PROOF (STATS - NEW) */}
          <motion.div {...mobileAnim} className="w-full md:w-[100vw] h-auto min-h-screen md:h-full flex-shrink-0 bg-[#0A0118] flex items-center justify-center text-white relative overflow-hidden py-20 md:py-0">
            <div className="absolute inset-0 opacity-5 font-oswald text-[30vw] font-bold flex items-center justify-center select-none pointer-events-none text-white">
              100%
            </div>

            {/* Particles */}
            <div className="absolute inset-0 w-full h-full">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="absolute rounded-full bg-pink-500/20 blur-xl animate-pulse"
                  style={{
                    top: `${Math.random() * 80}%`,
                    left: `${Math.random() * 80}%`,
                    width: `${Math.random() * 200 + 50}px`,
                    height: `${Math.random() * 200 + 50}px`,
                    animationDuration: `${Math.random() * 5 + 3}s`
                  }}
                />
              ))}
            </div>

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-16 md:gap-32 text-center w-full max-w-6xl px-6">
              {[
                { label: "ON-CHAIN SETTLEMENT", value: "INSTANT" },
                { label: "TRANSPARENCY", value: "100%" },
                { label: "CREATOR CONTROL", value: "TOTAL" }
              ].map((stat, i) => (
                <div key={i} className="flex flex-col items-center group select-none">
                  <span
                    className={`font-oswald text-6xl md:text-9xl font-bold whitespace-nowrap text-transparent bg-clip-text bg-gradient-to-b from-white to-white/60 transition-opacity duration-500 ${i === 0 ? "tracking-[-0.02em]" : "tracking-tight"
                      } group-hover:opacity-90`}
                  >
                    {stat.value}
                  </span>

                  <div className="h-[1px] w-12 bg-pink-500 my-4 transition-all duration-500 group-hover:w-24" />

                  <span
                    className={`text-xs font-bold tracking-[0.35em] uppercase transition-colors duration-300 ${i === 0 ? "opacity-60" : "opacity-70"
                      } group-hover:text-pink-400`}
                  >
                    {stat.label}
                  </span>
                </div>
              ))}

            </div>
          </motion.div>

          {/* PANEL 4: THE FEATURES (NEW - Replaces Old List) */}
          <motion.div {...mobileAnim} className="w-full md:w-[100vw] h-auto min-h-screen md:h-full flex-shrink-0 flex items-center p-4 md:p-20 bg-[#0A0118] relative py-20 md:py-0">
            <div className="absolute inset-0 bg-[#0A0118]" />
            <div className="w-full h-full flex flex-col justify-center relative z-10 max-w-7xl mx-auto pl-0 md:pl-0">
              <h3 className="font-oswald text-5xl md:text-7xl font-bold uppercase mb-12 md:mb-16 text-white text-center md:text-left">
                <span className="text-pink-500">/</span> Key Features
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 max-h-none md:max-h-[80vh] overflow-visible md:overflow-visible pr-0 md:pr-0">
                {features.map((feature, i) => (
                  <div key={i} className="group relative p-6 md:p-8 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:bg-white/10 hover:border-pink-500/50 transition-all duration-500 min-h-[250px] md:h-[320px] flex flex-col justify-between overflow-hidden">
                    <div className="absolute -right-4 -top-4 w-24 h-24 bg-pink-500/20 rounded-full blur-2xl group-hover:bg-pink-500/40 transition-all opacity-0 group-hover:opacity-100" />
                    <div className="w-14 h-14 bg-gradient-to-br from-pink-500/20 to-purple-600/20 border border-white/10 text-white flex items-center justify-center rounded-xl mb-6 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-[0_0_15px_rgba(0,0,0,0.5)]">
                      {feature.icon && <feature.icon className="w-6 h-6 text-pink-400" />}
                    </div>
                    <div>
                      <h4 className="font-oswald text-2xl font-bold uppercase mb-4 text-white group-hover:text-pink-400 transition-colors">{feature.title}</h4>
                      <p className="text-gray-300 text-sm leading-relaxed">{feature.description}</p>
                    </div>
                    <div className="w-full h-[2px] bg-gradient-to-r from-transparent via-white/10 to-transparent mt-4 group-hover:via-pink-500 transition-all" />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>


        </motion.div>
      </div>
    </section>
  )
}

// 4. Skewed Section (For Fans)
function FansSkewedSection() {
  return (
    <section className="relative bg-[#0A0118] pt-20 pb-40 overflow-hidden">
      {/* Skewed Container */}
      <div className="relative transform -skew-y-3 origin-top-left bg-[#0f172a] py-32 border-y-8 border-[#0A0118]">
        <motion.div
          initial={{ opacity: 0, skewY: 3 }}
          whileInView={{ opacity: 1, skewY: 3 }} // Unskew content visually
          viewport={{ once: true }}
          className="container mx-auto px-6 text-white text-center"
        >
          <h2 className="font-oswald text-6xl md:text-8xl font-bold uppercase mb-8 underline decoration-pink-500 decoration-4 underline-offset-8">
            FOR FANS
          </h2>
          <h3 className="text-2xl md:text-4xl font-light mb-12">
            Fans don’t exist to be captured. <span className="font-bold">They exist to choose.</span>
          </h3>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto text-left">
            <div className="p-8 bg-black/20 backdrop-blur-md rounded-xl">
              <Users className="w-10 h-10 mb-4 text-cyan-400" />
              <h4 className="text-xl font-bold uppercase mb-2">Explore Freely</h4>
              <p className="text-cyan-100/70">Connect at the moment of commitment. Not before.</p>
            </div>
            <div className="p-8 bg-black/20 backdrop-blur-md rounded-xl">
              <Crown className="w-10 h-10 mb-4 text-cyan-400" />
              <h4 className="text-xl font-bold uppercase mb-2">Engage Naturally</h4>
              <p className="text-cyan-100/70">Ownership stays with you. Access is immediate.</p>
            </div>
            <div className="p-8 bg-black/20 backdrop-blur-md rounded-xl">
              <Zap className="w-10 h-10 mb-4 text-cyan-400" />
              <h4 className="text-xl font-bold uppercase mb-2">Direct Support</h4>
              <p className="text-cyan-100/70">Pay only when it matters. Support feels direct because it is.</p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// 5. Security & Tech
function SecuritySection() {
  return (
    <section className="py-32 bg-[#05010a] text-center px-6">
      <div className="max-w-4xl mx-auto border border-white/10 p-12 md:p-20 relative overflow-hidden bg-[url('/hero_FOC.png')] bg-cover bg-center">
        <div className="absolute inset-0 bg-[#05010a]/90" /> {/* Overlay */}

        <div className="relative z-10">
          <Lock className="w-16 h-16 text-green-500 mx-auto mb-8" />
          <h2 className="font-oswald text-4xl md:text-6xl font-bold uppercase mb-8 text-white">
            SECURITY IS NOT A BADGE. <br /> IT'S A BASELINE.
          </h2>
          <p className="text-gray-400 mb-10 max-w-2xl mx-auto">
            Every transaction is protected with bank-grade safeguards.
            Every payment is cryptographically verified.
            Invisible. Non-negotiable.
          </p>
          <div className="flex flex-wrap justify-center gap-4 text-xs font-mono text-green-500/70 uppercase tracking-widest">
            <span className="border border-green-500/30 px-3 py-1 rounded">AES-256 Encryption</span>
            <span className="border border-green-500/30 px-3 py-1 rounded">On-Chain Verification</span>
            <span className="border border-green-500/30 px-3 py-1 rounded">Scale-Ready Architecture</span>
          </div>
        </div>
      </div>
    </section>
  )
}

// 6. Cycle & Stacking Cards (Closing)
function CycleStackingSection() {
  return (
    <div className="relative bg-[#0A0118] pb-40">
      <div className="container mx-auto px-6 max-w-5xl">
        {/* <h2 className="font-oswald text-center text-4xl font-bold uppercase text-gray-600 mb-20 tracking-[1em]">The Cycle</h2> */}

        {/* Card 1 */}
        {/* <div className="sticky top-24 mb-24 p-12 bg-gray-900 border border-white/10 rounded-3xl shadow-2xl min-h-[300px] flex items-center justify-between mx-auto w-full md:w-[90%] z-10">
          <div>
            <span className="text-pink-500 font-bold text-lg mb-2 block">Step 01</span>
            <h3 className="font-oswald text-4xl text-white uppercase">Creators Publish</h3>
            <p className="text-gray-400 mt-2">Work worth supporting. Authentic, Premium, Direct.</p>
          </div>
        </div> */}

        {/* Card 2 */}
        {/* <div className="sticky top-28 mb-24 p-12 bg-gray-800 border border-white/10 rounded-3xl shadow-2xl min-h-[300px] flex items-center justify-between mx-auto w-full md:w-[95%] z-20">
          <div>
            <span className="text-cyan-500 font-bold text-lg mb-2 block">Step 02</span>
            <h3 className="font-oswald text-4xl text-white uppercase">Fans Fund Directly</h3>
            <p className="text-gray-400 mt-2">No intermediaries taking massive cuts.</p>
          </div>
        </div> */}

        {/* Card 3 */}
        <div className="sticky top-32 mb-10 p-12 bg-[#1a1025] border border-white/10 rounded-3xl shadow-2xl min-h-[300px] flex flex-col items-center justify-center text-center mx-auto w-full z-30">
          <h2 className="font-oswald text-5xl md:text-7xl font-bold text-white uppercase mb-8">
            The Ecosystem Compounds
          </h2>
          <p className="text-xl text-white/80 mb-10">
            Not through hype — through alignment. <br />
            Fans On Chain is not here to replace creators. It’s here to upgrade them.
          </p>
          <div className="flex gap-6">
            <button className="bg-white text-black px-10 py-4 font-bold uppercase tracking-wider hover:scale-105 transition-transform">Start Creating</button>
            <button className="border-2 border-white text-white px-10 py-4 font-bold uppercase tracking-wider hover:bg-white/10 hover:scale-105 transition-transform">Become a Fan</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Footer() {
  return (
    <footer className="bg-black text-white py-24 px-6 md:px-20 border-t border-white/10 relative">
      <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/20 mb-8">
          <Image src="/foc-logo.jpg" alt="FOC" width={64} height={64} className="object-cover" />
        </div>

        <h2 className="font-oswald text-3xl font-bold uppercase tracking-widest mb-12">Fans On Chain</h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-12 text-gray-500 uppercase tracking-wider text-xs font-bold mb-20">
          <a href="#" className="hover:text-white">Twitter</a>
          <a href="#" className="hover:text-white">Instagram</a>
          <a href="#" className="hover:text-white">Privacy</a>
          <a href="#" className="hover:text-white">Terms</a>
        </div>

        <p className="text-gray-700 text-[10px] uppercase tracking-[0.2em]">
          © 2026 Fans On Chain. Infrastructure for the new economy.
        </p>
      </div>
    </footer>
  )
}
