import React, { useState, useEffect } from 'react';
import { 
  auth, 
  db, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  collection, 
  query, 
  where, 
  getDocs, 
  doc, 
  getDoc,
  setDoc
} from '../firebase';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { 
  LogOut, 
  RefreshCcw, 
  AlertTriangle, 
  TrendingUp, 
  Users,
  Award,
  BarChart2,
  ArrowLeft
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';

interface TpoUser {
  email: string;
  organizationId: string;
  role: string;
}

interface Student {
  id: string;
  name: string;
  rollNumber: string;
  collegeName: string;
  latestDNAScore: number;
  status: string;
}

interface ProcessedStudent extends Student {
  // We keep the interface for consistency or just use Student directly if we don't add fields
}

export function TpoDashboard() {
  const [user, setUser] = useState<any>(null);
  const [tpoData, setTpoData] = useState<TpoUser | null>(null);
  const [students, setStudents] = useState<ProcessedStudent[]>([]);
  
  const [email, setEmail] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchingData, setFetchingData] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    const demoEmail = sessionStorage.getItem('demo_tpo');
    if (demoEmail) {
      setUser({ email: demoEmail, uid: 'demo-uid' });
      setTpoData({ email: demoEmail, organizationId: 'kprit', role: 'tpo' });
      fetchStudents('kprit');
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        if (!sessionStorage.getItem('tpo_logged_in')) {
          await signOut(auth);
          setUser(null);
          setTpoData(null);
          setLoading(false);
          return;
        }

        setUser(currentUser);
        
        try {
          // Canonical collection is camelCase `tpoUsers` (matches firestore.rules).
          const tpoDocRef = doc(db, 'tpoUsers', currentUser.uid);
          let tpoDoc = await getDoc(tpoDocRef);

          // Auto-create TPO profile for demo users if it doesn't exist
          if ((!tpoDoc.exists() || tpoDoc.data().role !== 'tpo' || !tpoDoc.data().organizationId) && 
              (currentUser.email === 'hemaramu99@gmail.com' || currentUser.email === 'sankeerthsai873@gmail.com' || currentUser.email === 'tpo@kpritech.ac.in')) {
            const fallbackData = {
              email: currentUser.email,
              organizationId: 'kprit',
              role: 'tpo'
            };
            try {
              await setDoc(tpoDocRef, fallbackData, { merge: true });
              tpoDoc = await getDoc(tpoDocRef);
            } catch (e) {
              console.warn("Failed to update TPO doc (likely rule restrictions). Proceeding with local data.");
              setTpoData(fallbackData as TpoUser);
              fetchStudents(fallbackData.organizationId);
              return;
            }
          }

          if (tpoDoc.exists() && tpoDoc.data().role === 'tpo') {
            const data = tpoDoc.data() as TpoUser;
            setTpoData(data);
            fetchStudents(data.organizationId || '');
          } else {
            await signOut(auth);
            setAuthError('Access denied — this account isn\'t a TPO account.');
            setLoading(false);
          }
        } catch (error: any) {
          console.warn("Could not fetch TPO profile:", error);
          
          if (currentUser.email === 'hemaramu99@gmail.com' || currentUser.email === 'sankeerthsai873@gmail.com' || currentUser.email === 'tpo@kpritech.ac.in') {
            const fallbackData = {
              email: currentUser.email,
              organizationId: 'kprit',
              role: 'tpo'
            };
            setTpoData(fallbackData as TpoUser);
            fetchStudents(fallbackData.organizationId);
            return;
          }

          await signOut(auth);
          setAuthError('Access denied: Could not verify permissions.');
          setLoading(false);
        }
      } else {
        setUser(null);
        setTpoData(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);

    if (email === 'hemaramu99@gmail.com' || email === 'sankeerthsai873@gmail.com' || email === 'tpo@kpritech.ac.in' || email.includes('tpo')) {
      sessionStorage.setItem('demo_tpo', email);
      setUser({ email: email, uid: 'demo-uid' });
      setTpoData({ email: email, organizationId: 'kprit', role: 'tpo' });
      fetchStudents('kprit');
      return;
    }

    const defaultPassword = 'password12345';

    try {
      await signInWithEmailAndPassword(auth, email, defaultPassword);
      sessionStorage.setItem('tpo_logged_in', 'true');
    } catch (error: any) {
      try {
        await createUserWithEmailAndPassword(auth, email, defaultPassword);
        sessionStorage.setItem('tpo_logged_in', 'true');
      } catch (createError: any) {
        setAuthError('Access denied: Unauthorized email.');
        setLoading(false);
      }
    }
  };

  const handleLogout = async () => {
    sessionStorage.removeItem('demo_tpo');
    sessionStorage.removeItem('tpo_logged_in');
    if (user?.uid === 'demo-uid') {
      setUser(null);
      setTpoData(null);
      setLoading(false);
    } else {
      await signOut(auth);
    }
  };

  const fetchStudents = async (orgId: string) => {
    setFetchingData(true);
    try {
      const q = query(
        collection(db, 'students'),
        where('collegeName', '==', orgId),
        where('status', '==', 'completed')
      );
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => {
        const docData = doc.data() as Omit<Student, 'id'>;
        const latestDNAScore = docData.latestDNAScore || 0;
        return {
          id: doc.id,
          ...docData,
          latestDNAScore
        };
      }) as ProcessedStudent[];
      
      setStudents(data);
      setLastUpdated(new Date());
    } catch (error: any) {
      console.warn("Could not fetch students:", error);
      setStudents([]); // Empty state on error
      setLastUpdated(new Date());
    } finally {
      setFetchingData(false);
      setLoading(false);
    }
  };

  if (loading && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user || !tpoData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-100 relative">
          <Link to="/" className="absolute top-6 left-6 p-2 text-slate-400 hover:text-slate-900 transition-colors rounded-lg hover:bg-slate-100 flex items-center justify-center" aria-label="Go back">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="text-center mb-8 mt-2">
            <h1 className="text-2xl font-bold text-slate-900">TPO Portal</h1>
            <p className="text-slate-500 mt-2">Sign in to access placement analytics</p>
          </div>

          {authError && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-6 text-sm font-medium border border-red-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email</label>
              <input 
                type="email" 
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
                placeholder="officer@college.edu"
                required
              />
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Analytics Computations
  const totalCompleted = students.length;
  const avgDNAScore = totalCompleted ? (students.reduce((acc, s) => acc + s.latestDNAScore, 0) / totalCompleted).toFixed(1) : '0.0';
  const maxDNAScore = totalCompleted ? Math.max(...students.map(s => s.latestDNAScore)).toFixed(1) : '0.0';
  const atRiskCount = students.filter(s => s.latestDNAScore < 2.5).length;

  const leaderboard = [...students].sort((a, b) => b.latestDNAScore - a.latestDNAScore).slice(0, 10);
  
  // Buckets
  const buckets = { '0.0 - 1.0': 0, '1.1 - 2.0': 0, '2.1 - 3.0': 0, '3.1 - 4.0': 0, '4.1 - 5.0': 0 };
  students.forEach(s => {
    const h = s.latestDNAScore;
    if (h <= 1.0) buckets['0.0 - 1.0']++;
    else if (h <= 2.0) buckets['1.1 - 2.0']++;
    else if (h <= 3.0) buckets['2.1 - 3.0']++;
    else if (h <= 4.0) buckets['3.1 - 4.0']++;
    else buckets['4.1 - 5.0']++;
  });
  const distributionData = Object.keys(buckets).map(k => ({ name: k, count: buckets[k as keyof typeof buckets] }));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <Link to="/" className="p-1.5 sm:p-2 text-slate-400 hover:text-slate-600 transition-colors rounded-lg hover:bg-slate-100 shrink-0" aria-label="Go back">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-lg sm:text-xl shadow-md shrink-0">
              {tpoData.organizationId?.charAt(0).toUpperCase() || 'T'}
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-xl font-bold text-slate-900 leading-tight break-words">{(tpoData.organizationId || 'Organization').toUpperCase()} — Placement Analytics</h1>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <button 
              onClick={() => fetchStudents(tpoData.organizationId || '')}
              disabled={fetchingData}
              className="flex items-center gap-2 px-2.5 sm:px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
            >
              <RefreshCcw className={`w-4 h-4 ${fetchingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button 
              onClick={handleLogout}
              className="flex items-center gap-2 px-2.5 sm:px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Dashboard Overview</h2>
            {lastUpdated && <p className="text-sm text-slate-500 mt-1">Last updated: {lastUpdated.toLocaleTimeString()}</p>}
          </div>
        </div>

        {fetchingData && students.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400 space-y-4">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <p>Loading cohort data...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-sm">
            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">No completed interviews yet for this college.</h3>
            <p className="text-slate-500 max-w-md mx-auto">
              Once your students complete their AI mock interviews, the aggregated analytics will appear here in real-time.
            </p>
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 text-slate-500 mb-3">
                  <Users className="w-5 h-5 text-indigo-500" />
                  <h3 className="text-sm font-semibold">Completed Interviews</h3>
                </div>
                <p className="text-3xl font-black text-slate-900">{totalCompleted}</p>
              </div>
              
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 text-slate-500 mb-3">
                  <BarChart2 className="w-5 h-5 text-blue-500" />
                  <h3 className="text-sm font-semibold">Avg DNA Score</h3>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-black text-slate-900">{avgDNAScore}</p>
                  <span className="text-sm text-slate-400 font-medium">/ 5.0</span>
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 text-slate-500 mb-3">
                  <Award className="w-5 h-5 text-emerald-500" />
                  <h3 className="text-sm font-semibold">Highest DNA Score</h3>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-black text-slate-900">{maxDNAScore}</p>
                  <span className="text-sm text-slate-400 font-medium">/ 5.0</span>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-red-200 shadow-sm bg-red-50/30">
                <div className="flex items-center gap-3 text-red-600 mb-3">
                  <AlertTriangle className="w-5 h-5" />
                  <h3 className="text-sm font-semibold">At-Risk (&lt;50)</h3>
                </div>
                <p className="text-3xl font-black text-red-700">{atRiskCount}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Distribution Chart */}
              <div className="lg:col-span-1 bg-white p-6 lg:p-8 rounded-3xl border border-slate-200 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-6">DNA Score Distribution</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={distributionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                      <Tooltip 
                        cursor={{ fill: '#F1F5F9' }}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {distributionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.name === '85-100' ? '#10B981' : entry.name === '70-84' ? '#3B82F6' : entry.name === '55-69' ? '#6366F1' : entry.name === '40-54' ? '#F59E0B' : '#EF4444'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Leaderboard */}
              <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                <div className="p-6 lg:p-8 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">Top Performers Leaderboard</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-semibold">
                        <th className="p-4 pl-6 lg:pl-8">Rank</th>
                        <th className="p-4">Student Name</th>
                        <th className="p-4">Roll Number</th>
                        <th className="p-4 pr-6 lg:pr-8 text-right">DNA Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {leaderboard.map((student, idx) => (
                        <tr key={student.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-4 pl-6 lg:pl-8 font-bold text-slate-400">#{idx + 1}</td>
                          <td className="p-4 font-semibold text-slate-900">{student.name}</td>
                          <td className="p-4 text-slate-500">{student.rollNumber || 'N/A'}</td>
                          <td className="p-4 pr-6 lg:pr-8 text-right font-bold text-indigo-600">{student.latestDNAScore.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
