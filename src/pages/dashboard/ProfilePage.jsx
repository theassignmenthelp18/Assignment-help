import { useState } from 'react';
import api from '../../api/index.js';
import { errorMessage } from '../../api/errors.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import usePageTitle from '../../hooks/usePageTitle.js';
import { formatDate } from '../../lib/format.js';
import { Alert, Field, CountryCodeSelect } from '../../components/ui.jsx';

export default function ProfilePage() {
  usePageTitle('Profile');
  const { user, setUser } = useAuth();

  const [profile, setProfile] = useState({ name: user.name || '', countryCode: user.countryCode || '+44', phone: user.phone || '' });
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState(null);

  // Original: users/update
  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileBusy(true);
    setProfileMsg(null);
    try {
      setUser(await api.users.update(profile));
      setProfileMsg({ tone: 'success', text: 'Your details have been saved.' });
    } catch (err) {
      setProfileMsg({ tone: 'error', text: errorMessage(err) });
    } finally {
      setProfileBusy(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    if (pw.newPassword !== pw.confirm) {
      setPwMsg({ tone: 'error', text: 'The two new passwords do not match.' });
      return;
    }
    setPwBusy(true);
    try {
      const res = await api.auth.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      setPwMsg({ tone: 'success', text: res.message });
    } catch (err) {
      setPwMsg({ tone: 'error', text: errorMessage(err) });
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>Profile</h1>
          {user.createdAt && <p className="muted">Member since {formatDate(user.createdAt)}</p>}
        </div>
      </div>

      <form className="dash-card form-narrow" onSubmit={saveProfile}>
        <h2>Your details</h2>
        {profileMsg && <Alert tone={profileMsg.tone}>{profileMsg.text}</Alert>}
        <Field label="Name" htmlFor="p-name">
          <input id="p-name" className="form-control" value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} required autoComplete="name" />
        </Field>
        <Field label="Email" htmlFor="p-email" hint="Contact support to change the email on your account.">
          <input id="p-email" className="form-control" value={user.email || 'Not set'} readOnly />
        </Field>
        <Field label="Mobile number" htmlFor="p-phone">
          <div className="phone-input">
            <CountryCodeSelect value={profile.countryCode} onChange={(v) => setProfile((p) => ({ ...p, countryCode: v }))} />
            <input id="p-phone" type="tel" className="form-control" value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} autoComplete="tel-national" />
          </div>
        </Field>
        <button type="submit" className="btn btn-primary" disabled={profileBusy}>
          {profileBusy ? 'Saving…' : 'Save changes'}
        </button>
      </form>

      <form className="dash-card form-narrow" onSubmit={changePassword}>
        <h2>Change password</h2>
        {pwMsg && <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert>}
        <Field label="Current password" htmlFor="p-current" hint="Leave blank if you signed up with a mobile code and never set one.">
          <input id="p-current" type="password" className="form-control" value={pw.currentPassword} onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))} autoComplete="current-password" />
        </Field>
        <div className="form-row">
          <Field label="New password" htmlFor="p-new" hint="At least 8 characters.">
            <input id="p-new" type="password" className="form-control" value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} required autoComplete="new-password" />
          </Field>
          <Field label="Confirm new password" htmlFor="p-confirm">
            <input id="p-confirm" type="password" className="form-control" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} required autoComplete="new-password" />
          </Field>
        </div>
        <button type="submit" className="btn btn-primary" disabled={pwBusy}>
          {pwBusy ? 'Updating…' : 'Update password'}
        </button>
      </form>
    </>
  );
}
