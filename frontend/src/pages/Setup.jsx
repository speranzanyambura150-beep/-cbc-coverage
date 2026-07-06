import { useEffect, useState } from "react";
import api from "../api";

export default function Setup() {
  const [school, setSchool] = useState(null);
  const [terms, setTerms] = useState([]);
  const [streams, setStreams] = useState([]);
  const [grades, setGrades] = useState([]);
  const [saved, setSaved] = useState("");
  const [newStream, setNewStream] = useState({ grade: "", name: "" });
  const [newGrade, setNewGrade] = useState({ name: "", level: "" });
  const [gradeError, setGradeError] = useState("");
  const [newTerm, setNewTerm] = useState({ name: "", year: new Date().getFullYear(), start_date: "", end_date: "", total_weeks: 13 });
  const [termError, setTermError] = useState("");

  const load = () => {
    api.get("/schools/current/").then((r) => setSchool(r.data));
    api.get("/terms/").then((r) => setTerms(r.data.results || r.data));
    api.get("/streams/").then((r) => setStreams(r.data.results || r.data));
    api.get("/grades/").then((r) => setGrades(r.data.results || r.data));
  };
  useEffect(() => { load(); }, []);

  const saveSchool = async () => {
    setSaved("");
    const r = await api.patch("/schools/current/", school);
    setSchool(r.data);
    setSaved("Saved.");
  };

  const addTerm = async () => {
    setTermError("");
    try {
      await api.post("/terms/", {
        name: newTerm.name,
        year: Number(newTerm.year),
        start_date: newTerm.start_date,
        end_date: newTerm.end_date,
        total_weeks: Number(newTerm.total_weeks),
      });
      setNewTerm({ name: "", year: new Date().getFullYear(), start_date: "", end_date: "", total_weeks: 13 });
      load();
    } catch (e) {
      const d = e.response?.data;
      setTermError(d ? Object.values(d).flat().join(" ") : "Could not add term.");
    }
  };

  const addGrade = async () => {
    setGradeError("");
    try {
      await api.post("/grades/", { name: newGrade.name, level: Number(newGrade.level) });
      setNewGrade({ name: "", level: "" });
      load();
    } catch (e) {
      const d = e.response?.data;
      setGradeError(d ? Object.values(d).flat().join(" ") : "Could not add grade.");
    }
  };

  const removeGrade = async (id) => {
    await api.delete(`/grades/${id}/`);
    load();
  };

  const addStream = async () => {
    if (!newStream.grade || !newStream.name) return;
    await api.post("/streams/", { grade: Number(newStream.grade), name: newStream.name });
    setNewStream({ grade: "", name: "" });
    load();
  };

  const removeStream = async (id) => {
    await api.delete(`/streams/${id}/`);
    load();
  };

  const Field = ({ label, value, onChange }) => (
    <div className="mb-3">
      <label className="block text-sm font-medium mb-1">{label}</label>
      <input className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5"
        value={value || ""} onChange={(e) => onChange(e.target.value)} />
    </div>
  );

  const gradeName = (id) => grades.find((g) => g.id === id)?.name || id;

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-serif font-bold text-forest">Setup</h1>
      <p className="text-gray-500 mt-1 mb-6">School details, terms and streams</p>

      {school && (
        <div className="bg-white rounded-2xl p-6 border border-gray-100 mb-6">
          <h2 className="font-serif text-xl font-bold mb-4">School</h2>
          <Field label="Name" value={school.name} onChange={(v) => setSchool({ ...school, name: v })} />
          <div className="grid grid-cols-2 gap-4">
            <Field label="County" value={school.county} onChange={(v) => setSchool({ ...school, county: v })} />
            <Field label="Sub-county" value={school.sub_county} onChange={(v) => setSchool({ ...school, sub_county: v })} />
          </div>
          <Field label="Head teacher" value={school.head_teacher} onChange={(v) => setSchool({ ...school, head_teacher: v })} />
          <div className="flex items-center gap-3 mt-2">
            <button onClick={saveSchool} className="bg-forest text-white rounded-xl px-5 py-2.5 text-sm font-medium">Save</button>
            {saved && <span className="text-forest text-sm">{saved}</span>}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl p-6 border border-gray-100 mb-6">
        <h2 className="font-serif text-xl font-bold mb-4">Terms</h2>
        {terms.map((t) => (
          <div key={t.id} className="flex justify-between py-2 border-b border-gray-50 text-sm">
            <span>{t.name} {t.year}</span>
            <span className="text-gray-500">{t.start_date} to {t.end_date} · {t.total_weeks} weeks · {t.breaks?.length || 0} breaks</span>
          </div>
        ))}
        <div className="grid grid-cols-2 gap-2 mt-4">
          <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Name (e.g. Term 2)"
            value={newTerm.name} onChange={(e) => setNewTerm({ ...newTerm, name: e.target.value })} />
          <input type="number" className="rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Year"
            value={newTerm.year} onChange={(e) => setNewTerm({ ...newTerm, year: e.target.value })} />
          <label className="text-xs text-gray-500">Start<input type="date" className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            value={newTerm.start_date} onChange={(e) => setNewTerm({ ...newTerm, start_date: e.target.value })} /></label>
          <label className="text-xs text-gray-500">End<input type="date" className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            value={newTerm.end_date} onChange={(e) => setNewTerm({ ...newTerm, end_date: e.target.value })} /></label>
          <input type="number" className="rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Teaching weeks"
            value={newTerm.total_weeks} onChange={(e) => setNewTerm({ ...newTerm, total_weeks: e.target.value })} />
          <button onClick={addTerm} className="bg-forest text-white rounded-xl px-4 py-2 text-sm">Add term</button>
        </div>
        {termError && <p className="text-brick text-sm mt-2">{termError}</p>}
      </div>

      <div className="bg-white rounded-2xl p-6 border border-gray-100 mb-6">
        <h2 className="font-serif text-xl font-bold mb-4">Grades</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {grades.map((g) => (
            <span key={g.id} className="text-sm px-3 py-1.5 rounded-full bg-sand flex items-center gap-2">
              {g.name}
              <button onClick={() => removeGrade(g.id)} className="text-brick">×</button>
            </span>
          ))}
          {grades.length === 0 && <p className="text-gray-500 text-sm">No grades yet.</p>}
        </div>
        <div className="flex gap-2">
          <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Name (e.g. Grade 8)"
            value={newGrade.name} onChange={(e) => setNewGrade({ ...newGrade, name: e.target.value })} />
          <input type="number" className="rounded-xl border border-gray-200 px-3 py-2 text-sm w-28" placeholder="Level (e.g. 8)"
            value={newGrade.level} onChange={(e) => setNewGrade({ ...newGrade, level: e.target.value })} />
          <button onClick={addGrade} className="bg-forest text-white rounded-xl px-4 py-2 text-sm">Add grade</button>
        </div>
        {gradeError && <p className="text-brick text-sm mt-2">{gradeError}</p>}
      </div>

      <div className="bg-white rounded-2xl p-6 border border-gray-100">
        <h2 className="font-serif text-xl font-bold mb-4">Streams</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {streams.map((s) => (
            <span key={s.id} className="text-sm px-3 py-1.5 rounded-full bg-sand flex items-center gap-2">
              {gradeName(s.grade)} {s.name}
              <button onClick={() => removeStream(s.id)} className="text-brick">×</button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
            value={newStream.grade} onChange={(e) => setNewStream({ ...newStream, grade: e.target.value })}>
            <option value="">Grade...</option>
            {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Stream name (e.g. East)"
            value={newStream.name} onChange={(e) => setNewStream({ ...newStream, name: e.target.value })} />
          <button onClick={addStream} className="bg-forest text-white rounded-xl px-4 py-2 text-sm">Add</button>
        </div>
      </div>
    </div>
  );
}