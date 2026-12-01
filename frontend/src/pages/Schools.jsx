import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../store";

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

const HEADING = "font-serif"; // swap for your display font class if you have one

const INPUT =
  "w-full rounded-xl border border-[#e6e3da] bg-white px-4 py-2.5 text-[15px] text-[#1f2937] " +
  "placeholder:text-gray-400 outline-none focus:border-[#3a5a40] focus:ring-2 focus:ring-[#3a5a40]/20";
const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3a5a40] px-5 py-2.5 text-sm " +
  "font-semibold text-white hover:bg-[#2f4a34] disabled:cursor-not-allowed disabled:opacity-60";
const BTN_OUTLINE =
  "rounded-xl border border-[#3a5a40]/30 px-4 py-2 text-sm font-semibold text-[#3a5a40] hover:bg-[#3a5a40]/10";
const BTN_GHOST = "rounded-xl px-4 py-2 text-sm font-medium text-[#3a5a40] hover:bg-[#3a5a40]/10";
const LABEL = "mb-1.5 block text-sm font-medium text-[#1f2937]";

/** DRF returns either a plain array or a paginated { results, next } object. */
async function fetchAllSchools() {
  const all = [];
  for (let page = 1; page < 50; page += 1) {
    const { data } = await api.get("/schools/", { params: { page } });
    if (Array.isArray(data)) return data;
    all.push(...(data.results || []));
    if (!data.next) break;
  }
  return all;
}

/** Flatten a DRF error response into readable lines. */
function errorLines(err) {
  const data = err?.response?.data;
  if (!data) return ["Could not reach the server. Check your connection and try again."];
  if (typeof data === "string") return ["Something went wrong on the server. Please try again."];
  const lines = [];
  const walk = (value, path) => {
    if (Array.isArray(value)) {
      value.forEach((v) => (typeof v === "string" ? lines.push(label(path, v)) : walk(v, path)));
    } else if (value && typeof value === "object") {
      Object.entries(value).forEach(([k, v]) => walk(v, k === "detail" ? path : [...path, k]));
    } else if (value != null) {
      lines.push(label(path, String(value)));
    }
  };
  const label = (path, msg) => {
    const key = path[path.length - 1];
    if (!key || key === "non_field_errors") return msg;
    const nice = key.replace(/_/g, " ");
    return `${nice.charAt(0).toUpperCase()}${nice.slice(1)}: ${msg}`;
  };
  walk(data, []);
  return lines.length ? lines : ["Something went wrong. Please try again."];
}

function generatePassword() {
  const pick = (chars, n) =>
    Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => chars[x % chars.length]);
  const chars = [
    ...pick("ABCDEFGHJKLMNPQRSTUVWXYZ", 4),
    ...pick("abcdefghijkmnpqrstuvwxyz", 5),
    ...pick("23456789", 3),
  ];
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 4)
    .toUpperCase();

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function Field({ id, label, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

function ErrorBox({ lines }) {
  if (!lines?.length) return null;
  return (
    <div role="alert" className="rounded-xl border border-[#a4302a]/30 bg-[#a4302a]/5 px-4 py-3 text-sm text-[#a4302a]">
      {lines.map((l) => (
        <div key={l}>{l}</div>
      ))}
    </div>
  );
}

function PasswordField({ id, value, onChange, placeholder = "At least 8 characters" }) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex gap-2">
      <input
        id={id}
        type={show ? "text" : "password"}
        className={INPUT}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="new-password"
      />
      <button type="button" className={BTN_OUTLINE} onClick={() => setShow((s) => !s)}>
        {show ? "Hide" : "Show"}
      </button>
      <button
        type="button"
        className={BTN_OUTLINE}
        onClick={() => {
          onChange(generatePassword());
          setShow(true);
        }}
      >
        Generate
      </button>
    </div>
  );
}

