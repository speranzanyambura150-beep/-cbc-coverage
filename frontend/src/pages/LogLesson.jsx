import { useEffect, useState } from "react";
import api from "../api";

export default function LogLesson() {
  const [assignments, setAssignments] = useState([]);
  const [terms, setTerms] = useState([]);
  const [streams, setStreams] = useState([]);
  const [strands, setStrands] = useState([]);

  const [assignment, setAssignment] = useState("");
  const [term, setTerm] = useState("");
  const [stream, setStream] = useState("");
  const [subStrand, setSubStrand] = useState("");
  const [date, setDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get("/assignments/").then((r) => setAssignments(r.data.results || r.data));
    api.get("/terms/").then((r) => setTerms(r.data.results || r.data));
  }, []);

  const current = assignments.find((a) => String(a.id) === assignment);

  useEffect(() => {
    if (!current) return;
    api.get(`/streams/?`).then((r) => {
      const all = r.data.results || r.data;
      setStreams(all.filter((s) => s.grade === current.grade));
    });
    api.get(`/strands/?grade=${current.grade}&learning_area=${current.learning_area}`)
      .then((r) => setStrands(r.data.results || r.data));
    setStream("");
    setSubStrand("");
  }, [assignment]);

  const submit = async () => {
    setMessage("");
    try {
      await api.post("/lessons/", {
        stream: Number(stream),
        sub_strand: Number(subStrand),
        term: Number(term),
        date,
        remarks,
      });
      setMessage("Lesson logged. Coverage updated.");
      setSubStrand("");
      setDate("");
      setRemarks("");
    } catch (e) {
      const d = e.response?.data;
      setMessage(d ? Object.values(d).flat().join(" ") : "Could not log lesson.");
    }
  };

  const Select = ({ label, value, onChange, children }) => (
    <div className="mb-4">
      <label className="block text-sm font-medium mb-1">{label}</label>
      <select
        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Select...</option>
        {children}
      </select>
    </div>
  );

  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-serif font-bold text-forest">Log lesson</h1>
      <p className="text-gray-500 mt-1 mb-6">Record a sub-strand taught.</p>

      <Select label="Learning area & grade" value={assignment} onChange={setAssignment}>
        {assignments.map((a) => (
          <option key={a.id} value={a.id}>{a.learning_area_name} · {a.grade_name}</option>
        ))}
      </Select>

      <Select label="Term" value={term} onChange={setTerm}>
        {terms.map((t) => (
          <option key={t.id} value={t.id}>{t.name} {t.year}</option>
        ))}
      </Select>

      <Select label="Stream" value={stream} onChange={setStream}>
        {streams.map((s) => (
          <option key={s.id} value={s.id}>{current?.grade_name} {s.name}</option>
        ))}
      </Select>

      <Select label="Sub-strand" value={subStrand} onChange={setSubStrand}>
        {strands.map((st) => (
          <optgroup key={st.id} label={st.name}>
            {st.sub_strands.map((ss) => (
              <option key={ss.id} value={ss.id}>{ss.name}</option>
            ))}
          </optgroup>
        ))}
      </Select>

      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">Date</label>
        <input
          type="date"
          className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">Remarks (optional)</label>
        <input
          className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3"
          placeholder="e.g. Completed; learners grasped the concept"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </div>

      <button
        onClick={submit}
        disabled={!assignment || !term || !stream || !subStrand || !date}
        className="w-full bg-forest text-white rounded-xl py-3 font-medium disabled:opacity-40"
      >
        Log lesson
      </button>

      {message && <p className="mt-4 text-sm">{message}</p>}
    </div>
  );
}
