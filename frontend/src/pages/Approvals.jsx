import { useEffect, useState } from "react";
import api from "../api";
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

export default function Approvals() {
  const [terms, setTerms] = useState([]);
  const [term, setTerm] = useState("");
  const [teacherRows, setTeacherRows] = useState([]);
  const [signoffs, setSignoffs] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState(null);
  const [records, setRecords] = useState([]);
  const [selectedSignoff, setSelectedSignoff] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/terms/").then((r) => {
      const t = r.data.results || r.data;
      setTerms(t);
      if (t[0]) setTerm(t[0].id);
    });
  }, []);

  const loadTeacherList = () => {
    if (!term) return;
    api.get(`/reports/teacher-activity/?term=${term}`).then((r) => setTeacherRows(r.data));
    api.get(`/term-signoffs/?term=${term}`).then((r) => setSignoffs(r.data.results || r.data));
  };

  useEffect(() => {
    loadTeacherList();
    setSelectedTeacherId(null);
    setSelectedSignoff(null);
    setRecords([]);
  }, [term]);

  const selectTeacher = async (teacherId) => {
    setError("");
    setSelectedTeacherId(teacherId);
    const [recRes, signoffRes] = await Promise.all([
      api.get(`/reports/records-of-work/?term=${term}&teacher=${teacherId}`),
      api.get(`/term-signoffs/for_teacher/?term=${term}&teacher=${teacherId}`),
    ]);
    setRecords(recRes.data);
    setSelectedSignoff(signoffRes.data);
  };

  const signAsHeadteacher = async (dataUrl) => {
    setError("");
    try {
      await api.post(`/term-signoffs/${selectedSignoff.id}/sign_headteacher/`, { signature: dataUrl });
      const r = await api.get(`/term-signoffs/for_teacher/?term=${term}&teacher=${selectedTeacherId}`);
      setSelectedSignoff(r.data);
      loadTeacherList();
    } catch (e) {
      const d = e.response?.data;
      setError(d ? Object.values(d).flat().join(" ") : "Sign failed.");
    }
  };

  const signoffFor = (teacherId) => signoffs.find((s) => s.teacher === teacherId);

  const eligibleTeachers = teacherRows.filter((t) => t.lessons > 0);
  const selectedTeacher = eligibleTeachers.find((t) => t.teacher_id === selectedTeacherId);

  return (
    <div className="max-w-6xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-forest">Approvals</h1>
          <p className="text-gray-500 mt-1">Review and sign each teacher's Record of Work for the term.</p>
        </div>
        <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm" value={term} onChange={(e) => setTerm(e.target.value)}>
          {terms.map((t) => <option key={t.id} value={t.id}>{t.name} {t.year}</option>)}
        </select>
      </div>

      {error && <p className="text-brick text-sm mb-3">{error}</p>}

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1 bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 text-xs font-medium text-gray-500">
            Teachers with records this term
          </div>
          <div className="divide-y divide-gray-50">
            {eligibleTeachers.map((t) => {
              const so = signoffFor(t.teacher_id);
              const teacherSigned = !!so?.teacher_signature;
              const headSigned = !!so?.headteacher_signature;
              return (
                <button
                  key={t.teacher_id}
                  onClick={() => selectTeacher(t.teacher_id)}
                  className={`w-full text-left px-4 py-3 hover:bg-sand transition ${selectedTeacherId === t.teacher_id ? "bg-sand" : ""}`}
                >
                  <div className="text-sm font-medium">{t.name}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{t.lessons} lessons logged</div>
                  <div className="flex gap-2 mt-1.5">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${teacherSigned ? "bg-forest/10 text-forest" : "bg-gray-100 text-gray-400"}`}>
                      Teacher {teacherSigned ? "signed" : "pending"}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${headSigned ? "bg-forest/10 text-forest" : "bg-gray-100 text-gray-400"}`}>
                      Head teacher {headSigned ? "signed" : "pending"}
                    </span>
                  </div>
                </button>
              );
            })}
            {eligibleTeachers.length === 0 && (
              <div className="px-4 py-6 text-sm text-gray-400">No teachers have logged lessons this term yet.</div>
            )}
          </div>
        </div>

        <div className="md:col-span-2">
          {!selectedTeacherId && (
            <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-400 text-sm">
              Select a teacher on the left to review their record and sign.
            </div>
          )}

          {selectedTeacherId && (
            <>
              <div className="bg-white rounded-2xl border border-gray-100 overflow-x-auto mb-6">
                <div className="px-4 py-3 border-b border-gray-100 text-sm font-medium">
                  {selectedTeacher?.name}'s record of work
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-sand text-left">
                    <tr>
                      {["Wk", "Date", "Grade", "Stream", "Strand / Sub-strand", "Remarks"].map((h) => (
                        <th key={h} className="px-3 py-2 font-medium text-gray-600">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r) => (
                      <tr key={r.id} className="border-t border-gray-50 align-top">
                        <td className="px-3 py-2">{r.week}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{r.date}</td>
                        <td className="px-3 py-2">{r.grade}</td>
                        <td className="px-3 py-2">{r.stream}</td>
                        <td className="px-3 py-2">{r.strand}<div className="text-gray-500">{r.sub_strand}</div></td>
                        <td className="px-3 py-2">{r.remarks}</td>
                      </tr>
                    ))}
                    {records.length === 0 && (
                      <tr><td colSpan={6} className="px-3 py-4 text-gray-500">No lessons recorded for this term.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              {selectedSignoff && (
                <div className="grid md:grid-cols-2 gap-4">
                  <SignatureBlock
                    label="Teacher's signature"
                    signatureUrl={selectedSignoff.teacher_signature}
                    signedAt={selectedSignoff.teacher_signed_at}
                    canSign={false}
                    onSign={() => {}}
                  />
                  <SignatureBlock
                    label="Head Teacher's signature"
                    signatureUrl={selectedSignoff.headteacher_signature}
                    signedAt={selectedSignoff.headteacher_signed_at}
                    canSign={true}
                    onSign={signAsHeadteacher}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
