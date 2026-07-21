import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../store";
import SignaturePad from "../components/SignaturePad";

function SignatureBlock({ label, signatureUrl, signedAt, canSign, onSign }) {
  const [signing, setSigning] = useState(false);

  if (signatureUrl) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-4">
        <div className="text-xs text-gray-500 font-medium mb-2">{label}</div>
        <img src={signatureUrl} alt={label} className="h-16 object-contain border-b border-gray-200 mb-1" />
        <div className="text-xs text-gray-400">
          Signed {signedAt ? new Date(signedAt).toLocaleString() : ""}
        </div>
        {canSign && !signing && (
          <button onClick={() => setSigning(true)} className="text-xs text-forest font-medium mt-2">
            Re-sign
          </button>
        )}
        {signing && (
          <div className="mt-3">
            <SignaturePad
              onSave={(dataUrl) => { onSign(dataUrl); setSigning(false); }}
              onCancel={() => setSigning(false)}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4">
      <div className="text-xs text-gray-500 font-medium mb-2">{label}</div>
      {canSign ? (
        signing ? (
          <SignaturePad
            onSave={(dataUrl) => { onSign(dataUrl); setSigning(false); }}
            onCancel={() => setSigning(false)}
          />
        ) : (
          <button
            onClick={() => setSigning(true)}
            className="w-full border border-dashed border-gray-300 rounded-xl py-6 text-sm text-gray-400 hover:border-forest hover:text-forest transition"
          >
            + Click to sign
          </button>
        )
      ) : (
        <div className="border-b border-gray-200 h-16 flex items-end">
          <span className="text-xs text-gray-300 pb-1">Not yet signed</span>
        </div>
      )}
    </div>
  );
}

export default function RecordsOfWork() {
  const isAdmin = useAuth((s) => s.user?.role) === "admin";
  const userId = useAuth((s) => s.user?.id);
  const [terms, setTerms] = useState([]);
  const [term, setTerm] = useState("");
  const [rows, setRows] = useState([]);
  const [signoff, setSignoff] = useState(null);
  const [error, setError] = useState("");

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

  const loadSignoff = () => {
    if (!term) return;
    api.get(`/term-signoffs/mine/?term=${term}`).then((r) => setSignoff(r.data));
  };
  useEffect(() => { loadSignoff(); }, [term]);

  const wrap = (fn) => async (...a) => {
    setError("");
    try { await fn(...a); } catch (e) {
      const d = e.response?.data;
      setError(d ? Object.values(d).flat().join(" ") : "Action failed.");
    }
  };

  const signAsTeacher = wrap(async (dataUrl) => {
    await api.post(`/term-signoffs/${signoff.id}/sign_teacher/`, { signature: dataUrl });
    loadSignoff();
  });

  const signAsHeadteacher = wrap(async (dataUrl) => {
    await api.post(`/term-signoffs/${signoff.id}/sign_headteacher/`, { signature: dataUrl });
    loadSignoff();
  });

  const exportPdf = async () => {
    const res = await api.get(`/reports/export/records-pdf/?term=${term}`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url; a.download = "record-of-work.pdf"; a.click();
    URL.revokeObjectURL(url);
  };

  const isOwner = signoff && signoff.teacher === userId;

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

      {error && <p className="text-brick text-sm mb-3">{error}</p>}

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

      {signoff && (
        <div className="grid md:grid-cols-2 gap-4 mt-6">
          <SignatureBlock
            label="Teacher's signature"
            signatureUrl={signoff.teacher_signature}
            signedAt={signoff.teacher_signed_at}
            canSign={!isAdmin && isOwner}
            onSign={signAsTeacher}
          />
          <SignatureBlock
            label="Head Teacher's signature"
            signatureUrl={signoff.headteacher_signature}
            signedAt={signoff.headteacher_signed_at}
            canSign={isAdmin}
            onSign={signAsHeadteacher}
          />
        </div>
      )}
    </div>
  );
}