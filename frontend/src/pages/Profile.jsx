import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HiShieldCheck } from 'react-icons/hi2';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { formatDate, initials } from '../utils/helpers';
import { Spinner } from '../components/States';

const Stat = ({ label, value }) => (
  <div className="rounded-lg bg-neutral-800/60 p-4">
    <p className="text-2xl font-bold">{value}</p>
    <p className="text-sm text-neutral-400">{label}</p>
  </div>
);

const Profile = () => {
  const { user, isAdmin, likedIds, updateProfile, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);

  const onSave = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim() === user.name) return;
    setSaving(true);
    try {
      await updateProfile({ name: name.trim() });
      toast('Profile updated');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="-mx-4 flex flex-col items-center gap-6 bg-gradient-to-b from-sky-900/50 to-transparent px-4 pb-8 pt-8 sm:-mx-6 sm:flex-row sm:items-end sm:px-6">
        <div className="flex h-40 w-40 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-sky-500 text-5xl font-black shadow-2xl sm:h-48 sm:w-48">
          {initials(user?.name)}
        </div>
        <div className="min-w-0 text-center sm:text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-300">Profile</p>
          <h1 className="mt-2 break-words text-4xl font-black sm:text-6xl">{user?.name}</h1>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-neutral-300 sm:justify-start">
            <span>{user?.email}</span>
            {isAdmin && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/20 px-2.5 py-0.5 text-xs font-semibold text-violet-300">
                <HiShieldCheck className="h-4 w-4" /> Admin
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Liked songs" value={likedIds.size} />
        <Stat label="Account type" value={isAdmin ? 'Admin' : 'Listener'} />
        <Stat label="Member since" value={formatDate(user?.createdAt) || '—'} />
      </div>

      <form onSubmit={onSave} className="mt-10 max-w-md space-y-3">
        <h2 className="text-xl font-bold">Edit profile</h2>
        <label htmlFor="name" className="block text-sm text-neutral-300">
          Display name
        </label>
        <input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 py-2.5 outline-none focus:border-violet-400"
        />
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving || !name.trim() || name.trim() === user?.name}
            className="flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-black transition hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
          >
            {saving && <Spinner className="h-4 w-4 border-neutral-300 border-t-black" />}
            Save
          </button>
          <Link to="/liked" className="rounded-full border border-neutral-600 px-5 py-2 text-sm font-semibold hover:border-white">
            View Liked Songs
          </Link>
        </div>
      </form>

      <button
        onClick={() => {
          logout();
          navigate('/login', { replace: true });
        }}
        className="mt-12 text-sm font-semibold text-red-400 hover:text-red-300"
      >
        Sign out
      </button>
    </div>
  );
};

export default Profile;
