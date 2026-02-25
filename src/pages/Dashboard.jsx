import React, { useState, useEffect } from 'react';
import { MapPin, Battery, Wifi, Activity, PlayCircle, Download, Dog, AlertCircle, Smile, Frown, Zap, Brain } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, query, limit, getDocs, orderBy, onSnapshot, doc } from 'firebase/firestore';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { currentUser } = useAuth();
  const [activeDog, setActiveDog] = useState(null);
  const [loadingDog, setLoadingDog] = useState(true);
  
  const [recentClips, setRecentClips] = useState([]);
  
  // --- NEW: State for Live AI Emotion ---
  const [robotStatus, setRobotStatus] = useState({ mood: 'Scanning...', confidence: 0 });

  // 1. FETCH ACTIVE DOG
  useEffect(() => {
    const fetchDog = async () => {
      if (!currentUser) return;
      try {
        const q = query(collection(db, "users", currentUser.uid, "dogs"), limit(1));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          setActiveDog(querySnapshot.docs[0].data());
        }
      } catch (error) {
        console.error("Error fetching dog:", error);
      } finally {
        setLoadingDog(false);
      }
    };
    fetchDog();
  }, [currentUser]);

  // 2. FETCH RECENT CLIPS
  useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, "users", currentUser.uid, "clips"),
      orderBy("timestamp", "desc"),
      limit(5)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const clipList = snapshot.docs.map(doc => ({
        id: doc.id, ...doc.data()
      }));
      setRecentClips(clipList);
    });
    return () => unsubscribe();
  }, [currentUser]);

  // --- 3. NEW: LISTEN TO LIVE AI EMOTION ---
  useEffect(() => {
    if (!currentUser) return;
    const statusRef = doc(db, "users", currentUser.uid, "robot_status", "live");
    
    const unsubscribe = onSnapshot(statusRef, (docSnap) => {
      if (docSnap.exists()) {
        setRobotStatus(docSnap.data());
      }
    });
    return () => unsubscribe();
  }, [currentUser]);

  // Helper to format timestamp
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    return timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Helper for Dynamic Mood Colors & Icons
  const getMoodUI = (mood) => {
    const m = (mood || '').toLowerCase();
    if (m === 'happy' || m === 'playful') return { icon: <Smile size={24} />, color: 'text-amber-500', bg: 'bg-amber-100', border: 'border-amber-200' };
    if (m === 'sad' || m === 'stressed') return { icon: <Frown size={24} />, color: 'text-blue-500', bg: 'bg-blue-100', border: 'border-blue-200' };
    if (m === 'angry' || m === 'alert' || m === 'barking') return { icon: <Zap size={24} />, color: 'text-red-500', bg: 'bg-red-100', border: 'border-red-200' };
    return { icon: <Brain size={24} />, color: 'text-emerald-600', bg: 'bg-emerald-100', border: 'border-emerald-200' }; // Default / Scanning
  };

  const currentMoodUI = getMoodUI(robotStatus.mood);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Control Center</h1>
          <p className="text-slate-500 text-sm flex items-center gap-2">
            Monitoring: 
            {loadingDog ? (
              <span className="animate-pulse bg-slate-200 w-16 h-4 rounded"></span>
            ) : activeDog ? (
              <span className="font-bold text-emerald-600 flex items-center gap-1">
                <Dog size={14} /> {activeDog.name}
              </span>
            ) : (
              <Link to="/profile" className="text-amber-500 hover:underline flex items-center gap-1">
                <AlertCircle size={14} /> No dog selected (Add Profile)
              </Link>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono bg-white px-3 py-1 rounded-full border border-slate-200 shadow-sm">
          <span className={`w-2 h-2 rounded-full animate-pulse ${activeDog ? 'bg-green-500' : 'bg-red-400'}`}></span>
          {activeDog ? 'SYSTEM ONLINE' : 'STANDBY'}
        </div>
      </header>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: Main Visuals */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-black rounded-2xl overflow-hidden shadow-lg relative aspect-video group">
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
               {activeDog ? (
                 <p className="text-slate-500 flex items-center gap-2">
                   <Wifi className="animate-pulse" /> Connecting to {activeDog.name}'s Camera...
                 </p>
               ) : (
                 <p className="text-slate-600 flex items-center gap-2">
                   <AlertCircle /> Please add a dog profile first
                 </p>
               )}
            </div>
            {activeDog && (
              <div className="absolute top-4 left-4 flex gap-2">
                 <span className="bg-red-600/90 text-white text-xs px-2 py-1 rounded font-bold uppercase tracking-wider flex items-center gap-1">
                   <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span> Live
                 </span>
              </div>
            )}
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                <MapPin size={18} className="text-blue-500" /> Real-time Location
              </h3>
            </div>
            <div className="h-48 bg-slate-100 rounded-xl flex items-center justify-center border border-slate-100 relative overflow-hidden">
               <div className="text-slate-400 text-sm">
                 {activeDog ? "Waiting for GPS Signal..." : "Map Disabled"}
               </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Stats & Clips */}
        <div className="space-y-6">
          
          {/* NEW: Live AI Emotion Card */}
          <div className={`p-5 rounded-2xl border ${currentMoodUI.border} bg-white shadow-sm flex items-center gap-4 transition-colors duration-500`}>
             <div className={`w-14 h-14 rounded-full ${currentMoodUI.bg} ${currentMoodUI.color} flex items-center justify-center shrink-0`}>
                {currentMoodUI.icon}
             </div>
             <div>
               <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Live AI Emotion</p>
               <h3 className={`text-xl font-bold ${currentMoodUI.color} capitalize`}>
                 {robotStatus.mood || "Scanning..."}
               </h3>
               {robotStatus.confidence > 0 && (
                 <p className="text-xs text-slate-500 mt-1 font-medium">
                   Confidence: {(robotStatus.confidence * 100).toFixed(0)}%
                 </p>
               )}
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <StatusCard icon={<Battery size={20} />} label="Battery" value={activeDog ? "84%" : "--"} color="text-green-600" bg="bg-green-50" />
            <StatusCard icon={<Activity size={20} />} label="Activity" value={activeDog ? "Resting" : "--"} color="text-blue-600" bg="bg-blue-50" />
          </div>

          {/* Smart Clips Feed */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[380px]">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-slate-700">Recent Clips</h3>
              <Link to="/clips" className="text-xs text-emerald-600 font-medium hover:underline">View All</Link>
            </div>
            
            <div className="overflow-y-auto flex-1 p-2 space-y-2">
              {recentClips.length === 0 ? (
                 <div className="text-center py-8 text-slate-400 text-sm">
                   <p>No events recorded.</p>
                 </div>
              ) : (
                recentClips.map((clip) => (
                  <div key={clip.id} className="group flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-slate-200">
                    <div className="w-16 h-10 bg-slate-800 rounded-lg flex-shrink-0 relative overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <PlayCircle size={16} className="text-white opacity-70" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{clip.title}</p>
                      <p className="text-xs text-slate-500">{formatTime(clip.timestamp)}</p>
                    </div>
                    <button className="p-2 text-slate-400 hover:text-emerald-600"><Download size={16} /></button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatusCard = ({ icon, label, value, color, bg }) => (
  <div className={`p-4 rounded-xl ${bg} border border-transparent`}>
    <div className={`${color} mb-2`}>{icon}</div>
    <p className="text-xs text-slate-500 font-medium">{label}</p>
    <p className={`text-lg font-bold ${color}`}>{value}</p>
  </div>
);

export default Dashboard;