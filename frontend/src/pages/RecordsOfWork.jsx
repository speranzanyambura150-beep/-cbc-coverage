import { useEffect, useState } from "react";
import api from "../api";

export default function RecordsOfWork() {
  const [terms, setTerms] = useState([]);
  const [term, setTerm] = useState("");
  const [rows, setRows] = useState([]);

  useEffect(() => {
    api.get("/terms/").then((r) => {
      const t = r.data.results || r.data;
      setTerms(t);
      if (t[0]) setTerm(t[0].id);
    });
  }, []);
  useEffect(() => {
    if (term) api.get(`/reports/records-of-work/?term=${term}`).then((r) => setRows(r.data));
  }, [term]);

  const exportPdf = async () => {
    const res = await api.get(`/reports/export/records-pdf/?term=${term}`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url; a.download = "record-of-work.pdf"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-forest">Record of work</h1>
          <p className="text-gray-500 mt-1">What was actually taught, week by week.</p>
        </div>
        <div className="flex gap-2">
          <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm" value={term} onChange={(e) => setTerm(e.target.value)}>
            {terms.map((t) => <option key={t.id} value={t.id}>{t.name} {t.year}</option>)}
          </select>
          <button onClick={exportPdf} className="bg-amber text-black rounded-xl px-4 py-2 text-sm font-medium">Export PDF</button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand text-left">
            <tr>
              {["Wk", "Date", "Grade", "Stream", "Strand / Sub-strand", "Remarks"].map((h) => (
                <th key={h} className="px-3 py-2 font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-gray-50 align-top">
                <td className="px-3 py-2">{r.week}</td>
                <td className="px-3 py-2 whitespace-nowrap">{r.date}</td>
                <td className="px-3 py-2">{r.grade}</td>
                <td className="px-3 py-2">{r.stream}</td>
                <td className="px-3 py-2">{r.strand}<div className="text-gray-500">{r.sub_strand}</div></td>
                <td className="px-3 py-2">{r.remarks}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-3 py-4 text-gray-500">No lessons recorded for this term.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
