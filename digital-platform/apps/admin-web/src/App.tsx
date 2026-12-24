import React, { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Activity,
  Bot,
  Flag,
  LayoutDashboard,
  LogOut,
  Megaphone,
  ScrollText,
  Server,
  ShieldAlert,
  Users,
  UsersRound
} from 'lucide-react';
import { loginAdminWithEmail, loginAdminWithGoogle, logoutAdmin, subscribeAdminAuth } from './services/supabase';
import { AdminApi } from './services/api';

type TabKey = 'dashboard' | 'users' | 'groups' | 'channels' | 'communities' | 'reports' | 'ai' | 'server' | 'audit';

export default function App() {
  // Auto-detect device language & direction (RTL for Arabic, LTR for English)
  const isArabic = (navigator.language || 'en').toLowerCase().startsWith('ar');
  useEffect(() => {
    document.documentElement.lang = isArabic ? 'ar' : 'en';
    document.documentElement.dir = isArabic ? 'rtl' : 'ltr';
  }, [isArabic]);

  // Public guest routes: /call/:code and /event/:code
  const path = window.location.pathname;
  if (path.startsWith('/call/')) {
    return <GuestCallView code={path.replace('/call/', '').split('/')[0]} />;
  }
  if (path.startsWith('/event/')) {
    return <GuestEventView code={path.replace('/event/', '').split('/')[0]} />;
  }

  return <AdminPortal isArabic={isArabic} />;
}

