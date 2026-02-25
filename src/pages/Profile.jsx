import React, { useState, useEffect } from 'react';
import { Camera, Save, Trash2, Plus, Edit2, Dog, Loader2 } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, deleteDoc, updateDoc, doc, onSnapshot, query } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';

const Profile = () => {
  const { currentUser } = useAuth(); // <--- This is the key! We get YOUR specific ID.
  const [dogs, setDogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDog, setSelectedDog] = useState(null); // Null = "Add Mode"
  
  // Form State
  const [formData, setFormData] = useState({
    name: '',
    breed: '',
    age: '',
    notes: '',
    color: 'bg-emerald-100' // Default avatar color
  });

  // --- 1. REAL-TIME DATABASE LISTENER ---
  useEffect(() => {
    if (!currentUser) return;

    // This query says: "Go to the 'users' folder, find MY folder, then look at 'dogs'."
    const q = query(collection(db, "users", currentUser.uid, "dogs"));

    // This listener runs automatically whenever data changes (even from another device!)
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const dogList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setDogs(dogList);
      setLoading(false);
    });

    return () => unsubscribe(); // Cleanup when we leave the page
  }, [currentUser]);

  // --- 2. HANDLE FORM INPUT ---
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // --- 3. SAVE (ADD or UPDATE) ---
  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name) return; // Simple validation

    try {
      if (selectedDog) {
        // UPDATE Existing Dog
        const dogRef = doc(db, "users", currentUser.uid, "dogs", selectedDog.id);
        await updateDoc(dogRef, formData);
      } else {
        // CREATE New Dog
        // We assign a random color for fun if it's new
        const colors = ['bg-red-100', 'bg-blue-100', 'bg-green-100', 'bg-yellow-100', 'bg-purple-100'];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];
        
        await addDoc(collection(db, "users", currentUser.uid, "dogs"), {
          ...formData,
          color: randomColor,
          createdAt: new Date()
        });
      }
      
      // Reset Form
      setFormData({ name: '', breed: '', age: '', notes: '', color: 'bg-emerald-100' });
      setSelectedDog(null);
    } catch (error) {
      console.error("Error saving dog:", error);
      alert("Failed to save profile.");
    }
  };

  // --- 4. DELETE ---
  const handleDelete = async () => {
    if (!selectedDog) return;
    if (!window.confirm(`Are you sure you want to remove ${selectedDog.name}?`)) return;

    try {
      await deleteDoc(doc(db, "users", currentUser.uid, "dogs", selectedDog.id));
      setSelectedDog(null);
      setFormData({ name: '', breed: '', age: '', notes: '', color: 'bg-emerald-100' });
    } catch (error) {
      console.error("Error deleting dog:", error);
    }
  };

  // --- Helper: Load dog into form when clicked ---
  const handleSelectDog = (dog) => {
    setSelectedDog(dog);
    setFormData(dog);
  };

  const handleAddNew = () => {
    setSelectedDog(null);
    setFormData({ name: '', breed: '', age: '', notes: '', color: 'bg-emerald-100' });
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">Pet Profiles</h1>
        <p className="text-slate-500 text-sm">Manage your pack's information.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: The Pack List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-700">My Pack</h2>
            <button 
              onClick={handleAddNew}
              className="text-xs flex items-center gap-1 text-emerald-600 font-medium hover:underline"
            >
              <Plus size={14} /> Add New
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center p-8 text-slate-400">
              <Loader2 className="animate-spin" />
            </div>
          ) : dogs.length === 0 ? (
            <div className="text-center p-8 border border-dashed rounded-2xl text-slate-400 bg-slate-50">
              <p className="text-sm">No dogs found.</p>
              <p className="text-xs">Add your first pup!</p>
            </div>
          ) : (
            dogs.map((dog) => (
              <div 
                key={dog.id} 
                onClick={() => handleSelectDog(dog)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-center gap-4 ${
                  selectedDog?.id === dog.id 
                    ? 'bg-emerald-50 border-emerald-500 shadow-md' 
                    : 'bg-white border-slate-200 hover:border-emerald-300 hover:shadow-sm'
                }`}
              >
                <div className={`w-14 h-14 rounded-full ${dog.color || 'bg-slate-100'} flex items-center justify-center text-slate-500`}>
                  <Dog size={24} />
                </div>
                
                <div className="flex-1">
                  <h3 className="font-bold text-slate-800">{dog.name}</h3>
                  <p className="text-xs text-slate-500">{dog.breed || 'Unknown'} • {dog.age || '?'} years</p>
                </div>
                
                <Edit2 size={16} className="text-slate-300" />
              </div>
            ))
          )}

          {/* Add Button Placeholder */}
          <div 
            onClick={handleAddNew}
            className="p-4 rounded-2xl border border-dashed border-slate-300 flex items-center justify-center gap-2 text-slate-400 cursor-pointer hover:bg-slate-50 hover:text-emerald-600 hover:border-emerald-300 transition-all py-6"
          >
            <Plus size={20} />
            <span className="font-medium text-sm">Register a new dog</span>
          </div>
        </div>

        {/* RIGHT COLUMN: Edit/Add Form */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h2 className="font-bold text-lg text-slate-800">
                {selectedDog ? `Editing ${selectedDog.name}` : 'Register New Dog'}
              </h2>
              {selectedDog && (
                <button 
                  onClick={handleDelete}
                  className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors" 
                  title="Delete Profile"
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
            
            <form onSubmit={handleSave} className="p-6 space-y-6">
              <div className="flex justify-center">
                <div className={`w-32 h-32 rounded-full ${selectedDog?.color || 'bg-slate-100'} border-4 border-white shadow-lg flex items-center justify-center text-slate-400`}>
                  <Dog size={48} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">Name</label>
                  <input 
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    type="text" 
                    required
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                    placeholder="e.g. Buddy" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">Breed</label>
                  <input 
                    name="breed"
                    value={formData.breed}
                    onChange={handleInputChange}
                    type="text" 
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                    placeholder="e.g. Golden Retriever" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">Age (Years)</label>
                  <input 
                    name="age"
                    value={formData.age}
                    onChange={handleInputChange}
                    type="number" 
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                    placeholder="e.g. 3" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">Special Notes</label>
                <textarea 
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  rows="4" 
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                  placeholder="Allergies, behavior triggers, or vet contact info..."
                ></textarea>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button type="button" onClick={handleAddNew} className="px-6 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-medium transition-colors">Cancel</button>
                <button type="submit" className="px-6 py-2 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all flex items-center gap-2">
                  <Save size={18} /> Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;