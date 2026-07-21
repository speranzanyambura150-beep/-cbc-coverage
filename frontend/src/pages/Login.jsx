import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../store";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { setTokens, setUser } = useAuth();

  const submit = async (username, pass) => {
    setError("");
    try {
      const { data } = await api.post("/auth/login/", { username, password: pass });
      setTokens(data.access, data.refresh);
      const me = await api.get("/users/me/");
      setUser(me.data);
      navigate("/");
    } catch {
      setError("Invalid credentials");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-sand px-4">
      <div className="w-full max-w-md">
        <h1 className="text-4xl font-serif font-bold text-forest">Welcome back</h1>
        <p className="text-gray-500 mt-1 mb-8">Sign in to your school dashboard.</p>

        <label className="block text-sm font-medium mb-1">Email address</label>
        <input
          className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 mb-4 outline-none"
          placeholder="you@shule.ac.ke"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label className="block text-sm font-medium mb-1">Password</label>
        <div className="relative mb-4">
          <input
            type={show ? "text" : "password"}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>

        {error && <p className="text-brick text-sm mb-3">{error}</p>}

        <button
          onClick={() => submit(email, password)}
          className="w-full bg-forest text-white rounded-xl py-3 font-medium"
        >
          Sign in
        </button>

        <div className="text-center text-xs tracking-widest text-gray-400 my-6">
          QUICK DEMO ACCESS
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={() => submit("grace", "password")}
            className="rounded-xl border border-gray-200 bg-white p-4 text-left"
          >
            <div className="font-bold">Administrator</div>
            <div className="text-gray-500 text-sm">Grace Wanjiru</div>
          </button>
          <button
            onClick={() => submit("Clarence", "password")}
            className="rounded-xl border border-gray-200 bg-white p-4 text-left"
          >
            <div className="font-bold">Teacher</div>
            <div className="text-gray-500 text-sm">Clarence Clarence</div>
          </button>
        </div>
      </div>
    </div>
  );
}