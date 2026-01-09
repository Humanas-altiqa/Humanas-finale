import React, { useState, useRef, useEffect } from 'react';
import { 
  Shield, Star, User, MessageSquare, Heart, Plus, Navigation, Settings, 
  LogOut, Bell, Send, Camera, LayoutDashboard, X, ChevronLeft, Menu, 
  UserPlus, Gift, History, CheckCircle2, Lock
} from 'lucide-react';

// --- MOTORE FIREBASE (IL TUO DATABASE REALE) ---
import { initializeApp } from "firebase/app";
import { 
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, 
  signOut, onAuthStateChanged, updateProfile 
} from "firebase/auth";
import { 
  getFirestore, collection, addDoc, query, orderBy, onSnapshot, 
  serverTimestamp 
} from "firebase/firestore";

// LE TUE CHIAVI DI CONFIGURAZIONE
const firebaseConfig = {
  apiKey: "AIzaSyB2MY5590gTkmgkVT5tsXY0BM0zEv-KVGE",
  authDomain: "humanas-5b616.firebaseapp.com",
  projectId: "humanas-5b616",
  storageBucket: "humanas-5b616.firebasestorage.app",
  messagingSenderId: "45600389374",
  appId: "1:45600389374:web:f1bfd115f67484fbf68daf"
};

// AVVIO MOTORE
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- AUTO-ATTIVATORE GRAFICA ---
const useTailwind = () => {
  useEffect(() => {
    if (!document.getElementById('tailwind-script')) {
      const script = document.createElement('script');
      script.src = "https://cdn.tailwindcss.com";
      script.id = "tailwind-script";
      script.onload = () => {
        window.tailwind.config = {
          theme: {
            extend: {
              fontFamily: { sans: ['Inter', 'sans-serif'] },
              animation: { 'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite' }
            }
          }
        };
      };
      document.head.appendChild(script);
    }
  }, []);
};

// --- COMPONENTI GRAFICI ---
const LogoMaster = ({ size = 40, className = "" }) => (
  <div style={{ width: size, height: size }} className={`bg-[#0052cc] rounded-2xl flex items-center justify-center p-2 shadow-2xl shrink-0 ${className}`}>
    <svg viewBox="0 0 100 100" fill="none" className="w-full h-full text-white">
       <circle cx="38" cy="22" r="7" fill="currentColor"/>
       <path d="M38 32 Q33 52 38 72" stroke="currentColor" strokeWidth="11" strokeLinecap="round" fill="none" />
       <circle cx="62" cy="22" r="7" fill="currentColor"/>
       <path d="M62 32 Q67 52 62 72" stroke="currentColor" strokeWidth="11" strokeLinecap="round" fill="none" />
       <path d="M35 44 L65 44" stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
    </svg>
  </div>
);

const RankShield = ({ level = 'gold', size = 20 }) => {
  const colors = { gold: '#fbbf24', silver: '#94a3b8', bronze: '#cd7f32' };
  return (
    <div className="relative flex items-center justify-center">
      <Shield fill={colors[level]} stroke="none" size={size} />
      <div className="absolute text-white scale-[0.12] -translate-y-[0.5px]">
         <LogoMaster size={100} />
      </div>
    </div>
  );
};

// --- APP PRINCIPALE ---