function GuestCallView({ code }: { code: string }) {
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  return (
    <div style={{ maxWidth: 440, margin: '80px auto', padding: 20 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>الانضمام إلى مكالمة ديجيتال</h2>
        <p style={{ color: 'var(--text-muted)' }}>رمز المكالمة: {code}</p>
        <input className="input" placeholder="اكتب اسمك للانضمام كضيف" value={name} onChange={(e) => setName(e.target.value)} />
        <button
          className="btn"
          style={{ width: '100%', marginTop: 12 }}
          onClick={async () => {
            const res = await AdminApi.publicCallJoin(code, name);
            setStatus(
              res.status === 'waiting_for_host'
                ? 'بانتظار موافقة المضيف في غرفة الانتظار (WebRTC P2P)...'
                : `تمت الموافقة للانضمام! غرفة الإشارات WebRTC: ${res.roomId || code}`
            );
          }}
        >
          طلب الانضمام
        </button>
        {status && <p style={{ marginTop: 12, fontWeight: 700 }}>{status}</p>}
      </div>
    </div>
  );
}

function GuestEventView({ code }: { code: string }) {
  const [data, setData] = useState<any>(null);
  const [guestName, setGuestName] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    AdminApi.publicEvent(code).then(setData).catch(() => {});
  }, [code]);
  return (
    <div style={{ maxWidth: 480, margin: '60px auto', padding: 20 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>{data?.event?.title || 'دعوة فعالية ديجيتال'}</h2>
        <p>{data?.event?.description}</p>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{data?.event?.location}</p>
        <input className="input" placeholder="اسمك" value={guestName} onChange={(e) => setGuestName(e.target.value)} />
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          {(['going', 'maybe', 'not_going'] as const).map((r) => (
            <button
              key={r}
              className="btn secondary"
              onClick={async () => {
                await AdminApi.publicEventRsvp(code, guestName || 'ضيف', r);
                setMsg(`تم تسجيل ردك: ${r}`);
                AdminApi.publicEvent(code).then(setData).catch(() => {});
              }}
            >
              {r === 'going' ? 'حاضر' : r === 'maybe' ? 'ربما' : 'غير حاضر'}
            </button>
          ))}
        </div>
        {msg && <p style={{ fontWeight: 700 }}>{msg}</p>}
      </div>
    </div>
  );
}

function AdminPortal({ isArabic }: { isArabic: boolean }) {
  const [session, setSession] = useState<Session | null>(null);
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [communities, setCommunities] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [aiData, setAiData] = useState<any>(null);
  const [flags, setFlags] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    return subscribeAdminAuth(setSession);
  }, []);

  useEffect(() => {
    if (!session) return;
    setError('');
    const load = async () => {
      try {
        if (tab === 'dashboard') setStats(await AdminApi.dashboard());
        if (tab === 'users') setUsers(await AdminApi.users());
        if (tab === 'groups') setGroups(await AdminApi.groups());
        if (tab === 'channels') setChannels(await AdminApi.channels());
        if (tab === 'communities') setCommunities(await AdminApi.communities());
        if (tab === 'reports') setReports(await AdminApi.reports());
        if (tab === 'ai') setAiData(await AdminApi.ai());
        if (tab === 'server') setFlags(await AdminApi.featureFlags());
        if (tab === 'audit') setLogs(await AdminApi.auditLogs());
      } catch (e: any) {
        setError(e.message || 'Access denied (Owner role enforced on backend).');
      }
    };
    load();
  }, [session, tab]);

  if (!session) {
    return (
      <div style={{ maxWidth: 400, margin: '80px auto', padding: 20 }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, color: 'var(--primary)' }}>
            {isArabic ? 'لوحة مالك ديجيتال' : 'Digital Owner Dashboard'}
          </h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13 }}>
            {isArabic
              ? 'الدخول محصور بالحسابات التي تحمل دور Owner على الخادم فقط. لا يمكن الاطلاع على محتوى الرسائل الخاصة.'
              : 'Restricted strictly to server-verified Owner accounts. Private chat content is never exposed.'}
          </p>
          <button className="btn secondary" onClick={() => loginAdminWithGoogle().catch((e) => setError(e.message))}>
            Continue with Google
          </button>
          <input className="input" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn" onClick={() => loginAdminWithEmail(email, password).catch((e) => setError(e.message))}>
            {isArabic ? 'دخول' : 'Sign in'}
          </button>
          {error && <div style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</div>}
        </div>
      </div>
    );
  }

  const navItems: Array<[TabKey, string, React.ReactNode]> = [
    ['dashboard', isArabic ? 'لوحة المؤشرات' : 'Dashboard', <LayoutDashboard size={18} />],
    ['users', isArabic ? 'المستخدمون' : 'Users', <Users size={18} />],
    ['groups', isArabic ? 'المجموعات' : 'Groups', <UsersRound size={18} />],
    ['channels', isArabic ? 'القنوات' : 'Channels', <Megaphone size={18} />],
    ['communities', isArabic ? 'المجتمعات' : 'Communities', <Activity size={18} />],
    ['reports', isArabic ? 'البلاغات' : 'Reports', <ShieldAlert size={18} />],
    ['ai', isArabic ? 'إدارة الذكاء AI' : 'AI Management', <Bot size={18} />],
    ['server', isArabic ? 'الخادم والميزات' : 'Server & Flags', <Server size={18} />],
    ['audit', isArabic ? 'سجل التدقيق' : 'Audit Logs', <ScrollText size={18} />]
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">Digital Admin</div>
        {navItems.map(([key, label, icon]) => (
          <button key={key} className={`nav-btn ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
            {icon} <span>{label}</span>
          </button>
        ))}
        <button className="nav-btn" style={{ marginTop: 'auto', color: 'var(--danger)' }} onClick={() => logoutAdmin()}>
          <LogOut size={18} /> <span>{isArabic ? 'خروج' : 'Sign out'}</span>
        </button>
      </aside>

      <main className="main">
        {error && (
          <div className="card" style={{ borderColor: 'var(--danger)', color: 'var(--danger)', marginBottom: 16 }}>
            {error}
          </div>
        )}

        {tab === 'dashboard' && stats && (
          <div className="grid">
            {[
              ['إجمالي المستخدمين', stats.usersTotal],
              ['النشطون', stats.usersActive],
              ['المتصلون الآن', stats.usersOnline],
              ['جدد (24 ساعة)', stats.usersNew24h],
              ['المحادثات', stats.conversationsCount],
              ['الرسائل', stats.messagesCount],
              ['المجموعات', stats.groupsCount],
              ['المجتمعات', stats.communitiesCount],
              ['القنوات', stats.channelsCount],
              ['المكالمات', stats.callsCount],
              ['البلاغات المفتوحة', stats.openReportsCount],
              ['طلبات AI', stats.aiRequestsTotal],
              ['محرك البيانات', stats.databaseEngine],
              ['التخزين (KB)', Math.round((stats.storageBytes || 0) / 1024)]
            ].map(([label, val]) => (
              <div className="card" key={String(label)}>
                <div className="stat-label">{label}</div>
                <div className="stat-value">{String(val)}</div>
              </div>
            ))}
          </div>
        )}

        {tab === 'users' && (
          <div className="card">
            <h3>المستخدمون</h3>
            <table>
              <thead>
                <tr><th>الاسم</th><th>البريد</th><th>الدور</th><th>الحالة</th><th>إجراء</th></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.displayName} (@{u.username})</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>{u.status}</td>
                    <td>
                      <button
                        className={`btn ${u.status === 'banned' ? 'secondary' : 'danger'}`}
                        onClick={async () => {
                          await AdminApi.setUserStatus(u.id, u.status === 'banned' ? 'active' : 'banned', 'Owner action');
                          setUsers(await AdminApi.users());
                        }}
                      >
                        {u.status === 'banned' ? 'إلغاء الحظر' : 'حظر'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'groups' && (
          <div className="card">
            <h3>المجموعات</h3>
            <table>
              <thead><tr><th>الاسم</th><th>الأعضاء</th><th>إجراء</th></tr></thead>
              <tbody>
                {groups.map((g) => (
                  <tr key={g.id}>
                    <td>{g.name}</td>
                    <td>{g.memberCount}</td>
                    <td>
                      <button
                        className="btn danger"
                        onClick={async () => {
                          await AdminApi.deleteGroup(g.id, 'Policy violation');
                          setGroups(await AdminApi.groups());
                        }}
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'channels' && (
          <div className="card">
            <h3>القنوات</h3>
            <table>
              <thead><tr><th>القناة</th><th>المتابعون</th><th>التوثيق</th><th>إجراء</th></tr></thead>
              <tbody>
                {channels.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name} (@{c.handle})</td>
                    <td>{c.followerCount}</td>
                    <td>{c.isVerified ? 'موثقة' : 'عادية'}</td>
                    <td>
                      <button
                        className="btn secondary"
                        onClick={async () => {
                          await AdminApi.verifyChannel(c.id, !c.isVerified);
                          setChannels(await AdminApi.channels());
                        }}
                      >
                        {c.isVerified ? 'إلغاء التوثيق' : 'توثيق'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'communities' && (
          <div className="card">
            <h3>المجتمعات ({communities.length})</h3>
            {communities.map((c) => (
              <div key={c.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <strong>{c.name}</strong> — {c.description}
              </div>
            ))}
          </div>
        )}

        {tab === 'reports' && (
          <div className="card">
            <h3>البلاغات</h3>
            {reports.map((r) => (
              <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <strong>{r.targetType}</strong>: {r.reason} ({r.status})
                </div>
                {r.status === 'open' && (
                  <button
                    className="btn secondary"
                    onClick={async () => {
                      await AdminApi.resolveReport(r.id, 'reviewed');
                      setReports(await AdminApi.reports());
                    }}
                  >
                    إغلاق البلاغ
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'ai' && aiData && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 540 }}>
            <h3 style={{ margin: 0 }}>إدارة الذكاء الاصطناعي (دون تحديث APK)</h3>
            <label>المزود النشط</label>
            <select
              value={aiData.config.provider}
              onChange={async (e) => {
                await AdminApi.updateAi({ activeAiProvider: e.target.value });
                setAiData(await AdminApi.ai());
              }}
            >
              <option value="gemini">Google Gemini API</option>
              <option value="meta_llama">Meta / Llama Models API</option>
              <option value="custom_openai">Custom OpenAI-Compatible</option>
            </select>
            <button
              className={`btn ${aiData.config.enabled ? 'danger' : ''}`}
              onClick={async () => {
                await AdminApi.updateAi({ aiEnabled: !aiData.config.enabled });
                setAiData(await AdminApi.ai());
              }}
            >
              {aiData.config.enabled ? 'تعطيل المساعد الذكي' : 'تفعيل المساعد الذكي'}
            </button>
            <div className="stat-label">إجمالي طلبات AI: {aiData.requestsTotal}</div>
          </div>
        )}

        {tab === 'server' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button className="btn" onClick={() => AdminApi.backupDb().then(() => alert('تم إنشاء نسخة احتياطية JSON بنجاح'))}>
                إنشاء نسخة احتياطية لقاعدة JSON
              </button>
              <button className="btn danger" onClick={() => AdminApi.setMaintenance(true)}>
                تفعيل وضع الصيانة
              </button>
              <button className="btn secondary" onClick={() => AdminApi.setMaintenance(false)}>
                إلغاء وضع الصيانة
              </button>
            </div>
            <div className="card">
              <h3><Flag size={16} /> أعلام الميزات (Feature Flags — Remote Config)</h3>
              <div className="grid">
                {flags.map((f) => (
                  <button
                    key={f.key}
                    className={`btn ${f.enabled ? '' : 'secondary'}`}
                    onClick={async () => {
                      await AdminApi.setFlag(f.key, !f.enabled);
                      setFlags(await AdminApi.featureFlags());
                    }}
                  >
                    {f.key}: {f.enabled ? 'ON' : 'OFF'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="card">
            <h3>سجل التدقيق</h3>
            <table>
              <thead><tr><th>الوقت</th><th>العملية</th><th>الهدف</th><th>النتيجة</th></tr></thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td>{new Date(l.timestamp).toLocaleString()}</td>
                    <td>{l.action}</td>
                    <td>{l.targetType}:{l.targetId}</td>
                    <td>{l.outcome}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
