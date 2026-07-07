import { useEffect, useState } from "react";
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer,
} from "recharts";
import api from "../api";

const TABS = [
  { key: "grades", label: "Grade comparison" },
  { key: "matrix", label: "Per grade, subject & stream" },
  { key: "strands", label: "Strand & sub-strand" },
  { key: "outcomes", label: "Learning outcomes" },
  { key: "teachers", label: "Teacher activity" },
];

function Bar({ percent }) {
  const color = percent >= 50 ? "bg-amber" : "bg-brick";
  return (
    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
      <div className={`h-full ${color}`} style={{ width: `${percent}%` }} />
    </div>
  );
}

function MatrixTab({ gradeOpts, areaOpts }) {
  const [matrix, setMatrix] = useState([]);
  const [streams, setStreams] = useState([]);
  const [filterGrade, setFilterGrade] = useState("");
  const [filterArea, setFilterArea] = useState("");
  const [filterStream, setFilterStream] = useState("");

  useEffect(() => {
    api.get("/reports/coverage-matrix/?per_stream=true").then((r) => setMatrix(r.data));
    api.get("/streams/").then((r) => setStreams(r.data.results || r.data));
  }, []);

  const streamOpts = filterGrade
    ? streams.filter((s) => String(s.grade) === filterGrade)
    : streams;

  const filtered = matrix.filter((m) => {
    if (filterGrade && String(m.grade_id) !== filterGrade) return false;
    if (filterArea && String(m.learning_area_id) !== filterArea) return false;
    if (filterStream && String(m.stream_id) !== filterStream) return false;
    return true;
  });

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100">
      <h2 className="font-serif text-xl font-bold mb-4">Coverage by grade, subject &amp; stream</h2>
      <div className="grid grid-cols-3 gap-4 mb-5">
        <div>
          <label className="block text-xs text-gray-500 uppercase mb-1">Grade</label>
          <select value={filterGrade}
            onChange={(e) => { setFilterGrade(e.target.value); setFilterStream(""); }}
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm">
            <option value="">All grades</option>
            {gradeOpts.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-500 uppercase mb-1">Subject</label>
          <select value={filterArea} onChange={(e) => setFilterArea(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm">
            <option value="">All subjects</option>
            {areaOpts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-500 uppercase mb-1">Stream</label>
          <select value={filterStream} onChange={(e) => setFilterStream(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm">
            <option value="">All streams</option>
            {streamOpts.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-400 text-xs uppercase border-b border-gray-100">
              <th className="py-3 pr-4">Grade</th>
              <th className="py-3 pr-4">Stream</th>
              <th className="py-3 pr-4">Learning Area</th>
              <th className="py-3 pr-4">Outcomes</th>
              <th className="py-3">Coverage</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m, i) => (
              <tr key={i} className="border-t border-gray-100">
                <td className="py-3 pr-4">{m.grade}</td>
                <td className="py-3 pr-4 text-gray-500">{m.stream || "—"}</td>
                <td className="py-3 pr-4">{m.learning_area}</td>
                <td className="py-3 pr-4 text-gray-500">{m.covered}/{m.total}</td>
                <td className="py-3">
                  <span className={`text-sm font-medium ${
                    m.percent >= 60 ? "text-forest" :
                    m.percent >= 40 ? "text-amber" : "text-brick"}`}>
                    {m.percent}%
                  </span>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-gray-400">No data found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OutcomesTab({ gradeOpts, areaOpts }) {
  const [grade, setGrade] = useState("");
  const [area, setArea] = useState("");
  const [rows, setRows] = useState([]);
  const [openSubStrand, setOpenSubStrand] = useState(null);

  useEffect(() => {
    if (grade && area)
      api.get(`/reports/learning-outcomes/?grade=${grade}&learning_area=${area}`)
        .then((r) => {
          setRows(r.data);
          setOpenSubStrand(null);
        });
  }, [grade, area]);

  const groups = [];
  const groupIndex = {};
  for (const r of rows) {
    if (!(r.sub_strand in groupIndex)) {
      groupIndex[r.sub_strand] = groups.length;
      groups.push({ sub_strand: r.sub_strand, outcomes: [] });
    }
    groups[groupIndex[r.sub_strand]].outcomes.push(r);
  }

  const toggle = (name) => setOpenSubStrand((cur) => (cur === name ? null : name));

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100">
      <div className="flex gap-3 mb-5">
        <select className="rounded-xl border border-gray-200 px-3 py-2"
          value={grade} onChange={(e) => setGrade(e.target.value)}>
          <option value="">Grade...</option>
          {gradeOpts.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select className="rounded-xl border border-gray-200 px-3 py-2"
          value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">Learning area...</option>
          {areaOpts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>

      {groups.length === 0 && grade && area && (
        <p className="text-gray-500 text-sm">No outcomes found.</p>
      )}
      {groups.length === 0 && (!grade || !area) && (
        <p className="text-gray-500 text-sm">Choose a grade and learning area to see outcomes.</p>
      )}

      <div className="flex flex-col gap-2">
        {groups.map((g) => {
          const coveredCount = g.outcomes.filter((o) => o.covered).length;
          const isOpen = openSubStrand === g.sub_strand;
          return (
            <div key={g.sub_strand} className="border border-gray-100 rounded-xl overflow-hidden">
              <button
                onClick={() => toggle(g.sub_strand)}
                className="w-full flex justify-between items-center px-4 py-3 bg-sand hover:bg-sand/70 text-left"
              >
                <span className="font-medium text-sm">{g.sub_strand}</span>
                <span className="flex items-center gap-3">
                  <span className="text-xs text-gray-500">
                    {coveredCount}/{g.outcomes.length} covered
                  </span>
                  <span className={`text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}>
                    ▾
                  </span>
                </span>
              </button>
              {isOpen && (
                <div className="divide-y divide-gray-50">
                  {g.outcomes.map((o, i) => (
                    <div key={i} className="flex justify-between items-center px-4 py-2.5 text-sm">
                      <span>{o.outcome}</span>
                      {o.covered
                        ? <span className="text-forest text-xs font-medium whitespace-nowrap ml-4">covered</span>
                        : <span className="text-gray-400 text-xs whitespace-nowrap ml-4">pending</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Reports() {
  const [tab, setTab] = useState("grades");
  const [grades, setGrades] = useState([]);
  const [areas, setAreas] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [drill, setDrill] = useState({ grade: "", area: "", data: [] });
  const [gradeOpts, setGradeOpts] = useState([]);
  const [areaOpts, setAreaOpts] = useState([]);

  useEffect(() => {
    api.get("/reports/grade-comparison/").then((r) => setGrades(r.data));
    api.get("/reports/by-learning-area/").then((r) => setAreas(r.data));
    api.get("/grades/").then((r) => setGradeOpts(r.data.results || r.data));
    api.get("/learning-areas/").then((r) => setAreaOpts(r.data.results || r.data));
  }, []);

  useEffect(() => {
    if (tab === "teachers") api.get("/reports/teacher-activity/").then((r) => setTeachers(r.data));
  }, [tab]);

  const loadDrill = (grade, area) => {
    setDrill((d) => ({ ...d, grade, area }));
    if (grade && area)
      api.get(`/reports/strands/?grade=${grade}&learning_area=${area}`)
        .then((r) => setDrill((d) => ({ ...d, data: r.data })));
  };

  const radarData = areas.map((a) => ({ area: a.code, percent: a.percent }));

  const download = async (kind) => {
    const res = await api.get(`/reports/export/${kind}/`, { responseType: "blob" });
    const url = window.URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = kind === "excel" ? "cbc-coverage-report.xlsx" : "cbc-coverage-report.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-forest">Reports &amp; Analytics</h1>
          <p className="text-gray-500 mt-1">Curriculum coverage, strands, outcomes and teacher activity</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => download("excel")}
            className="bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm">
            Excel
          </button>
          <button onClick={() => download("pdf")}
            className="bg-amber text-black rounded-xl px-4 py-2 text-sm font-medium">
            PDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-2 text-sm border ${
              tab === t.key ? "bg-forest text-white border-forest" : "bg-white border-gray-200"
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "grades" && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100">
            <h2 className="font-serif text-xl font-bold mb-4">Learning area radar</h2>
            <div className="h-72">
              <ResponsiveContainer>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="area" fontSize={12} />
                  <Radar dataKey="percent" stroke="#3a5a40" fill="#3a5a40" fillOpacity={0.3} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 border border-gray-100">
            <h2 className="font-serif text-xl font-bold mb-4">Grade comparison</h2>
            <div className="flex flex-col gap-5">
              {grades.map((g) => (
                <div key={g.grade_id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{g.grade}</span>
                    <span className="text-gray-500">{g.covered}/{g.total} · <b>{g.percent}%</b></span>
                  </div>
                  <Bar percent={g.percent} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "matrix" && (
        <MatrixTab gradeOpts={gradeOpts} areaOpts={areaOpts} />
      )}

      {tab === "strands" && (
        <div className="bg-white rounded-2xl p-6 border border-gray-100">
          <div className="flex gap-3 mb-5">
            <select className="rounded-xl border border-gray-200 px-3 py-2"
              value={drill.grade} onChange={(e) => loadDrill(e.target.value, drill.area)}>
              <option value="">Grade...</option>
              {gradeOpts.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            <select className="rounded-xl border border-gray-200 px-3 py-2"
              value={drill.area} onChange={(e) => loadDrill(drill.grade, e.target.value)}>
              <option value="">Learning area...</option>
              {areaOpts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          {drill.data.map((st, i) => (
            <div key={i} className="mb-4">
              <div className="flex justify-between font-medium mb-2">
                <span>{st.strand}</span>
                <span className="text-gray-500 text-sm">{st.covered}/{st.total}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {st.sub_strands.map((ss) => (
                  <span key={ss.id}
                    className={`text-xs px-2.5 py-1 rounded-full ${
                      ss.covered ? "bg-forest text-white" : "bg-gray-100 text-gray-500"
                    }`}>
                    {ss.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
          {drill.grade && drill.area && drill.data.length === 0 && (
            <p className="text-gray-500 text-sm">No strands found.</p>
          )}
        </div>
      )}

      {tab === "outcomes" && (
        <OutcomesTab gradeOpts={gradeOpts} areaOpts={areaOpts} />
      )}

      {tab === "teachers" && (
        <div className="grid gap-3">
          {teachers.map((t) => (
            <div key={t.teacher_id}
              className="bg-white rounded-2xl p-5 border border-gray-100 flex justify-between items-center">
              <div>
                <div className="font-bold">{t.name}</div>
                <div className="text-gray-500 text-sm">{t.email} · {t.areas.join(", ")}</div>
              </div>
              <div className="flex gap-8 text-sm text-right">
                <div>
                  <div className="font-bold">{t.lessons}</div>
                  <div className="text-gray-500">Lessons</div>
                </div>
                <div>
                  <div className="font-bold">{t.schemes_submitted}/{t.schemes_total}</div>
                  <div className="text-gray-500">Schemes</div>
                </div>
                <div>
                  <div className={t.coverage >= 50 ? "text-amber font-bold" : "text-brick font-bold"}>
                    {t.coverage}%
                  </div>
                  <div className="text-gray-500">Coverage</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}