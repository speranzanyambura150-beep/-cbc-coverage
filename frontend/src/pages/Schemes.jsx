import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

const BADGE = {
  draft: "bg-gray-100 text-gray-600",
  submitted: "bg-amber/20 text-amber-700",
  approved: "bg-forest/15 text-forest",
  returned: "bg-brick/15 text-brick",
};

export default function Schemes() {
  const nav = useNavigate();
  const [schemes, setSchemes] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [terms, setTerms] = useState([]);
  const [form, setForm] = useState({ assignment: "", term: "" });
  const [error, setError] = useState("");

  const load = () => api.get("/schemes/").then((r) => setSchemes(r.data.results || r.data));
  useEffect(() => {
    load();
    api.get("/assignments/").then((r) => setAssignments(r.data.results || r.data));
    api.get("/terms/").then((r) => {
      const t = r.data.results || r.data;
      setTerms(t);
      if (t[0]) setForm((f) => ({ ...f, term: t[0].id }));
    });
  }, []);

  const create = async () => {
    setError("");
    const a = assignments.find((x) => String(x.id) === String(form.assignment));
    if (!a || !form.term) { setError("Pick a learning area and term."); return; }
    try {
      const r = await api.post("/schemes/", { grade: a.grade, learning_area: a.learning_area, term: Number(form.term) });
      nav(`/schemes/${r.data.id}`);
    } catch (e) {
      const d = e.response?.data;
      setError(d ? Object.values(d).flat().join(" ") : "Could not create scheme.");
    }
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-serif font-bold text-forest">Schemes of work</h1>
      <p className="text-gray-500 mt-1 mb-6">Plan your term week by week, then submit for approval.</p>

      <div className="bg-white rounded-2xl p-5 border border-gray-100 mb-6">
        <h2 className="font-medium mb-3">New scheme</h2>
        <div className="flex flex-wrap gap-2">
          <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm flex-1 min-w-[180px]"
            value={form.assignment} onChange={(e) => setForm({ ...form, assignment: e.target.value })}>
            <option value="">Learning area...</option>
            {assignments.map((a) => <option key={a.id} value={a.id}>{a.grade_name} · {a.learning_area_name}</option>)}
          </select>
          <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
            value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })}>
            {terms.map((t) => <option key={t.id} value={t.id}>{t.name} {t.year}</option>)}
          </select>
          <button onClick={create} className="bg-forest text-white rounded-xl px-4 py-2 text-sm">Create</button>
        </div>
        {error && <p className="text-brick text-sm mt-2">{error}</p>}
      </div>

      <div className="grid gap-3">
        {schemes.map((s) => (
          <button key={s.id} onClick={() => nav(`/schemes/${s.id}`)}
            className="bg-white rounded-2xl p-5 border border-gray-100 flex justify-between items-center text-left hover:border-forest/40">
            <div>
              <div className="font-medium">{s.grade_name} · {s.learning_area_name}</div>
              <div className="text-gray-500 text-sm">{s.term_name} · {s.item_count} weeks</div>
              {s.status === "returned" && s.review_note && (
                <div className="text-brick text-sm mt-1">Returned: {s.review_note}</div>
              )}
            </div>
            <span className={`text-xs px-3 py-1 rounded-full capitalize ${BADGE[s.status] || ""}`}>{s.status}</span>
          </button>
        ))}
        {schemes.length === 0 && <p className="text-gray-500">No schemes yet. Create one above.</p>}
      </div>
    </div>
  );
}
