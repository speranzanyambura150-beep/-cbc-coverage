import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

const BADGE = {
  draft: "bg-gray-100 text-gray-600",
  submitted: "bg-amber/20 text-amber-700",
  approved: "bg-forest/15 text-forest",
  returned: "bg-brick/15 text-brick",
  missing: "bg-gray-100 text-gray-400",
};

export default function SchemesReview() {
  const nav = useNavigate();
  const [terms, setTerms] = useState([]);
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState([]);

  useEffect(() => {
    api.get("/terms/").then((r) => {
      const t = r.data.results || r.data;
      setTerms(t);
      if (t[0]) setTerm(t[0].id);
    });
  }, []);

  useEffect(() => {
    if (term) api.get(`/reports/scheme-status/?term=${term}`).then((r) => setStatus(r.data));
  }, [term]);

  const pending = status.filter((s) => s.status === "submitted");

  return (
    <div className="max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-forest">Schemes of work</h1>
          <p className="text-gray-500 mt-1">Review and approve teacher schemes.</p>
        </div>
        <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm" value={term} onChange={(e) => setTerm(e.target.value)}>
          {terms.map((t) => <option key={t.id} value={t.id}>{t.name} {t.year}</option>)}
        </select>
      </div>

      {pending.length > 0 && (
        <div className="bg-amber/10 rounded-2xl p-4 border border-amber/30 mb-6">
          <h2 className="font-medium mb-2">Awaiting your review ({pending.length})</h2>
          {pending.map((s) => (
            <button key={s.scheme_id} onClick={() => nav(`/schemes/${s.scheme_id}`)}
              className="w-full flex justify-between items-center py-2 text-left text-sm hover:text-forest">
              <span>{s.teacher} · {s.grade} {s.learning_area} · {s.weeks} weeks</span>
              <span className="text-forest">Review →</span>
            </button>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-sand text-left">
            <tr>
              {["Teacher", "Grade", "Learning area", "Weeks", "Status"].map((h) => (
                <th key={h} className="px-4 py-2 font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {status.map((s, i) => (
              <tr key={i} className="border-t border-gray-50 hover:bg-sand/40 cursor-pointer"
                onClick={() => s.scheme_id && nav(`/schemes/${s.scheme_id}`)}>
                <td className="px-4 py-2">{s.teacher}</td>
                <td className="px-4 py-2">{s.grade}</td>
                <td className="px-4 py-2">{s.learning_area}</td>
                <td className="px-4 py-2">{s.weeks}</td>
                <td className="px-4 py-2"><span className={`text-xs px-2 py-0.5 rounded-full capitalize ${BADGE[s.status] || ""}`}>{s.status}</span></td>
              </tr>
            ))}
            {status.length === 0 && <tr><td colSpan={5} className="px-4 py-4 text-gray-500">No assignments for this term.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
