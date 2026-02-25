import React, { useState, useEffect } from 'react';
import { Play, Download, Search, Filter, Calendar, Clock, Loader2, Video } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, addDoc } from 'firebase/firestore';

const Clips = () => {
  const { currentUser } = useAuth();
  const [clips, setClips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  // --- 1. REAL-TIME DATABASE LISTENER ---
  useEffect(() => {
    if (!currentUser) return;

    // Get clips sorted by newest first
    const q = query(
      collection(db, "users", currentUser.uid, "clips"),
      orderBy("timestamp", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const clipList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setClips(clipList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // --- 2. SIMULATE ROBOT EVENT (For Testing) ---
  const simulateEvent = async () => {
    if (!currentUser) return;
    
    const types = ['bark', 'motion', 'person'];
    const type = types[Math.floor(Math.random() * types.length)];
    const titles = {
      bark: 'Loud Barking Detected',
      motion: 'Movement in Living Room',
      person: 'Person Detected'
    };

    try {
      await addDoc(collection(db, "users", currentUser.uid, "clips"), {
        type: type,
        title: titles[type],
        timestamp: new Date(), // Firestore converts this to Timestamp
        duration: `0:${Math.floor(Math.random() * 50) + 10}`,
        thumbnail: type === 'bark' ? 'bg-slate-800' : 'bg-slate-700'
      });
    } catch (error) {
      console.error("Error simulating event:", error);
    }
  };

  // --- 3. FILTERING ---
  const filteredClips = activeTab === 'all' ? clips : clips.filter(c => c.type === activeTab);

  // Helper to format Firestore Timestamp
  const formatTime = (timestamp) => {
    if (!timestamp) return '--:--';
    const date = timestamp.toDate();
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Today';
    const date = timestamp.toDate();
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Smart Clips Library</h1>
          <p className="text-slate-500 text-sm">Review automatically recorded events.</p>
        </div>
        
        <div className="flex gap-2">
          {/* SIMULATE BUTTON (Remove this when you have the real robot) */}
          <button 
            onClick={simulateEvent}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 shadow-md transition-all text-sm font-medium"
          >
            <Video size={16} /> Simulate Event
          </button>

          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search events..." 
              className="pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-sm w-64"
            />
          </div>
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {['all', 'bark', 'motion', 'person'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-colors ${
              activeTab === tab 
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200' 
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            {tab === 'all' ? 'All Events' : tab}
          </button>
        ))}
      </div>

      {/* Clips Grid */}
      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="animate-spin text-emerald-600" size={32} />
        </div>
      ) : filteredClips.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-200">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
            <Video size={24} />
          </div>
          <h3 className="text-slate-800 font-medium">No clips found</h3>
          <p className="text-slate-500 text-sm mt-1">Events detected by the robot will appear here.</p>
          <button onClick={simulateEvent} className="mt-4 text-emerald-600 hover:underline text-sm font-medium">
            Test by simulating an event
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClips.map((clip) => (
            <div key={clip.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden group hover:shadow-md transition-shadow">
              
              {/* Thumbnail Area */}
              <div className={`h-48 ${clip.thumbnail || 'bg-slate-800'} relative flex items-center justify-center cursor-pointer`}>
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors"></div>
                <button className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center text-emerald-600 shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
                  <Play size={20} fill="currentColor" />
                </button>
                <span className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded font-mono">
                  {clip.duration}
                </span>
              </div>

              {/* Info Area */}
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-slate-800 line-clamp-1">{clip.title}</h3>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Calendar size={12} /> {formatDate(clip.timestamp)}</span>
                      <span className="flex items-center gap-1"><Clock size={12} /> {formatTime(clip.timestamp)}</span>
                    </div>
                  </div>
                  <button className="text-slate-400 hover:text-emerald-600 transition-colors">
                    <Download size={18} />
                  </button>
                </div>
                
                {/* Tags */}
                <div className="flex gap-2 mt-3">
                   <span className={`text-[10px] px-2 py-1 rounded-md font-medium uppercase tracking-wider ${
                     clip.type === 'bark' ? 'bg-red-50 text-red-600' :
                     clip.type === 'motion' ? 'bg-blue-50 text-blue-600' :
                     'bg-purple-50 text-purple-600'
                   }`}>
                     {clip.type}
                   </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Clips;