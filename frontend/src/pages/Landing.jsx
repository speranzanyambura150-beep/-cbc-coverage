import { useState } from "react";
import { Link } from "react-router-dom";

const FEATURES = [
  {
    key: "coverage",
    title: "Track Curriculum Coverage",
    caption: "See overall coverage, sub-strands covered, and pace vs. expected — at a glance on the Overview dashboard.",
    image: "/screenshots/feature-coverage.png",
    icon: <path d="M3 17l5-5 4 4 8-8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
  },
  {
    key: "lessons",
    title: "Plan & Manage Lessons",
    caption: "Teachers build schemes of work week by week, then submit them for admin review and approval.",
    image: "/screenshots/feature-lessons.png",
    icon: (
      <path
        d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15Z"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      />
    ),
  },
  {
    key: "insights",
    title: "Data-Driven Insights",
    caption: "See every teacher's lessons logged, schemes submitted, and coverage percentage in one place.",
    image: "/screenshots/feature-insights.png",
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

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Set up your school",
    desc: "Add teachers, grades, and learning areas so everyone's schemes of work map to the right curriculum strands.",
  },
  {
    step: "2",
    title: "Teachers plan & log",
    desc: "Teachers build schemes of work, log lessons as they teach them, and submit records for approval.",
  },
  {
    step: "3",
    title: "Admins review & track",
    desc: "Admins approve schemes and records, then monitor coverage, pace, and gaps from one dashboard.",
  },
];

const PRICING_PLANS = [
  {
    name: "Free",
    price: "KES 0",
    period: "/ month",
    desc: "For individual teachers getting started",
    features: ["1 teacher account", "Scheme of work builder", "Lesson logging", "Basic coverage tracking"],
    cta: "Get Started Free",
    highlighted: false,
  },
  {
    name: "School",
    price: "Contact us",
    period: "",
    desc: "For whole schools tracking coverage together",
    features: ["Unlimited teachers", "Admin approval workflow", "Full coverage dashboard", "PDF export with signatures", "Priority support"],
    cta: "Talk to Us",
    highlighted: true,
  },
];

const RESOURCES = [
  { title: "Help Center", desc: "Guides on setting up schemes, logging lessons, and approvals." },
  { title: "CBC Curriculum Guide", desc: "Reference for strands, sub-strands, and learning outcomes by grade." },
  { title: "Release Notes", desc: "What's new and recently improved in CBC Coverage." },
];

function Icon({ children, className = "w-[18px] h-[18px]" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className}>
      {children}
    </svg>
  );
}

function FeatureModal({ feature, onClose }) {
  if (!feature) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-forest/10 flex items-center justify-center flex-shrink-0">
              <Icon className="w-[18px] h-[18px] text-forest">{feature.icon}</Icon>
            </div>
            <h3 className="font-serif font-semibold text-lg text-forest">{feature.title}</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none px-2">×</button>
        </div>
        <img src={feature.image} alt={feature.title} className="w-full block" />
        <p className="px-5 py-4 text-sm text-gray-600 leading-relaxed">{feature.caption}</p>
      </div>
    </div>
  );
}

