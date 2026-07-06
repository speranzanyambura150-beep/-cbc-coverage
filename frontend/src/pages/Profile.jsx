import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../store";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [me, setMe] = useState(user);
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api.get("/users/me/").then((r) => { setMe(r.data); setUser(r.data); });
  }, []);

  const change = async () => {
    setMsg(null);
    if (form.new_password.length < 8) {
      setMsg({ ok: false, text: "New password must be at least 8 characters." });
      return;
    }
    if (form.new_password !== form.confirm) {
      setMsg({ ok: false, text: "New passwords do not match." });
      return;
    }
    try {
      await api.post("/auth/change-password/", {
        current_password: form.current_password,
        new_password: form.new_password,
      });
      setMsg({ ok: true, text: "Password changed." });
      setForm({ current_password: "", new_password: "", confirm: "" });
    } catch (e) {
      setMsg({ ok: false, text: e.response?.data?.detail || "Could not change password." });
    }
  };

  const fullName = me ? (`${me.first_name || ""} ${me.last_name || ""}`.trim() || me.username) : "";

  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-serif font-bold text-forest">Profile</h1>
      <p className="text-gray-500 mt-1 mb-6">Your account and password.</p>

      <div className="bg-white rounded-2xl p-6 border border-gray-100 mb-6">
        <div className="grid grid-cols-3 gap-y-3 text-sm">
          <span className="text-gray-500">Name</span><span className="col-span-2 font-medium">{fullName}</span>
          <span className="text-gray-500">Username</span><span className="col-span-2">{me?.username}</span>
          <span className="text-gray-500">Email</span><span className="col-span-2">{me?.email || "—"}</span>
          <span className="text-gray-500">Role</span><span className="col-span-2 capitalize">{me?.role}</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-gray-100">
        <h2 className="font-serif text-xl font-bold mb-4">Change password</h2>
        <div className="space-y-3">
          <input type="password" autoComplete="current-password" className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm"
            placeholder="Current password" value={form.current_password}
            onChange={(e) => setForm({ ...form, current_password: e.target.value })} />
          <input type="password" autoComplete="new-password" className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm"
            placeholder="New password (min 8 characters)" value={form.new_password}
            onChange={(e) => setForm({ ...form, new_password: e.target.value })} />
          <input type="password" autoComplete="new-password" className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm"
            placeholder="Confirm new password" value={form.confirm}
            onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          <button onClick={change} className="bg-forest text-white rounded-xl px-5 py-2.5 text-sm">Update password</button>
          {msg && <p className={`text-sm ${msg.ok ? "text-forest" : "text-brick"}`}>{msg.text}</p>}
        </div>
      </div>
    </div>
  );
}
