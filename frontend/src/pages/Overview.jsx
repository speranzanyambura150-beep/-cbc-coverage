import { useEffect, useState } from "react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, AreaChart, Area,
  ResponsiveContainer, ReferenceLine,
} from "recharts";
import api from "../api";

const BRICK = "#a4302a";
const AMBER = "#e0a82e";
const FOREST = "#3a5a40";

function barColor(p) {
  if (p >= 50) return AMBER;
  return BRICK;
}

export default function Overview() {
  const [stats, setStats] = useState(null);
  const [grades, setGrades] = useState([]);
  const [areas, setAreas] = useState([]);
  const [trend, setTrend] = useState([]);
  const [attention, setAttention] = useState([]);
  const [planProgress, setPlanProgress] = useState(null);

  useEffect(() => {
    api.get("/overview/").then((r) => setStats(r.data));
    api.get("/reports/grade-comparison/").then((r) => setGrades(r.data));
    api.get("/reports/by-learning-area/").then((r) => setAreas(r.data));
    api.get("/reports/term-trend/").then((r) => setTrend(r.data));
    api.get("/reports/needs-attention/").then((r) => setAttention(r.data));
    api.get("/reports/scheme-progress/").then((r) => setPlanProgress(r.data));
  }, []);

  const overall = stats?.overall_coverage ?? 0;
  const donut = [{ value: overall }, { value: 100 - overall }];

  const cards = [
    { label: "Overall coverage", value: stats ? `${overall}%` : "-" },
    { label: "Sub-strands covered", value: stats ? `${stats.sub_strands_covered}/${stats.sub_strands_total}` : "-" },
    { label: "Lessons recorded", value: stats?.lessons_recorded ?? "-" },
    { label: "Active teachers", value: stats?.active_teachers ?? "-" },
  ];

  return (
    <div>
      <h1 className="text-3xl font-serif font-bold text-forest">Overview</h1>
      <p className="text-gray-500 mt-1 mb-6">School-wide curriculum coverage at a glance.</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-2xl p-5 border border-gray-100">
            <div className="text-3xl font-serif font-bold">{c.value}</div>
            <div className="text-gray-500 mt-1">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-2xl p-6 border border-gray-100">
          <h2 className="font-serif text-xl font-bold mb-1">Curriculum progress</h2>
          <p className="text-gray-500 text-sm mb-4">Covered this term</p>
          <div className="relative h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={donut} dataKey="value" innerRadius={70} outerRadius={95}
                     startAngle={90} endAngle={-270}>
                  <Cell fill={BRICK} />
                  <Cell fill="#e6e3da" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-serif font-bold text-brick">{overall}%</span>
              <span className="text-gray-500 text-sm">covered</span>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1"><span>Actual</span><span className="font-medium">{overall}%</span></div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-brick" style={{ width: `${overall}%` }} /></div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1"><span>Expected (term pace)</span><span className="font-medium">{stats?.expected_coverage ?? 0}%</span></div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-forest" style={{ width: `${stats?.expected_coverage ?? 0}%` }} /></div>
            </div>
            {stats?.behind_by > 0 ? (
              <div className="rounded-xl bg-amber/10 text-amber text-center text-sm font-medium py-2">
                {stats.behind_by}% behind expected pace
              </div>
            ) : (
              <div className="rounded-xl bg-forest/10 text-forest text-center text-sm font-medium py-2">
                On or ahead of expected pace
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100">
          <h2 className="font-serif text-xl font-bold mb-1">Coverage by grade</h2>
          <p className="text-gray-500 text-sm mb-4">Percentage of sub-strands covered</p>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={grades}>
                <XAxis dataKey="grade" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={12} width={30} />
                <Bar dataKey="percent" radius={[4, 4, 0, 0]}>
                  {grades.map((g, i) => <Cell key={i} fill={barColor(g.percent)} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-gray-100 md:col-span-2">
          <h2 className="font-serif text-xl font-bold mb-1">Term coverage trend</h2>
          <p className="text-gray-500 text-sm mb-4">Cumulative progress through the term</p>
          <div className="h-56">
            <ResponsiveContainer>
              <AreaChart data={trend}>
                <XAxis dataKey="week" tickFormatter={(w) => `W${w}`} tickLine={false} axisLine={false} fontSize={12} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={12} width={30} />
                <Area type="monotone" dataKey="percent" stroke={FOREST} fill={FOREST} fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100">
          <h2 className="font-serif text-xl font-bold mb-4">Needs attention</h2>
          <div className="flex flex-col gap-3">
            {attention.slice(0, 6).map((a, i) => (
              <div key={i}>
                <div className="font-medium text-sm">{a.title}</div>
                <div className="text-gray-500 text-xs">{a.detail}</div>
              </div>
            ))}
            {attention.length === 0 && <p className="text-gray-500 text-sm">All on track.</p>}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-gray-100 mt-6">
        <h2 className="font-serif text-xl font-bold mb-4">Coverage by learning area</h2>
        <div className="grid md:grid-cols-2 gap-x-10 gap-y-4">
          {areas.map((a) => (
            <div key={a.learning_area_id}>
              <div className="flex justify-between text-sm mb-1">
                <span>{a.learning_area}</span><span className="font-medium">{a.percent}%</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-forest" style={{ width: `${a.percent}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {planProgress && planProgress.rows.some((r) => r.has_approved_scheme) && (
        <div className="bg-white rounded-2xl p-6 border border-gray-100 mt-6">
          <div className="flex justify-between items-baseline mb-4">
            <h2 className="font-serif text-xl font-bold">Plan vs actual</h2>
            <span className="text-gray-500 text-sm">Week {planProgress.week} of {planProgress.total_weeks}, against approved schemes</span>
          </div>
          <div className="space-y-3">
            {planProgress.rows.filter((r) => r.has_approved_scheme).map((r, i) => (
              <div key={i}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{r.grade} · {r.learning_area}</span>
                  <span className={r.on_track ? "text-forest" : "text-brick"}>
                    {r.actual_percent}% taught vs {r.planned_percent}% planned {r.on_track ? "· on track" : "· behind plan"}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden relative">
                  <div className="h-full bg-forest" style={{ width: `${r.actual_percent}%` }} />
                  <div className="absolute top-0 h-2 w-0.5 bg-black/60" style={{ left: `${r.planned_percent}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