export default function Landing() {
  const [openFeature, setOpenFeature] = useState(null);

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between px-8 py-4 bg-white sticky top-0 z-40 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-forest flex items-center justify-center flex-shrink-0">
            <Icon className="w-5 h-5 text-white">
              <path d="M4 19V7a1 1 0 0 1 1-1h4v13" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M9 19V11h4v8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M13 19V4l6 3v12" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </Icon>
          </div>
          <div>
            <div className="font-serif font-bold text-base text-forest leading-tight">CBC Coverage</div>
            <div className="text-[9px] tracking-widest text-gray-400 font-semibold">CURRICULUM TRACKER</div>
          </div>
        </div>
        <nav className="hidden md:flex gap-8 text-sm font-medium text-gray-600">
          <a href="#features" className="hover:text-forest transition">Features</a>
          <a href="#benefits" className="hover:text-forest transition">Benefits</a>
          <a href="#how-it-works" className="hover:text-forest transition">How it Works</a>
          <a href="#pricing" className="hover:text-forest transition">Pricing</a>
          <a href="#resources" className="hover:text-forest transition">Resources</a>
        </nav>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-medium text-gray-600 hidden sm:block hover:text-forest">Log in</Link>
          <Link to="/login" className="bg-forest text-white rounded-xl px-5 py-2.5 text-sm font-semibold hover:opacity-90 transition">
            Get Started
          </Link>
        </div>
      </header>

      {/* HERO */}
      <section className="bg-sand">
        <div className="max-w-7xl mx-auto px-8 grid md:grid-cols-2 gap-10 items-center py-16">
          <div>
            <h1 className="font-serif font-bold text-5xl leading-[1.08] text-forest mb-5">
              Empowering Teachers<br />to Track Curriculum<br />
              <em className="text-amber not-italic">Coverage.</em>
            </h1>
            <p className="text-gray-600 text-[17px] leading-relaxed max-w-sm mb-8">
              Track lessons, schemes of work, strands and learning outcomes with ease.
              Monitor progress, identify gaps and improve learning outcomes for every learner.
            </p>
            <div className="flex flex-wrap gap-3 mb-10">
              <Link to="/login" className="bg-forest text-white rounded-xl px-6 py-3.5 text-sm font-semibold hover:opacity-90 transition">
                Get Started Free →
              </Link>
              <a href="#how-it-works"
                className="bg-white border border-gray-300 rounded-xl px-6 py-3.5 text-sm font-semibold text-forest hover:border-forest transition">
                ▷ See How It Works
              </a>
            </div>
            <div id="features" className="grid grid-cols-3 gap-3 mb-8 max-w-sm">
              {FEATURES.map((f) => (
                <button key={f.key} onClick={() => setOpenFeature(f)}
                  className="bg-white border border-gray-100 rounded-2xl p-3 flex flex-col items-center gap-2 text-center hover:border-forest/40 hover:shadow-md transition cursor-pointer">
                  <div className="w-9 h-9 rounded-lg bg-forest/10 flex items-center justify-center">
                    <Icon className="w-[18px] h-[18px] text-forest">{f.icon}</Icon>
                  </div>
                  <span className="text-[11px] font-semibold text-gray-700 leading-tight">{f.title}</span>
                </button>
              ))}
            </div>
            <div className="bg-white rounded-2xl px-5 py-4 flex gap-4 max-w-sm border border-gray-100">
              <div className="font-serif text-4xl text-amber leading-none flex-shrink-0">&ldquo;</div>
              <div>
                <p className="text-sm italic text-gray-700 leading-relaxed">
                  CBC Coverage has transformed the way we plan, track and achieve our curriculum goals.
                </p>
                <cite className="block mt-2 text-xs font-bold text-forest not-italic">— Ms. Kamau, Kiambu County</cite>
              </div>
            </div>
          </div>

         <div className="relative flex justify-center">
  <img
    src="/hero-teacher.jpg"
    alt="Teacher using CBC Coverage"
    className="rounded-3xl shadow-xl w-full object-cover h-[500px]"
  />
</div>
        </div>
      </section>

      {/* BENEFITS */}
      <div id="benefits" className="bg-[#28402d] py-10 mt-12">
        <div className="max-w-6xl mx-auto px-8 grid grid-cols-2 md:grid-cols-4 gap-8">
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

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-20 px-8">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-serif font-bold text-3xl text-forest text-center mb-3">How It Works</h2>
          <p className="text-gray-600 text-center max-w-lg mx-auto mb-12">
            Three simple steps take you from setup to full curriculum visibility.
          </p>
          <div className="grid md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((s) => (
              <div key={s.step} className="text-center">
                <div className="w-12 h-12 rounded-full bg-forest text-white font-serif font-bold text-lg flex items-center justify-center mx-auto mb-4">
                  {s.step}
                </div>
                <h3 className="font-serif font-semibold text-lg text-forest mb-2">{s.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-20 px-8 bg-sand">
        <div className="max-w-4xl mx-auto">
          <h2 className="font-serif font-bold text-3xl text-forest text-center mb-3">Pricing</h2>
          <p className="text-gray-600 text-center max-w-lg mx-auto mb-12">
            Simple pricing for individual teachers and whole schools alike.
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            {PRICING_PLANS.map((p) => (
              <div
                key={p.name}
                className={`rounded-3xl p-8 border ${p.highlighted ? "bg-forest text-white border-forest" : "bg-white border-gray-100"}`}
              >
                <h3 className={`font-serif font-bold text-xl mb-1 ${p.highlighted ? "text-white" : "text-forest"}`}>{p.name}</h3>
                <p className={`text-sm mb-4 ${p.highlighted ? "text-white/70" : "text-gray-500"}`}>{p.desc}</p>
                <div className="mb-6">
                  <span className="font-serif font-bold text-3xl">{p.price}</span>
                  <span className={`text-sm ${p.highlighted ? "text-white/70" : "text-gray-500"}`}> {p.period}</span>
                </div>
                <ul className="space-y-2 mb-8">
                  {p.features.map((f) => (
                    <li key={f} className={`text-sm flex items-center gap-2 ${p.highlighted ? "text-white/90" : "text-gray-600"}`}>
                      <Icon className={`w-4 h-4 flex-shrink-0 ${p.highlighted ? "text-amber" : "text-forest"}`}>
                        <path d="m5 12 4 4 10-10" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      </Icon>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/login"
                  className={`block text-center rounded-xl px-6 py-3 text-sm font-semibold transition ${
                    p.highlighted ? "bg-white text-forest hover:opacity-90" : "bg-forest text-white hover:opacity-90"
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RESOURCES */}
      <section id="resources" className="py-20 px-8">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-serif font-bold text-3xl text-forest text-center mb-3">Resources</h2>
          <p className="text-gray-600 text-center max-w-lg mx-auto mb-12">
            Guides and references to help you get the most out of CBC Coverage.
          </p>
          <div className="grid md:grid-cols-3 gap-6">
            {RESOURCES.map((r) => (
              <div key={r.title} className="bg-white border border-gray-100 rounded-2xl p-6 hover:shadow-md transition">
                <h3 className="font-serif font-semibold text-lg text-forest mb-2">{r.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* FOOTER */}
      <footer className="bg-[#1c2e20] text-white py-10 px-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-sm">
          <div className="font-serif font-bold text-base">CBC Coverage</div>
          <div className="flex flex-col md:flex-row gap-2 md:gap-6 text-gray-300 text-center">
            <a href="tel:0721177927" className="hover:text-white transition">0721 177 927</a>
            <a href="mailto:info@solventa.co.ke" className="hover:text-white transition">info@solventa.co.ke</a>
            <a href="https://www.solventa.co.ke" target="_blank" rel="noopener noreferrer" className="hover:text-white transition">www.solventa.co.ke</a>
          </div>
        </div>
      </footer>
      <FeatureModal feature={openFeature} onClose={() => setOpenFeature(null)} />
    </div>
  );
}