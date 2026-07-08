import { Link } from "react-router-dom";

const FEATURES = [
  {
    title: "Track Curriculum Coverage",
    icon: (
      <path d="M3 17l5-5 4 4 8-8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
  {
    title: "Plan & Manage Lessons",
    icon: (
      <path
        d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15Z"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      />
    ),
  },
  {
    title: "Monitor Teacher Progress",
    icon: (
      <>
        <circle cx="9" cy="8" r="3" strokeWidth="2" />
        <path d="M2 20c0-3.3 3.1-6 7-6s7 2.7 7 6M16 8a3 3 0 1 1 3-3M22 20c0-2.6-2.1-4.7-5-5.5" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: "Data-Driven Insights",
    icon: (
      <>
        <path d="M12 2a10 10 0 1 0 10 10H12V2Z" strokeWidth="2" strokeLinejoin="round" />
        <path d="M21.2 8H14V.8A10 10 0 0 1 21.2 8Z" strokeWidth="2" strokeLinejoin="round" />
      </>
    ),
  },
];

const BENEFITS = [
  {
    title: "Aligned to CBC",
    desc: "Competency Based Curriculum",
    icon: (
      <>
        <path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Z" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="m9 12 2 2 4-4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    title: "Save Time",
    desc: "Spend less time on paperwork",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" strokeWidth="1.8" />
        <path d="M12 7v5l3 3" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    title: "Improve Outcomes",
    desc: "Make informed decisions that impact learning",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="4.2" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="0.8" fill="currentColor" />
      </>
    ),
  },
  {
    title: "Secure & Reliable",
    desc: "Your data is safe with us",
    icon: (
      <>
        <rect x="5" y="11" width="14" height="9" rx="2" strokeWidth="1.8" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
];

function Icon({ children, className = "w-[18px] h-[18px]" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className}>
      {children}
    </svg>
  );
}

export default function Landing() {
  return (
    <div className="bg-sand min-h-screen">
      <div className="max-w-6xl mx-auto px-6">
        {/* Header */}
        <header className="flex items-center justify-between py-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-forest flex items-center justify-center flex-shrink-0">
              <Icon className="w-6 h-6 text-white">
                <path d="M4 19V7a1 1 0 0 1 1-1h4v13" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9 19V11h4v8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M13 19V4l6 3v12" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </Icon>
            </div>
            <div>
              <div className="font-serif font-bold text-lg text-forest leading-tight">CBC Coverage</div>
              <div className="text-[10px] tracking-widest text-gray-400 font-semibold">CURRICULUM TRACKER</div>
            </div>
          </div>
          <nav className="hidden md:flex gap-9 text-sm font-medium text-gray-600">
            <a href="#features" className="hover:text-forest">Features</a>
            <a href="#benefits" className="hover:text-forest">Benefits</a>
          </nav>
          <div className="flex items-center gap-5">
            <Link to="/login" className="text-sm font-medium text-gray-600 hidden sm:block">Log in</Link>
            <Link to="/login" className="bg-forest text-white rounded-xl px-5 py-2.5 text-sm font-semibold hover:opacity-90 transition">
              Get Started
            </Link>
          </div>
        </header>

        {/* Hero */}
        <section className="grid md:grid-cols-2 gap-14 items-center py-10 md:py-16">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-forest bg-forest/10 rounded-full px-3.5 py-1.5 mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber"></span> Built for CBC schools
            </div>
            <h1 className="font-serif font-semibold text-4xl md:text-5xl leading-[1.1] text-forest">
              Empowering Teachers to Track Curriculum{" "}
              <span className="text-amber italic">Coverage.</span>
            </h1>
            <p className="mt-5 text-gray-500 text-[17px] leading-relaxed max-w-md">
              Track lessons, schemes of work, strands and learning outcomes with ease.
              Monitor progress, identify gaps and improve learning outcomes for every learner.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link to="/login" className="bg-forest text-white rounded-xl px-6 py-3.5 text-sm font-semibold hover:opacity-90 transition">
                Get Started Free →
              </Link>
              <Link to="/login" className="border border-gray-300 rounded-xl px-6 py-3.5 text-sm font-semibold text-forest hover:border-forest transition">
                ▷ See a Demo Login
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-10 max-w-md">
              {FEATURES.map((f) => (
                <div key={f.title} className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-forest/10 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-[18px] h-[18px] text-forest">{f.icon}</Icon>
                  </div>
                  <span className="text-[13px] font-semibold text-ink leading-tight">{f.title}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Dashboard mockup */}
          <div className="relative">
            <div className="absolute w-80 h-80 rounded-full bg-amber/20 blur-3xl -top-10 -right-10"></div>
            <div className="relative bg-white rounded-3xl shadow-2xl p-6 border border-gray-100">
              <div className="flex justify-between items-center mb-5">
                <span className="font-serif font-semibold text-lg text-forest">Overview</span>
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-gray-200"></span>
                  <span className="w-2 h-2 rounded-full bg-gray-200"></span>
                  <span className="w-2 h-2 rounded-full bg-gray-200"></span>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2.5 mb-4">
                {[["62%", "OVERALL"], ["8/13", "SUB-STRANDS"], ["24", "LESSONS"], ["6", "TEACHERS"]].map(([v, l]) => (
                  <div key={l} className="bg-sand rounded-xl p-3 text-center">
                    <div className="font-serif font-bold text-xl text-brick">{v}</div>
                    <div className="text-[9px] text-gray-400 font-semibold mt-0.5">{l}</div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-sand rounded-2xl p-4">
                  <div className="text-[11px] font-bold text-ink mb-2">Curriculum progress</div>
                  <div className="relative w-24 h-24 mx-auto rounded-full"
                    style={{ background: "conic-gradient(#a4302a 0deg 223deg, #e6e1d2 223deg 360deg)" }}>
                    <div className="absolute inset-3.5 bg-sand rounded-full flex items-center justify-center font-serif font-bold text-brick text-base">
                      62%
                    </div>
                  </div>
                </div>
                <div className="bg-sand rounded-2xl p-4">
                  <div className="text-[11px] font-bold text-ink mb-2">Coverage by grade</div>
                  <div className="flex items-end gap-1.5 h-20 pt-2">
                    {[40, 70, 55, 85, 60].map((h, i) => (
                      <div key={i} className="flex-1 bg-forest/80 rounded-t" style={{ height: `${h}%` }}></div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-5 bg-forest text-white rounded-2xl px-4 py-3.5 shadow-xl flex items-center gap-2.5 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-amber animate-pulse"></span>
              Live coverage tracking
            </div>
          </div>
        </section>

        {/* Testimonial */}
        <div className="max-w-xl mx-auto bg-white border border-gray-100 rounded-2xl p-8 flex gap-5 mb-16">
          <div className="font-serif text-5xl text-amber leading-none flex-shrink-0">&ldquo;</div>
          <div>
            <p className="text-[16px] italic text-gray-700 leading-relaxed">
              CBC Coverage has transformed the way we plan, track and achieve our curriculum goals.
            </p>
            <cite className="block mt-3 text-sm font-semibold text-forest not-italic">— Teacher, Nyeri County</cite>
          </div>
        </div>
      </div>

      {/* Benefits footer */}
      <div id="benefits" className="bg-forest-dark bg-[#28402d] py-11">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          {BENEFITS.map((b) => (
            <div key={b.title} className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl border border-amber/40 flex items-center justify-center flex-shrink-0">
                <Icon className="w-[22px] h-[22px] text-amber">{b.icon}</Icon>
              </div>
              <div>
                <h4 className="text-white text-sm font-bold mb-0.5">{b.title}</h4>
                <p className="text-gray-300 text-xs leading-snug">{b.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}