export default function App() {
  useTailwind();

  // STATI UTENTE & SISTEMA
  const [user, setUser] = useState(null); // Utente reale loggato
  const [isAdmin, setIsAdmin] = useState(false);
  const [stage, setStage] = useState('landing'); 
  const [view, setView] = useState('home');
  const [posts, setPosts] = useState([]); // Post Reali dal DB
  
  // Dati Moduli
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nome, setNome] = useState('');
  const [cognome, setCognome] = useState('');
  const [inviteCode, setInviteCode] = useState(''); // IL CODICE SEGRETO
  const [inputText, setInputText] = useState(''); // Per scrivere post

  // Stati Grafici
  const [dragPos, setDragPos] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isRobotOk, setIsRobotOk] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [activeAction, setActiveAction] = useState(null); 
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [tempMessage, setTempMessage] = useState(null); // Feedback messaggi

  const sliderRef = useRef(null);
  const phrases = ["Dai valore alla tua umanità", "Qui l'aiuto non è un favore, è onore", "Costruiamo insieme un mondo di dignità"];
  const [activePhrase, setActivePhrase] = useState(0);

  // --- EFFETTI SPECIALI (ASCOLTO DB) ---
  
  // 1. Controlla se l'utente è loggato
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        // LOGICA ADMIN: Se l'email contiene "altiqa", sei Admin.
        if (currentUser.email.includes('altiqa') || currentUser.email.includes('admin')) {
            setIsAdmin(true);
        }
        setStage('main');
      } else {
        setUser(null);
        setStage('landing');
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Scarica i Post in Tempo Reale
  useEffect(() => {
    if (stage === 'main') {
        const q = query(collection(db, "posts"), orderBy("timestamp", "desc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setPosts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        });
        return () => unsubscribe();
    }
  }, [stage]);

  // Rotazione frasi landing
  useEffect(() => {
    if (stage === 'landing') {
      const interval = setInterval(() => { setActivePhrase((prev) => (prev + 1) % phrases.length); }, 4000);
      return () => clearInterval(interval);
    }
  }, [stage]);


  // --- FUNZIONI REALI (MOTORE) ---

  const showFeedback = (msg) => {
    setTempMessage(msg);
    setTimeout(() => setTempMessage(null), 3000);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    // CONTROLLO CODICE SEGRETO
    if (inviteCode !== "redavan2021") {
        alert("CODICE INVITO ERRATO! Accesso negato.");
        return;
    }
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: `${nome} ${cognome}` });
        setStage('robot'); // Passa alla verifica umana dopo aver creato l'account
    } catch (error) {
        alert("Errore registrazione: " + error.message);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
        await signInWithEmailAndPassword(auth, email, password);
        // Il listener authStateChanged farà il resto
    } catch (error) {
        alert("Email o Password errati!");
    }
  };

  const handleLogout = () => {
    signOut(auth);
    setStage('landing');
    setView('home');
    setIsAdmin(false);
  };

  // Funzione Universale per Pubblicare (Post, Aiuti, Soluzioni)
  const handlePublish = async (type) => {
    if (!inputText) return;
    try {
        await addDoc(collection(db, "posts"), {
            text: inputText,
            author: user.displayName || "Utente Humanas",
            email: user.email, // Per riconoscere chi ha scritto
            type: type, // 'help', 'solve', 'gift'
            timestamp: serverTimestamp(),
            onori: 0
        });
        showFeedback("Pubblicato con Successo!");
        setInputText('');
        setActiveAction(null);
        setView('home'); // Torna alla home per vedere il post
    } catch (error) {
        alert("Errore invio: " + error.message);
    }
  };

  const handleDrag = (clientX) => {
    if (!isDragging || isRobotOk || !sliderRef.current) return;
    const slider = sliderRef.current.getBoundingClientRect();
    const handleWidth = 60;
    const maxDrag = slider.width - handleWidth - 16;
    let x = clientX - slider.left - (handleWidth / 2);
    if (x < 0) x = 0; if (x > maxDrag) x = maxDrag;
    setDragPos(x);
    if (x >= maxDrag * 0.96) { setIsRobotOk(true); setIsDragging(false); setDragPos(maxDrag); setTimeout(() => setStage('honor'), 800); }
  };

  const backToHome = () => {
    setView('home');
    setActiveAction(null);
    setShowNotifications(false);
    setShowMenu(false);
    setShowPlusMenu(false);
  };

  // --- INTERFACCE UTENTE ---

  // LOGIN & REGISTRAZIONE
  if (['landing', 'auth', 'register', 'robot', 'honor', 'phone_verify', 'admin_verify'].includes(stage)) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6 text-white font-sans overflow-hidden relative">
        <style>{`.bg-glow { background: radial-gradient(circle at center, rgba(251, 191, 36, 0.15) 0%, rgba(2, 6, 23, 1) 70%); }`}</style>
        <div className="absolute inset-0 bg-glow" />
        
        {stage === 'landing' && (
          <div className="z-10 max-w-md w-full text-center">
             <LogoMaster size={120} className="mx-auto mb-10 shadow-blue-500/20" />
             <h1 className="text-5xl font-black italic uppercase tracking-tighter mb-2 text-white">HUMANAS</h1>
             <p className="text-[10px] font-bold text-[#4da6ff] uppercase tracking-[0.5em] mb-12 opacity-80">Una sola mano non può applaudire</p>
             <div className="h-16 flex items-center justify-center mb-16"><p className="text-lg font-light italic text-white/70">{phrases[activePhrase]}</p></div>
             <div className="flex flex-col gap-4 max-w-[280px] mx-auto">
                <button onClick={() => setStage('auth')} className="w-full py-5 bg-[#0052cc] text-white rounded-2xl font-black uppercase text-xs active:scale-95 transition-transform">Entra</button>
                <button onClick={() => setStage('register')} className="w-full py-5 bg-[#fbbf24] text-slate-900 rounded-2xl font-black uppercase text-xs active:scale-95 transition-transform">Registrati</button>
             </div>
          </div>
        )}
        
        {stage === 'auth' && (
          <div className="z-10 max-w-md w-full bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[3.5rem] p-12 text-center animate-in slide-in-from-bottom-10">
             <LogoMaster size={48} className="mx-auto mb-8" />
             <h2 className="text-2xl font-black italic uppercase tracking-tighter mb-10 text-white">Entra</h2>
             <form onSubmit={handleLogin} className="space-y-4 text-white">
                <input required type="email" placeholder="Email" value={email} onChange={(e)=>setEmail(e.target.value)} className="w-full p-5 bg-white/5 border border-white/10 rounded-2xl text-sm outline-none focus:border-[#0052cc] transition-colors" />
                <input required type="password" placeholder="Password" value={password} onChange={(e)=>setPassword(e.target.value)} className="w-full p-5 bg-white/5 border border-white/10 rounded-2xl text-sm outline-none focus:border-[#0052cc] transition-colors" />
                <button type="submit" className="w-full py-5 bg-[#0052cc] text-white rounded-2xl font-black uppercase text-xs mt-6 active:scale-95 transition-transform">Accedi</button>
             </form>
             <button onClick={()=>setStage('landing')} className="mt-4 text-[10px] uppercase text-slate-400">Indietro</button>
          </div>
        )}

        {stage === 'register' && (
           <div className="z-10 max-w-md w-full bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[3.5rem] p-12 text-center text-white animate-in slide-in-from-bottom-10">
             <LogoMaster size={48} className="mx-auto mb-6" />
             <h2 className="text-2xl font-black italic uppercase tracking-tighter mb-8 text-white text-center">Registrati</h2>
             <form onSubmit={handleRegister} className="space-y-3 text-left">
                <div className="flex gap-3">
                    <input required placeholder="Nome" value={nome} onChange={(e)=>setNome(e.target.value)} className="w-1/2 p-4 bg-white/5 border border-white/10 rounded-xl text-xs outline-none text-white focus:border-[#fbbf24]"/>
                    <input required placeholder="Cognome" value={cognome} onChange={(e)=>setCognome(e.target.value)} className="w-1/2 p-4 bg-white/5 border border-white/10 rounded-xl text-xs outline-none text-white focus:border-[#fbbf24]"/>
                </div>
                <input required type="email" placeholder="Email Privata" value={email} onChange={(e)=>setEmail(e.target.value)} className="w-full p-4 bg-white/5 border border-white/10 rounded-xl text-xs outline-none text-white focus:border-[#fbbf24]"/>
                <input required type="password" placeholder="Scegli Password" value={password} onChange={(e)=>setPassword(e.target.value)} className="w-full p-4 bg-white/5 border border-white/10 rounded-xl text-xs outline-none text-white focus:border-[#fbbf24]"/>
                
                {/* IL LUCCHETTO SEGRETO */}
                <div className="relative">
                    <Lock size={14} className="absolute left-4 top-4 text-[#fbbf24]"/>
                    <input required placeholder="Codice Invito Segreto" value={inviteCode} onChange={(e)=>setInviteCode(e.target.value)} className="w-full p-4 pl-10 bg-white/5 border border-[#fbbf24]/50 rounded-xl text-xs outline-none text-[#fbbf24] placeholder-yellow-500/50 focus:border-[#fbbf24]"/>
                </div>

                <button type="submit" className="w-full py-4 bg-[#fbbf24] text-slate-900 rounded-xl font-black uppercase text-xs mt-4 active:scale-95 transition-transform">Crea Account</button>
             </form>
             <button onClick={()=>setStage('landing')} className="mt-4 text-[10px] uppercase text-slate-400 w-full text-center">Indietro</button>
          </div>
        )}

        {stage === 'robot' && <div className="z-10 max-w-md w-full bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[3.5rem] p-12 text-center"><h3 className="text-2xl font-black italic uppercase tracking-tighter mb-10 text-white">Verifica Umana</h3><div ref={sliderRef} className="relative w-full h-20 bg-white/5 rounded-full flex items-center px-2 touch-none border border-white/10" onMouseMove={(e) => handleDrag(e.clientX)} onTouchMove={(e) => handleDrag(e.touches[0].clientX)}><div onMouseDown={() => setIsDragging(true)} onTouchStart={() => setIsDragging(true)} style={{ transform: `translateX(${dragPos}px)` }} className="absolute z-20 cursor-grab"><LogoMaster size={48} className="bg-white rounded-xl p-1 shadow-lg" /></div></div></div>}
        {stage === 'honor' && <div className="z-10 max-w-md w-full bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[3.5rem] p-12 text-center"><button onClick={() => setStage('phone_verify')} className="w-full py-5 bg-[#0052cc] text-white rounded-2xl font-black uppercase text-xs active:scale-95 transition-transform">Firma ed Entra</button></div>}
        {stage === 'phone_verify' && <div className="z-10 max-w-md w-full bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[3.5rem] p-12 text-center"><button onClick={() => setStage('main')} className="w-full py-4 bg-[#4da6ff] text-white rounded-2xl font-black uppercase text-xs active:scale-95 transition-transform">Accedi</button></div>}
      </div>
    );
  }

  // --- APP CONNESSA ---
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden relative">
      
      {/* HEADER */}
      <header className="sticky top-0 z-[100] bg-white/95 backdrop-blur-xl border-b border-slate-200 px-6 py-4 flex justify-between items-center shadow-sm">
        <div className="flex flex-col cursor-pointer" onClick={backToHome}>
          <div className="flex items-center gap-3"><LogoMaster size={38} /><h1 className="text-xl font-black italic uppercase tracking-tighter text-slate-900 leading-none">Humanas</h1></div>
          <span className="text-[7px] font-bold text-slate-400 uppercase tracking-[0.4em] ml-12 mt-0.5 italic">Onora la tua umanità</span>
        </div>

        <div className="flex items-center gap-4 relative">
          <button onClick={() => {setShowNotifications(!showNotifications); setShowMenu(false);}} className={`p-2 relative transition-colors ${showNotifications ? 'text-[#0052cc]' : 'text-slate-300 hover:text-[#0052cc]'}`}>
            <Bell size={22} />
            <div className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></div>
          </button>
          
          {showNotifications && (
            <div className="absolute top-12 right-0 w-72 bg-white rounded-3xl shadow-2xl border border-slate-100 p-2 z-[200] animate-in slide-in-from-top-2">
               <h4 className="text-[9px] font-black uppercase text-slate-400 p-4 pb-2">Notifiche Live</h4>
               <div className="p-3 text-center text-xs text-slate-500 italic">Nessuna nuova notifica</div>
            </div>
          )}

          <div onClick={() => {setView('profile'); setShowNotifications(false);}} className="flex items-center gap-3 cursor-pointer p-1 pr-4 rounded-full border border-transparent hover:bg-slate-50 transition-all">
            <div className="text-right hidden sm:block">
               <p className="text-[10px] font-black uppercase text-slate-900 leading-none">{user?.displayName ? truncateName(user.displayName) : 'Utente'}</p>
               <p className="text-[8px] font-bold text-[#0052cc] uppercase tracking-widest mt-0.5 italic">{isAdmin ? 'Admin Master' : 'Crystal Member'}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center relative overflow-hidden shrink-0">
               <User size={24} className="text-slate-300 translate-y-1" />
               <div className="absolute -bottom-1 -right-1 scale-75"><RankShield level={isAdmin ? 'gold' : 'silver'} size={20} /></div>
            </div>
          </div>
        </div>
      </header>

      {/* FEEDBACK POPUP */}
      {tempMessage && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[300] bg-slate-900/90 text-white px-8 py-6 rounded-3xl shadow-2xl backdrop-blur-xl flex flex-col items-center animate-in zoom-in fade-in">
             <CheckCircle2 size={40} className="text-[#fbbf24] mb-4"/>
             <p className="font-black uppercase italic tracking-widest text-sm">{tempMessage}</p>
        </div>
      )}

      {/* CONTENUTO CENTRALE */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-8 overflow-y-auto pb-32 no-scrollbar relative">
        
        {/* HOME CON POST REALI */}
        {!activeAction && view === 'home' && (
          <div className="animate-in fade-in duration-500">
             <div className="mb-10 text-center"><h2 className="text-3xl font-black italic uppercase tracking-tighter text-slate-900">Una sola mano non può applaudire</h2></div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* POST DAL DATABASE */}
                {posts.length === 0 ? (
                    <div className="col-span-full text-center text-slate-400 py-10 italic">Nessuna sinergia attiva. Sii il primo!</div>
                ) : (
                    posts.map(post => (
                        <PostCard key={post.id} title={post.text} author={post.author} onori={post.onori} type={post.type} />
                    ))
                )}
             </div>
          </div>
        )}

        {/* MAPPA */}
        {!activeAction && view === 'map' && (
          <div className="h-[calc(100vh-250px)] min-h-[450px] bg-white rounded-[3.5rem] relative overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in duration-500">
             <iframe width="100%" height="100%" frameBorder="0" scrolling="no" marginHeight="0" marginWidth="0" 
               src="https://www.openstreetmap.org/export/embed.html?bbox=10.892028808593752%2C45.394145450259884%2C11.100769042968752%2C45.47466856000109&amp;layer=mapnik"
               style={{ border: 0, opacity: 0.9 }}></iframe>
             <div className="absolute top-8 left-8 p-4 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-xl pointer-events-none">
                <LogoMaster size={24} className="inline mr-2"/> <span className="text-[10px] font-black uppercase italic text-slate-900">Radar Verona Live</span>
             </div>
          </div>
        )}

        {/* MODULI DI PUBBLICAZIONE REALI */}
        {activeAction && (
          <div className="animate-in slide-in-from-bottom-10 max-w-2xl mx-auto py-6">
             <button onClick={() => setActiveAction(null)} className="flex items-center gap-2 mb-8 text-slate-400 hover:text-slate-900 group">
                <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                <span className="text-[10px] font-black uppercase tracking-widest">Torna Indietro</span>
             </button>
             
             <div className="bg-white rounded-[3rem] p-10 border border-slate-200 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#0052cc] to-[#fbbf24]" />
                
                {activeAction === 'ask' && (<div><h2 className="text-2xl font-black italic uppercase text-slate-900 mb-10">Chiedi Aiuto</h2><input value={inputText} onChange={(e)=>setInputText(e.target.value)} placeholder="Cosa ti serve?" className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl outline-none mb-4 focus:border-[#0052cc]" /><button onClick={() => handlePublish('help')} className="w-full py-5 bg-[#0052cc] text-white rounded-2xl font-black uppercase text-xs shadow-xl active:scale-95 transition-transform">Invia Richiesta</button></div>)}
                
                {activeAction === 'solve' && (<div><h2 className="text-2xl font-black italic uppercase text-slate-900 mb-10">Pubblica Soluzione</h2><input value={inputText} onChange={(e)=>setInputText(e.target.value)} placeholder="Titolo della Sinergia" className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl outline-none mb-4 focus:border-[#fbbf24]" /><button onClick={() => handlePublish('solve')} className="w-full py-5 bg-[#fbbf24] text-slate-900 rounded-2xl font-black uppercase text-xs shadow-xl active:scale-95 transition-transform">Pubblica</button></div>)}
                
                {activeAction === 'gift' && (<div><h2 className="text-2xl font-black italic uppercase text-slate-900 mb-10">Seconda Vita</h2><input value={inputText} onChange={(e)=>setInputText(e.target.value)} placeholder="Cosa regali?" className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl outline-none mb-4 focus:border-[#0052cc]" /><button onClick={() => handlePublish('gift')} className="w-full py-5 bg-[#0052cc] text-white rounded-2xl font-black uppercase text-xs shadow-xl active:scale-95 transition-transform">Pubblica Regalo</button></div>)}

                {/* AREA ADMIN */}
                {activeAction === 'admin' && isAdmin && (
                  <div>
                    <h2 className="text-2xl font-black italic uppercase text-slate-900 mb-10">Centro di Comando</h2>
                    <div className="grid grid-cols-1 gap-4">
                       <div className="p-6 bg-slate-900 rounded-3xl text-white flex justify-between items-center cursor-pointer hover:scale-[1.02] transition-transform">
                          <span className="text-[10px] font-black uppercase tracking-widest">Utenti Totali</span>
                          <span className="px-3 py-1 bg-red-500 rounded-full text-[10px]">1</span>
                       </div>
                       <div className="p-6 bg-slate-50 border border-slate-100 rounded-3xl flex justify-between items-center">
                          <span className="text-[10px] font-black uppercase tracking-widest">Database</span>
                          <span className="px-3 py-1 bg-green-500 text-white rounded-full text-[10px]">Connesso</span>
                       </div>
                    </div>
                  </div>
                )}

                {/* IMPOSTAZIONI */}
                {activeAction === 'settings' && (
                  <div>
                    <h2 className="text-2xl font-black italic uppercase text-slate-900 mb-2">Impostazioni</h2>
                    <p className="text-xs text-slate-500 mb-6">{user?.email}</p>
                    <button className="w-full py-5 bg-red-50 text-red-500 rounded-2xl font-black uppercase text-xs active:scale-95 transition-transform" onClick={handleLogout}>Esci dall'Account</button>
                  </div>
                )}
             </div>
          </div>
        )}

        {/* PROFILO REALE */}
        {!activeAction && view === 'profile' && (
          <div className="animate-in slide-in-from-bottom-10 max-w-2xl mx-auto py-10">
             <button onClick={backToHome} className="flex items-center gap-2 mb-8 text-slate-400 hover:text-[#0052cc] group">
                <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                <span className="text-[10px] font-black uppercase tracking-widest">Torna alla Dashboard</span>
             </button>
             <div className="bg-white rounded-[3.5rem] p-12 border border-slate-200 shadow-xl text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-2 bg-[#0052cc]" />
                <div className="w-32 h-32 bg-slate-50 rounded-full mx-auto mb-8 border border-slate-100 flex items-center justify-center relative">
                   <User size={64} className="text-slate-200 translate-y-2" />
                </div>
                <h2 className="text-3xl font-black italic uppercase tracking-tighter text-slate-900 mb-2">{user?.displayName || 'Utente'}</h2>
                <div className="grid grid-cols-2 gap-6 mt-10">
                   <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100"><p className="text-2xl font-black">0</p><p className="text-[8px] font-black uppercase text-slate-400">Onori</p></div>
                   <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100"><p className="text-2xl font-black">Beta</p><p className="text-[8px] font-black uppercase text-slate-400">Rank Shield</p></div>
                </div>
             </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[92%] max-w-sm bg-white/95 backdrop-blur-2xl border border-slate-200 rounded-full p-2 flex justify-around items-center shadow-2xl z-[150]">
        <NavIcon active={view === 'home' && !activeAction} icon={<LayoutDashboard size={22}/>} onClick={backToHome} />
        <NavIcon active={view === 'map' && !activeAction} icon={<Navigation size={22}/>} onClick={() => {setView('map'); setActiveAction(null);}} />
        
        <div className="relative">
          <button onClick={() => setShowPlusMenu(!showPlusMenu)} className={`p-5 rounded-full -translate-y-10 shadow-2xl text-white transition-all active:scale-95 ${showPlusMenu ? 'bg-red-500 rotate-45 scale-90' : 'bg-slate-900'}`}>
            <Plus size={30} strokeWidth={3}/>
          </button>
          {showPlusMenu && (
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2 w-56 bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 p-4 flex flex-col gap-2 animate-in slide-in-from-bottom-4">
               <button onClick={() => {setActiveAction('ask'); setShowPlusMenu(false);}} className="flex items-center gap-4 p-4 hover:bg-slate-50 rounded-2xl transition-all text-slate-900 group">
                  <Shield size={16} className="text-slate-300 group-hover:text-[#0052cc]"/><span className="text-[9px] font-black uppercase tracking-widest italic">Chiedi Aiuto</span>
               </button>
               <button onClick={() => {setActiveAction('solve'); setShowPlusMenu(false);}} className="flex items-center gap-4 p-4 hover:bg-slate-50 rounded-2xl transition-all text-slate-900 group">
                  <Heart size={16} className="text-slate-300 group-hover:text-[#fbbf24]"/><span className="text-[9px] font-black uppercase tracking-widest italic">Pubblica Soluzione</span>
               </button>
               <button onClick={() => {setActiveAction('gift'); setShowPlusMenu(false);}} className="flex items-center gap-4 p-4 hover:bg-slate-50 rounded-2xl transition-all text-slate-900 group">
                  <Gift size={16} className="text-slate-300 group-hover:text-[#0052cc]"/><span className="text-[9px] font-black uppercase tracking-widest italic">Regala</span>
               </button>
            </div>
          )}
        </div>

        <NavIcon active={view === 'dialogs' && !activeAction} icon={<MessageSquare size={22}/>} onClick={() => {setView('dialogs'); setActiveAction(null);}} />
        <NavIcon active={showMenu} icon={<Menu size={22}/>} onClick={() => {setShowMenu(true); setShowNotifications(false);}} />
      </footer>

      {/* TENDINA MENU ÉLITE */}
      {showMenu && (
        <div className="fixed inset-0 z-[200] bg-black/40 backdrop-blur-sm" onClick={() => setShowMenu(false)}>
           <div className="absolute right-4 bottom-28 w-64 bg-white rounded-[3rem] p-8 shadow-2xl animate-in slide-in-from-right-10" onClick={e => e.stopPropagation()}>
              <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-8 italic">Menu Élite</h4>
              <div className="space-y-3">
                 <button onClick={() => {setActiveAction('settings'); setShowMenu(false);}} className="w-full flex items-center gap-4 p-4 rounded-2xl text-slate-500 hover:bg-slate-50 transition-all font-black uppercase text-[9px] tracking-widest italic">
                    <Settings size={18}/> Impostazioni
                 </button>
                 
                 {isAdmin && (
                   <button onClick={() => {setActiveAction('admin'); setShowMenu(false);}} className="w-full flex items-center gap-4 p-4 rounded-2xl bg-[#fbbf24]/10 text-[#fbbf24] border border-[#fbbf24]/30 font-black uppercase text-[9px] tracking-widest italic shadow-lg shadow-yellow-500/5">
                     <Shield size={18}/> Centro di Comando
                   </button>
                 )}
                 
                 <div className="pt-6 mt-4 border-t border-slate-100">
                    <button onClick={handleLogout} className="w-full flex items-center justify-between p-4 text-red-500 font-black uppercase text-[9px] tracking-widest italic">Esci <LogOut size={18}/></button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}

// --- HELPERS ---
function NavIcon({ active, icon, onClick }) {
  return <button onClick={onClick} className={`p-4 rounded-2xl transition-all active:scale-95 ${active ? 'text-[#0052cc] bg-[#0052cc]/5' : 'text-slate-300'}`}>{icon}</button>;
}

function PostCard({ title, author, onori, type }) {
  const isGold = type === 'solve';
  return (
    <div className="bg-white border border-slate-200 rounded-[2.5rem] p-8 shadow-xl relative group active:scale-[0.98] transition-transform">
       <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 shrink-0"><User size={24} className="text-slate-200 translate-y-1"/></div>
          <div><p className="text-[8px] font-black uppercase text-slate-400 tracking-widest italic">Inviato da {author}</p><h3 className={`text-xl font-black italic uppercase tracking-tighter ${isGold ? 'text-[#fbbf24]' : 'text-slate-900'}`}>{title}</h3></div>
       </div>
       <button className="flex items-center gap-2 px-6 py-3 bg-slate-50 rounded-full text-[9px] font-black uppercase text-[#0052cc] tracking-widest transition-all cursor-default"><Star size={14}/> Onora ({onori})</button>
    </div>
  );
}