function Modal({ title, subtitle, onClose, children, wide }) {
  const panel = useRef(null);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      const all = document.querySelectorAll("[role=dialog]");
      if (all[all.length - 1] === panel.current) onClose(); // only the top-most dialog
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl sm:p-8 ${
          wide ? "sm:max-w-2xl" : "sm:max-w-lg"
        }`}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className={`${HEADING} text-2xl font-bold text-[#3a5a40]`}>{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Shown once after creating an admin / resetting a password, so you can pass the details on. */
function CredentialsDialog({ title, intro, lines, onClose }) {
  const [copied, setCopied] = useState(false);
  const text = lines.map((l) => `${l.label}: ${l.value}`).join("\n");
  return (
    <Modal title={title} subtitle={intro} onClose={onClose}>
      <dl className="space-y-3 rounded-xl bg-[#f4f2ec] p-4 text-sm">
        {lines.map((l) => (
          <div key={l.label} className="flex flex-wrap justify-between gap-x-4">
            <dt className="text-gray-500">{l.label}</dt>
            <dd className="font-mono font-semibold text-[#1f2937] break-all">{l.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-gray-500">
        This password is shown only now. Ask them to change it after their first sign-in.
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          className={BTN_OUTLINE}
          onClick={async () => {
            setCopied(await copyText(text));
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? "Copied" : "Copy details"}
        </button>
        <button type="button" className={BTN_PRIMARY} onClick={onClose}>
          Done
        </button>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Add / edit school                                                   */
/* ------------------------------------------------------------------ */

const EMPTY_ADMIN = { first_name: "", last_name: "", email: "", password: "" };

function AddSchoolModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: "", code: "", county: "", sub_county: "" });
  const [admin, setAdmin] = useState(EMPTY_ADMIN);
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => {
    setErrors([]);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };
  const setA = (k) => (e) => {
    setErrors([]);
    setAdmin((a) => ({ ...a, [k]: e.target.value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const problems = [];
    if (!form.name.trim()) problems.push("School name is required.");
    if (!admin.first_name.trim()) problems.push("The administrator's first name is required.");
    if (!admin.email.trim()) problems.push("The administrator's email is required.");
    if (admin.password.length < 8) problems.push("The password must be at least 8 characters.");
    if (problems.length) return setErrors(problems);

    setSaving(true);
    setErrors([]);
    try {
      const { data } = await api.post("/schools/", { ...form, admin });
      onCreated(data, { email: admin.email.trim().toLowerCase(), password: admin.password });
    } catch (err) {
      setErrors(errorLines(err));
      setSaving(false);
    }
  };

  return (
    <Modal title="Add school" subtitle="Create the school and its administrator in one step." onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-6" noValidate>
        <ErrorBox lines={errors} />

        <section className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">School</h3>
          <Field id="school-name" label="School name">
            <input id="school-name" className={INPUT} value={form.name} onChange={set("name")} placeholder="e.g. Kilima Girls High School" autoFocus />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="school-code" label="Short code" hint="Optional. Made from the name if empty.">
              <input id="school-code" className={INPUT} value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="KGH" maxLength={10} />
            </Field>
            <Field id="school-county" label="County">
              <input id="school-county" className={INPUT} value={form.county} onChange={set("county")} placeholder="Nairobi" />
            </Field>
            <Field id="school-subcounty" label="Sub-county">
              <input id="school-subcounty" className={INPUT} value={form.sub_county} onChange={set("sub_county")} />
            </Field>
          </div>
        </section>

        <section className="space-y-4 border-t border-[#e6e3da] pt-6">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">School administrator</h3>
            <p className="mt-1 text-sm text-gray-500">The headteacher's login. They add the teachers.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="admin-first" label="First name">
              <input id="admin-first" className={INPUT} value={admin.first_name} onChange={setA("first_name")} autoComplete="off" />
            </Field>
            <Field id="admin-last" label="Last name">
              <input id="admin-last" className={INPUT} value={admin.last_name} onChange={setA("last_name")} autoComplete="off" />
            </Field>
          </div>
          <Field id="admin-email" label="Email address" hint="They sign in with this.">
            <input id="admin-email" type="email" className={INPUT} value={admin.email} onChange={setA("email")} placeholder="head@school.ac.ke" autoComplete="off" />
          </Field>
          <Field id="admin-password" label="Temporary password">
            <PasswordField id="admin-password" value={admin.password} onChange={(v) => setAdmin((a) => ({ ...a, password: v }))} />
          </Field>
        </section>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={BTN_GHOST} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY} disabled={saving}>
            {saving ? "Creating…" : "Create school"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AdminRow({ admin, onCredentials }) {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  const reset = async () => {
    if (pw.length < 8) return setErrors(["The password must be at least 8 characters."]);
    setSaving(true);
    setErrors([]);
    try {
      await api.post(`/users/${admin.id}/reset_password/`, { new_password: pw });
      onCredentials({ name: admin.name, email: admin.username, password: pw, reset: true });
      setOpen(false);
      setPw("");
    } catch (err) {
      setErrors(errorLines(err));
    }
    setSaving(false);
  };

  return (
    <li className="rounded-xl border border-[#e6e3da] p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-[#1f2937]">{admin.name}</div>
          <div className="truncate text-xs text-gray-500">{admin.email || admin.username}</div>
        </div>
        <button type="button" className={BTN_GHOST} onClick={() => setOpen((o) => !o)}>
          {open ? "Cancel" : "Reset password"}
        </button>
      </div>
      {open && (
        <div className="mt-3 space-y-3">
          <ErrorBox lines={errors} />
          <PasswordField id={`reset-${admin.id}`} value={pw} onChange={setPw} placeholder="New password" />
          <div className="flex justify-end">
            <button type="button" className={BTN_PRIMARY} disabled={saving} onClick={reset}>
              {saving ? "Saving…" : "Set new password"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function EditSchoolModal({ school, onClose, onChanged, onCredentials }) {
  const [form, setForm] = useState({
    name: school.name,
    code: school.code || "",
    county: school.county || "",
    sub_county: school.sub_county || "",
    is_active: school.is_active,
  });
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [admin, setAdmin] = useState(EMPTY_ADMIN);
  const [adminErrors, setAdminErrors] = useState([]);
  const [adminSaving, setAdminSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setA = (k) => (e) => setAdmin((a) => ({ ...a, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setErrors(["School name is required."]);
    setSaving(true);
    setErrors([]);
    try {
      await api.patch(`/schools/${school.id}/`, form);
      await onChanged();
      onClose();
    } catch (err) {
      setErrors(errorLines(err));
      setSaving(false);
    }
  };

  const addAdmin = async (e) => {
    e.preventDefault();
    const problems = [];
    if (!admin.first_name.trim()) problems.push("First name is required.");
    if (!admin.email.trim()) problems.push("Email is required.");
    if (admin.password.length < 8) problems.push("The password must be at least 8 characters.");
    if (problems.length) return setAdminErrors(problems);
    setAdminSaving(true);
    setAdminErrors([]);
    try {
      const { data } = await api.post(`/schools/${school.id}/admins/`, admin);
      await onChanged();
      onCredentials({ name: data.name, email: data.username, password: admin.password });
      setAdmin(EMPTY_ADMIN);
      setAdding(false);
    } catch (err) {
      setAdminErrors(errorLines(err));
    }
    setAdminSaving(false);
  };

  return (
    <Modal title="Edit school" subtitle={school.name} onClose={onClose} wide>
      <div className="space-y-8">
        <form onSubmit={save} className="space-y-4" noValidate>
          <ErrorBox lines={errors} />
          <Field id="edit-name" label="School name">
            <input id="edit-name" className={INPUT} value={form.name} onChange={set("name")} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="edit-code" label="Short code">
              <input id="edit-code" className={INPUT} value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} maxLength={10} />
            </Field>
            <Field id="edit-county" label="County">
              <input id="edit-county" className={INPUT} value={form.county} onChange={set("county")} />
            </Field>
            <Field id="edit-subcounty" label="Sub-county">
              <input id="edit-subcounty" className={INPUT} value={form.sub_county} onChange={set("sub_county")} />
            </Field>
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#e6e3da] p-3">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 accent-[#3a5a40]"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
            />
            <span>
              <span className="block text-sm font-medium text-[#1f2937]">School is active</span>
              <span className="block text-xs text-gray-500">
                Untick to stop everyone at this school from signing in. Nothing is deleted.
              </span>
            </span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" className={BTN_GHOST} onClick={onClose}>
              Close
            </button>
            <button type="submit" className={BTN_PRIMARY} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>

        <section className="border-t border-[#e6e3da] pt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">School administrators</h3>
            {!adding && (
              <button type="button" className={BTN_OUTLINE} onClick={() => setAdding(true)}>
                Add administrator
              </button>
            )}
          </div>

          {school.admins?.length ? (
            <ul className="space-y-2">
              {school.admins.map((a) => (
                <AdminRow key={a.id} admin={a} onCredentials={onCredentials} />
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-[#e0a82e]/15 px-4 py-3 text-sm text-[#5b4410]">
              This school has no administrator yet. Add one so someone can sign in and add teachers.
            </p>
          )}

          {adding && (
            <form onSubmit={addAdmin} className="mt-4 space-y-4 rounded-xl bg-[#f4f2ec] p-4" noValidate>
              <ErrorBox lines={adminErrors} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="new-admin-first" label="First name">
                  <input id="new-admin-first" className={INPUT} value={admin.first_name} onChange={setA("first_name")} autoComplete="off" />
                </Field>
                <Field id="new-admin-last" label="Last name">
                  <input id="new-admin-last" className={INPUT} value={admin.last_name} onChange={setA("last_name")} autoComplete="off" />
                </Field>
              </div>
              <Field id="new-admin-email" label="Email address">
                <input id="new-admin-email" type="email" className={INPUT} value={admin.email} onChange={setA("email")} autoComplete="off" />
              </Field>
              <Field id="new-admin-password" label="Temporary password">
                <PasswordField id="new-admin-password" value={admin.password} onChange={(v) => setAdmin((a) => ({ ...a, password: v }))} />
              </Field>
              <div className="flex justify-end gap-2">
                <button type="button" className={BTN_GHOST} onClick={() => { setAdding(false); setAdminErrors([]); }}>
                  Cancel
                </button>
                <button type="submit" className={BTN_PRIMARY} disabled={adminSaving}>
                  {adminSaving ? "Adding…" : "Add administrator"}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */

function StatCard({ label, value }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <div className={`${HEADING} text-4xl font-bold text-black`}>{value}</div>
      <div className="mt-2 text-[15px] text-gray-500">{label}</div>
    </div>
  );
}

function SchoolRow({ school, onEdit, onOpen }) {
  const admin = school.admins?.[0];
  const meta = [
    school.county,
    `${school.teachers_count} ${school.teachers_count === 1 ? "teacher" : "teachers"}`,
    `${school.lessons_count} ${school.lessons_count === 1 ? "lesson" : "lessons"}`,
  ].filter(Boolean);

  return (
    <li className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#3a5a40] text-sm font-bold tracking-wide text-white">
          {school.code || initials(school.name)}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`${HEADING} text-lg font-bold leading-snug text-[#1f2937]`}>{school.name}</span>
            {!school.is_active && (
              <span className="rounded-full bg-[#a4302a]/10 px-2.5 py-0.5 text-xs font-semibold text-[#a4302a]">Inactive</span>
            )}
          </div>
          <div className="text-sm text-gray-500">{meta.join(" · ")}</div>
          <div className="text-sm">
            {admin ? (
              <span className="text-gray-500">
                Admin: <span className="font-medium text-[#1f2937]">{admin.name}</span>
                {school.admins.length > 1 && ` +${school.admins.length - 1}`}
              </span>
            ) : (
              <span className="font-medium text-[#8a6410]">No administrator yet</span>
            )}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 gap-2 sm:justify-end">
        <button type="button" className={BTN_GHOST} onClick={() => onEdit(school.id)} aria-label={`Edit ${school.name}`}>
          Edit
        </button>
        <button type="button" className={BTN_OUTLINE} onClick={() => onOpen(school)} aria-label={`Open ${school.name}`}>
          Open
        </button>
      </div>
    </li>
  );
}

export default function Schools() {
  const navigate = useNavigate();
  const openSchool = useAuth((s) => s.openSchool);

  const [schools, setSchools] = useState(null); // null = still loading
  const [loadError, setLoadError] = useState("");
  const [modal, setModal] = useState(null); // { type: "add" } | { type: "edit", id }
  const [credentials, setCredentials] = useState(null);

  const load = useCallback(async () => {
    try {
      setSchools(await fetchAllSchools());
      setLoadError("");
    } catch (err) {
      setLoadError(errorLines(err)[0]);
      setSchools((prev) => prev ?? []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totals = useMemo(() => {
    const list = schools || [];
    const sum = (k) => list.reduce((n, s) => n + (s[k] || 0), 0);
    return {
      schools: list.length,
      admins: sum("admins_count"),
      teachers: sum("teachers_count"),
      lessons: sum("lessons_count"),
    };
  }, [schools]);

  const open = (school) => {
    openSchool(school);
    navigate("/");
  };

  const editing = modal?.type === "edit" ? schools?.find((s) => s.id === modal.id) : null;

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">Platform</div>
          <h1 className={`${HEADING} mt-1 text-4xl font-bold text-[#3a5a40]`}>All schools</h1>
          <p className="mt-2 text-lg text-gray-500">Add schools and assign their administrators.</p>
        </div>
        <button type="button" className={BTN_PRIMARY} onClick={() => setModal({ type: "add" })}>
          <PlusIcon />
          Add school
        </button>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Schools" value={schools ? totals.schools : "–"} />
        <StatCard label="School admins" value={schools ? totals.admins : "–"} />
        <StatCard label="Teachers" value={schools ? totals.teachers : "–"} />
        <StatCard label="Lessons recorded" value={schools ? totals.lessons : "–"} />
      </div>

      {loadError && (
        <div className="mb-4">
          <ErrorBox lines={[loadError]} />
        </div>
      )}

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        {schools === null ? (
          <p className="px-6 py-12 text-center text-gray-500">Loading schools…</p>
        ) : schools.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className={`${HEADING} text-xl font-bold text-[#1f2937]`}>No schools yet</p>
            <p className="mx-auto mt-2 max-w-sm text-gray-500">
              Add your first school and its administrator. The administrator then adds the teachers.
            </p>
            <button type="button" className={`${BTN_PRIMARY} mt-6`} onClick={() => setModal({ type: "add" })}>
              <PlusIcon />
              Add school
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#e6e3da]">
            {schools.map((s) => (
              <SchoolRow key={s.id} school={s} onEdit={(id) => setModal({ type: "edit", id })} onOpen={open} />
            ))}
          </ul>
        )}
      </div>

      {modal?.type === "add" && (
        <AddSchoolModal
          onClose={() => setModal(null)}
          onCreated={async (school, creds) => {
            setModal(null);
            await load();
            setCredentials({ name: school.admins?.[0]?.name, school: school.name, ...creds });
          }}
        />
      )}

      {editing && (
        <EditSchoolModal
          key={editing.id}
          school={editing}
          onClose={() => setModal(null)}
          onChanged={load}
          onCredentials={(c) => setCredentials({ school: editing.name, ...c })}
        />
      )}

      {credentials && (
        <CredentialsDialog
          title={credentials.reset ? "Password updated" : "School created"}
          intro={
            credentials.reset
              ? `Share the new password with ${credentials.name}.`
              : `Share these sign-in details with ${credentials.name || "the administrator"}.`
          }
          lines={[
            credentials.school && { label: "School", value: credentials.school },
            { label: "Sign in with", value: credentials.email },
            { label: "Password", value: credentials.password },
          ].filter(Boolean)}
          onClose={() => setCredentials(null)}
        />
      )}
    </div>
  );
}
