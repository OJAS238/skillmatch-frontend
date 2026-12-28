import { levelInfo } from "../utils/level";
import React, { useState,useEffect } from "react";
import { API_BASE_URL } from "../config";
import {
  LayoutDashboard,
  Network,
  Trophy,
  Award,
  Flame,
  Search,
  Lock,
  Sparkles,
  RefreshCw,
  X,
  Menu,
  Shield,
  Zap,
  Moon,
  Users,
  Bell,
  HelpCircle,
  Settings,
  ChevronRight
} from "lucide-react";

interface LeaderboardProps {
  onNavigate: (tab: string) => void;
  onRestart?: () => void;
  selectedAnswers?: Record<string, string> | null;
  activeTab?: string;
}

interface Standing {
  rank: number;
  name: string;
  role: string;
  xp: number;
  change?: string;
  avatar: string;
  isYou?: boolean;
}

interface UserStats {
  name: string;
  xp: number;
  streak: number;
  rank: string;
  nodesVisited: number;
  focusTime: number;
}

export default function Leaderboard({ onNavigate, onRestart, selectedAnswers, activeTab = "Leaderboard" }: LeaderboardProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // --- 📊 REAL MONGODB USER STATS (for the header chips + Badge Case) ---
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const userId = localStorage.getItem("skillmatch_userId");

  useEffect(() => {
    if (!userId) return;
    async function loadStats() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/user/${userId}`);
        const data = await response.json();
        if (data.success && data.user) {
          setUserStats(data.user);
        }
      } catch (err) {
        console.error("Failed to load user stats:", err);
      }
    }
    loadStats();
  }, [userId]);

  const userLevel = levelInfo(userStats?.xp).level;

  // Read learning style from selectedAnswers or default to "Visual"
  const learningStyle = selectedAnswers?.learning_style || "visual";
  const learningStyleLabel =
    learningStyle === "visual"
      ? "Visual Mapper"
      : learningStyle === "auditory"
      ? "Aural Listener"
      : "Kinesthetic Builder";

  const [standings, setStandings] = useState<Standing[]>([]);
  const [boardStatus, setBoardStatus] = useState<"loading" | "ready" | "error">("loading");
 
  useEffect(() => {
    async function loadLeaderboard() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/leaderboard`);
        const data = await response.json();
        if (data.success && Array.isArray(data.leaderboard) && data.leaderboard.length > 0) {
          const currentUsername = localStorage.getItem("skillmatch_username");
          const mapped: Standing[] = data.leaderboard.map((user: any, idx: number) => ({
            rank: idx + 1,
            name: user.name,
            role: user.learningStyle && user.learningStyle !== "Not Assessed"
              ? user.learningStyle
              : user.rank || "Learner",
            xp: user.xp || 0,
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=6d3bd7&color=fff`,
            isYou: user.name === currentUsername
          }));
          setStandings(mapped);
        }
        setBoardStatus("ready");
      } catch (err) {
        console.error("Failed to load leaderboard:", err);
        setBoardStatus("error");
      }
    }
    loadLeaderboard();
  }, []);

  const filteredStandings = standings.filter((standing) =>
    standing.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    standing.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-gray-200 font-sans antialiased selection:bg-purple-500/30 relative overflow-x-hidden">
      {/* Ambient background glows */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div className="absolute top-1/4 -left-20 w-64 md:w-96 h-64 md:h-96 bg-purple-600/10 blur-[80px] md:blur-[120px] rounded-full"></div>
        <div className="absolute bottom-1/4 -right-20 w-80 md:w-[500px] h-80 md:h-[500px] bg-purple-500/5 blur-[100px] md:blur-[150px] rounded-full"></div>
      </div>

      {/* Top Navigation Bar */}
      <header className="fixed top-0 w-full z-45 bg-[#121212]/50 backdrop-blur-md border-b border-white/5 flex justify-between items-center px-6 py-4.5 md:pl-72 h-16 md:h-20 transition-all">
        <div className="flex items-center gap-4 flex-grow max-w-xl">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden p-2 bg-[#161616] border border-white/10 rounded-xl hover:bg-[#1a1a1a] text-white"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <span className="md:hidden font-display text-lg text-white font-bold tracking-tight">SkillMatch</span>

          {/* Search bar matching Image */}
          <div className="hidden md:flex relative w-64">
            <input
              type="text"
              placeholder="Search skills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#161616] border border-white/5 rounded-full pl-10 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 w-full transition-all"
            />
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Top Header stats matching Image */}
        <div className="flex items-center gap-4 pl-4 shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-1 bg-[#161616] rounded-full border border-white/5">
            <Flame className="w-4 h-4 text-orange-500 fill-orange-500/30" />
            <span className="font-display text-xs text-purple-400 font-bold whitespace-nowrap">{userStats?.streak ?? 0}</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 bg-[#161616] rounded-full border border-white/5">
            <Award className="w-4 h-4 text-yellow-500" />
            <span className="font-display text-xs text-purple-400 font-bold whitespace-nowrap">Lv. {userLevel}</span>
          </div>

          <button
            onClick={() => onNavigate("Profile")}
            className="w-9 h-9 rounded-full border-2 border-purple-500/30 overflow-hidden bg-[#1a1a1a] transition-all hover:scale-110 cursor-pointer flex items-center justify-center"
            aria-label="View profile"
          >
            <span className="font-display text-xs font-bold text-purple-300">
              {(userStats?.name || "?").trim().charAt(0).toUpperCase()}
            </span>
          </button>
        </div>
      </header>

      {/* Persistent Left Sidebar Navigation */}
      <div className="flex h-screen overflow-hidden">
        <aside
          className={`fixed left-0 top-0 h-full w-64 bg-[#0a0a0a] border-r border-white/10 shadow-2xl z-50 flex flex-col p-6 gap-4 transition-transform duration-300 ease-in-out md:translate-x-0 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        >
          <div className="mb-8 mt-2 flex items-center justify-between">
            <span className="font-display text-2xl text-white font-bold tracking-tight flex items-center gap-3">
              <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center font-bold text-white text-base">S</div>
              SkillMatch
            </span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden p-1.5 hover:bg-white/10 rounded-lg text-gray-400"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-1.5 flex-grow">
            <button
              onClick={() => {
                onNavigate("Dashboard");
                setMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer text-left w-full ${
                activeTab === "Dashboard"
                  ? "bg-purple-600/10 text-purple-400 font-semibold"
                  : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span className="text-sm font-medium">Dashboard</span>
            </button>

            <button
              onClick={() => {
                onNavigate("Skill Tree");
                setMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-left w-full transition-all duration-300 cursor-pointer ${
                activeTab === "Skill Tree"
                  ? "bg-purple-600/15 text-purple-400 border-l-4 border-purple-500 shadow-[0_0_20px_rgba(168,85,247,0.15)] font-semibold"
                  : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
              }`}
            >
              <Network className="w-5 h-5" />
              <span className="text-sm font-medium">Skill Tree</span>
            </button>

            {/* Leaderboard active state */}
            <button
              onClick={() => {
                onNavigate("Leaderboard");
                setMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-left w-full transition-all duration-300 cursor-pointer ${
                activeTab === "Leaderboard"
                  ? "bg-purple-600/15 text-purple-400 border-l-4 border-purple-500 shadow-[0_0_20px_rgba(168,85,247,0.15)] font-semibold"
                  : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
              }`}
            >
              <Trophy className="w-5 h-5" />
              <span className="text-sm font-medium">Leaderboard</span>
            </button>

            <button
              onClick={() => {
                onNavigate("Badges");
                setMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer text-left w-full ${
                activeTab === "Badges"
                  ? "bg-purple-600/10 text-purple-400 font-semibold"
                  : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
              }`}
            >
              <Award className="w-5 h-5" />
              <span className="text-sm font-medium">Badges</span>
            </button>
          </nav>

          {/* Retake assessment */}
          <div className="mt-auto p-5 rounded-2xl bg-[#121212] border border-white/5">
            {onRestart && (
              <button
                onClick={onRestart}
                className="w-full mb-2 py-2 border border-white/5 hover:bg-white/5 text-gray-400 font-display text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retake Assessment
              </button>
            )}
          </div>
        </aside>

        {/* Main Panel Content container */}
        <main className="flex-1 md:ml-64 h-full overflow-y-auto pt-20 pb-12 relative scroll-smooth">
          <div className="max-w-5xl mx-auto py-10 px-6">
            
            {/* Top Grid Area with standouts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Leaderboard standing area */}
              <div className="lg:col-span-3 space-y-6">
                
                {/* Header Row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-purple-600/10 rounded-2xl border border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.15)] text-purple-400">
                      <Trophy className="w-6 h-6 fill-purple-400/20" />
                    </div>
                    <div>
                      <h2 className="font-display text-xl md:text-3xl font-extrabold text-white">
                        Leaderboard
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">Learners ranked by total XP</p>
                    </div>
                  </div>
                </div>

                {/* Standing List Row Rows */}
                <div className="space-y-3.5">
                  {filteredStandings.map((standing) => {
                    const isWinner = standing.rank === 1;
                    const isSilver = standing.rank === 2;
                    const isYou = standing.isYou;

                    return (
                      <div
                        key={standing.rank}
                        className={`p-3 md:p-4.5 rounded-2xl bg-[#111111] border transition-all duration-300 flex items-center gap-4 relative overflow-hidden group hover:translate-y-[-2px] ${
                          isYou
                            ? "border-purple-500/30 bg-purple-600/5 shadow-[0_0_20px_rgba(168,85,247,0.06)]"
                            : "border-white/5 hover:bg-[#151515] hover:border-white/10"
                        }`}
                      >
                        {isYou && (
                          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 via-indigo-500/5 to-transparent shimmer opacity-40 pointer-events-none"></div>
                        )}

                        {/* Rank indicator */}
                        <div className="w-8 font-display text-sm md:text-base font-bold text-gray-400 text-center">
                          {standing.rank}
                        </div>

                        {/* Medal status icons */}
                        <div className="flex items-center justify-center w-8 shrink-0">
                          {isWinner ? (
                            <Award className="w-7 h-7 text-yellow-500 fill-yellow-500/20 drop-shadow-[0_0_10px_rgba(234,179,8,0.3)]" />
                          ) : isSilver ? (
                            <Award className="w-7 h-7 text-slate-300 fill-slate-300/20" />
                          ) : standing.rank === 3 ? (
                            <Award className="w-7 h-7 text-orange-400 fill-orange-400/20" />
                          ) : (
                            <div className="w-7 h-7" />
                          )}
                        </div>

                        {/* Avatar Image component */}
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#1a1a1a] border border-white/10 shrink-0">
                          <img
                            className="w-full h-full object-cover"
                            alt={`${standing.name} avatar`}
                            src={standing.avatar}
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        {/* User Identity Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-sm md:text-base font-bold text-white truncate">
                              {standing.name}
                            </h3>
                            {isYou && (
                              <span className="px-2 py-0.5 bg-purple-600 text-white text-[9px] font-black rounded-full uppercase tracking-wider whitespace-nowrap">
                                Promotion Zone
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-500 font-medium uppercase tracking-wider truncate mt-0.5">
                            {standing.role}
                          </p>
                        </div>

                        {/* XP Stats info */}
                        <div className="text-right shrink-0">
                          <div
                            className={`font-mono text-xs md:text-sm font-bold ${
                              isYou ? "text-purple-400 font-extrabold" : "text-gray-300"
                            }`}
                          >
                            {standing.xp.toLocaleString()} XP
                          </div>
                          {standing.change && (
                            <div className="text-[9px] text-purple-400/80 uppercase font-bold tracking-wide mt-0.5">
                              {standing.change}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {filteredStandings.length === 0 && (
                    <div className="p-12 text-center rounded-2xl bg-[#111111] border border-white/5">
                      <p className="text-gray-500 text-sm">
                        {boardStatus === "loading"
                          ? "Loading standings..."
                          : boardStatus === "error"
                            ? "Couldn't load the standings. The server may be waking up, so try again in a few seconds."
                            : standings.length === 0
                              ? "No learners on the board yet."
                              : "No standings matched your search criteria."}
                      </p>
                    </div>
                  )}
                </div>

              </div>

            </div>

          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation menu matching Dashboard */}
      <nav className="fixed bottom-0 left-0 w-full md:hidden bg-[#0a0a0a]/95 backdrop-blur-xl border-t border-white/10 px-6 py-3 flex justify-around items-center z-50 shadow-[0_-4px_24px_rgba(0,0,0,0.4)]">
        <button
          onClick={() => onNavigate("Dashboard")}
          className={`flex flex-col items-center gap-1 cursor-pointer ${
            activeTab === "Dashboard" ? "text-purple-400" : "text-gray-500"
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[9px] uppercase tracking-wider font-semibold">Home</span>
        </button>

        <button
          onClick={() => onNavigate("Skill Tree")}
          className={`flex flex-col items-center gap-1 cursor-pointer ${
            activeTab === "Skill Tree" ? "text-purple-400" : "text-gray-500"
          }`}
        >
          <Network className="w-5 h-5" />
          <span className="text-[9px] uppercase tracking-wider font-semibold">Learn</span>
        </button>

        <button
          onClick={() => onNavigate("Leaderboard")}
          className={`flex flex-col items-center gap-1 cursor-pointer ${
            activeTab === "Leaderboard" ? "text-purple-400" : "text-gray-500"
          }`}
        >
          <Trophy className="w-5 h-5" />
          <span className="text-[9px] uppercase tracking-wider font-semibold">Rank</span>
        </button>
      </nav>

    </div>
  );
}