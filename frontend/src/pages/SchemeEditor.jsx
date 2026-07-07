import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../store";

const BLANK = {
  week_number: 1, lesson_number: 1, sub_strand: "",
  key_inquiry_question: "", learning_experiences: "", learning_resources: "",
  assessment: "", reflection: "",
};

export default function SchemeEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const isAdmin = useAuth((s) => s.user?.role) === "admin";
  const [scheme, setScheme] = useState(null);
  const [subs, setSubs] = useState([]);
  const [outcomes, setOutcomes] = useState([]);
  const [selectedOutcomes, setSelectedOutcomes] = useState([]);
  const [row, setRow] = useState(BLANK);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () =>
    api.get(`/schemes/${id}/`).then((r) => {
      setScheme(r.data);
      api.get(`/strands/?grade=${r.data.grade}&learning_area=${r.data.learning_area}`).then((sr) => {
        const strands = sr.data.results || sr.data;
        setSubs(strands.flatMap((st) => st.sub_strands.map((ss) => ({
          id: ss.id, label: `${st.name} — ${ss.name}`,
          outcomes: ss.outcomes || [],
        }))));
      });
      setRow((x) => ({ ...x, week_number: (r.data.items?.length || 0) + 1 }));
    });
  useEffect(() => { load(); }, [id]);

  const handleSubStrandChange = (subId) => {
    setRow({ ...row, sub_strand: subId });
    setSelectedOutcomes([]);
    const found = subs.find((s) => String(s.id) === String(subId));
    setOutcomes(found?.outcomes || []);
  };

  const toggleOutcome = (outcomeId) => {
    const idStr = String(outcomeId);
    setSelectedOutcomes((prev) =>
      prev.includes(idStr) ? prev.filter((x) => x !== idStr) : [...prev, idStr]
    );
  };

  const selectAllOutcomes = () => {
    setSelectedOutcomes(outcomes.map((o) => String(o.id)));
  };

  const clearOutcomes = () => setSelectedOutcomes([]);

  const wrap = (fn) => async (...a) => {
    setError("");
    try { await fn(...a); } catch (e) {
      const d = e.response?.data;
      setError(d ? Object.values(d).flat().join(" ") : "Action failed.");
    }
  };

  const editable = scheme && !isAdmin && (scheme.status === "draft" || scheme.status === "returned");

  const addRow = wrap(async () => {
    if (!row.sub_strand) { setError("Choose a sub-strand."); return; }
    setSaving(true);
    try {
      let week = row.week_number;
      let lesson = row.lesson_number;
      const outcomesToUse = selectedOutcomes.length > 0 ? selectedOutcomes : [null];
      for (const outcomeId of outcomesToUse) {
        await api.post("/scheme-items/", {
          ...row, scheme: scheme.id,
          sub_strand: Number(row.sub_strand),
          learning_outcome: outcomeId ? Number(outcomeId) : null,
          week_number: week,
          lesson_number: lesson,
        });
        lesson += 1;
      }
      setRow({ ...BLANK, week_number: week + 1, lesson_number: 1 });
      setSelectedOutcomes([]);
      setOutcomes([]);
      load();
    } finally {
      setSaving(false);
    }
  });

  const delRow = wrap(async (itemId) => { await api.delete(`/scheme-items/${itemId}/`); load(); });
  const submit = wrap(async () => { await api.post(`/schemes/${id}/submit/`); load(); });
  const recall = wrap(async () => { await api.post(`/schemes/${id}/recall/`); load(); });
  const approve = wrap(async () => { await api.post(`/schemes/${id}/approve/`, { note }); load(); });
  const ret = wrap(async () => { await api.post(`/schemes/${id}/review_return/`, { note }); load(); });
  const remove = wrap(async () => {
    if (!confirm("Delete this scheme?")) return;
    await api.delete(`/schemes/${id}/`);
    nav(isAdmin ? "/schemes" : "/schemes");
  });

  const exportPdf = async () => {
    const res = await api.get(`/schemes/${id}/export-pdf/`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url; a.download = "scheme-of-work.pdf"; a.click();
    URL.revokeObjectURL(url);
  };

  if (!scheme) return <p className="text-gray-500">Loading...</p>;

  return (
    <div className="max-w-5xl">
      <button onClick={() => nav(-1)} className="text-gray-500 text-sm mb-3">← Back</button>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-forest">{scheme.grade_name} · {scheme.learning_area_name}</h1>
          <p className="text-gray-500">{scheme.term_name} · {scheme.teacher_name} · <span className="capitalize">{scheme.status}</span></p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportPdf} className="bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm">Export PDF</button>
          {!isAdmin && (scheme.status === "submitted" || scheme.status === "approved") && (
            <button onClick={recall} className="bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm">Recall to edit</button>
          )}
          {editable && <button onClick={remove} className="text-brick text-sm px-2">Delete</button>}
        </div>
      </div>

      {scheme.review_note && (
        <div className={`rounded-xl p-3 mb-4 text-sm ${scheme.status === "approved" ? "bg-forest/10 text-forest" : "bg-brick/10 text-brick"}`}>
          Reviewer note: {scheme.review_note}
        </div>
      )}
      {error && <p className="text-brick text-sm mb-3">{error}</p>}

      <div className="bg-white rounded-2xl border border-gray-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand text-left">
            <tr>
              {["Wk", "Lsn", "Strand / Sub-strand", "Specific outcomes", "Key inquiry question", "Learning experiences", "Resources", "Assessment", ""].map((h) => (
                <th key={h} className="px-3 py-2 font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {scheme.items.map((it) => (
              <tr key={it.id} className="border-t border-gray-50 align-top">
                <td className="px-3 py-2">{it.week_number}</td>
                <td className="px-3 py-2">{it.lesson_number}</td>
                <td className="px-3 py-2">
                  {it.strand_name}
                  <div className="text-gray-500">{it.sub_strand_name}</div>
                </td>
                <td className="px-3 py-2 text-gray-600">
                  {it.learning_outcome_description || <span className="text-gray-300">—</span>}
                </td>
                <td className="px-3 py-2">{it.key_inquiry_question}</td>
                <td className="px-3 py-2">{it.learning_experiences}</td>
                <td className="px-3 py-2">{it.learning_resources}</td>
                <td className="px-3 py-2">{it.assessment}</td>
                <td className="px-3 py-2">
                  {editable && <button onClick={() => delRow(it.id)} className="text-brick">×</button>}
                </td>
              </tr>
            ))}
            {scheme.items.length === 0 && (
              <tr><td colSpan={9} className="px-3 py-4 text-gray-500">No weeks added yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {editable && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4 mt-4">
          <h3 className="font-medium mb-3">Add week</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <label className="text-xs text-gray-500">Week
              <input type="number" min="1" className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                value={row.week_number} onChange={(e) => setRow({ ...row, week_number: Number(e.target.value) })} />
            </label>
            <label className="text-xs text-gray-500">Lesson
              <input type="number" min="1" className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                value={row.lesson_number} onChange={(e) => setRow({ ...row, lesson_number: Number(e.target.value) })} />
            </label>
            <label className="text-xs text-gray-500 col-span-2">Sub-strand
              <select className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                value={row.sub_strand} onChange={(e) => handleSubStrandChange(e.target.value)}>
                <option value="">Choose...</option>
                {subs.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>

            {outcomes.length > 0 && (
              <div className="col-span-4">
                <div className="flex justify-between items-center mb-1">
                  <div className="text-xs text-gray-500">
                    Specific learning outcomes — pick one or more; each one becomes its own lesson row
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={selectAllOutcomes} className="text-xs text-forest font-medium">
                      Select all
                    </button>
                    <button type="button" onClick={clearOutcomes} className="text-xs text-gray-500">
                      Clear
                    </button>
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg border border-gray-200 p-2 flex flex-col gap-1">
                  {outcomes.map((o) => (
                    <label key={o.id} className="flex items-start gap-2 cursor-pointer text-sm">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={selectedOutcomes.includes(String(o.id))}
                        onChange={() => toggleOutcome(o.id)}
                      />
                      <span>{o.description}</span>
                    </label>
                  ))}
                </div>
                {selectedOutcomes.length > 0 && (
                  <div className="text-xs text-gray-500 mt-1">
                    {selectedOutcomes.length} outcome{selectedOutcomes.length > 1 ? "s" : ""} selected — will create {selectedOutcomes.length} lesson row{selectedOutcomes.length > 1 ? "s" : ""}
                  </div>
                )}
              </div>
            )}

            <input className="rounded-lg border border-gray-200 px-2 py-1.5 text-sm col-span-2"
              placeholder="Key inquiry question" value={row.key_inquiry_question}
              onChange={(e) => setRow({ ...row, key_inquiry_question: e.target.value })} />
            <input className="rounded-lg border border-gray-200 px-2 py-1.5 text-sm col-span-2"
              placeholder="Learning experiences" value={row.learning_experiences}
              onChange={(e) => setRow({ ...row, learning_experiences: e.target.value })} />
            <input className="rounded-lg border border-gray-200 px-2 py-1.5 text-sm col-span-2"
              placeholder="Learning resources" value={row.learning_resources}
              onChange={(e) => setRow({ ...row, learning_resources: e.target.value })} />
            <input className="rounded-lg border border-gray-200 px-2 py-1.5 text-sm col-span-2"
              placeholder="Assessment" value={row.assessment}
              onChange={(e) => setRow({ ...row, assessment: e.target.value })} />
          </div>
          <div className="flex justify-between items-center mt-3">
            <button onClick={addRow} disabled={saving} className="bg-forest/10 text-forest rounded-lg px-4 py-2 text-sm disabled:opacity-40">
              {saving ? "Adding..." : "Add week"}
            </button>
            <button onClick={submit} className="bg-forest text-white rounded-xl px-5 py-2 text-sm">Submit for approval</button>
          </div>
        </div>
      )}

      {isAdmin && scheme.status === "submitted" && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4 mt-4">
          <h3 className="font-medium mb-2">Review</h3>
          <textarea className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm mb-3" rows={2}
            placeholder="Note to teacher (optional for approve, recommended for return)"
            value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex gap-2">
            <button onClick={approve} className="bg-forest text-white rounded-xl px-5 py-2 text-sm">Approve</button>
            <button onClick={ret} className="bg-brick text-white rounded-xl px-5 py-2 text-sm">Return for changes</button>
          </div>
        </div>
      )}
    </div>
  );
}