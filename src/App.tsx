import { useState, useEffect } from "react";
import { API_BASE_URL } from "./config";
import Assessment from "./components/Assessment";
import Dashboard from "./components/Dashboard";
import Leaderboard from "./components/Leaderboard";
import LessonPage from "./components/LessonPage";
import ErrorBoundary from "./components/ErrorBoundary";
import type { PathLesson } from "./types";
import Badges from "./components/Badges";
import Profile from "./components/Profile";
import AuthPage from "./components/AuthPage";
import { getStyleLabel, getGoalLabel, getCommitmentLabel } from "./utils/labels";
import { Sparkles, RefreshCw, CheckCircle2, Award, Zap, BookOpen, Layers } from "lucide-react";

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return !!localStorage.getItem("skillmatch_token") && !!localStorage.getItem("skillmatch_userId");
  });
  const [completedAnswers, setCompletedAnswers] = useState<Record<string, string> | null>(null);
  const [showDashboard, setShowDashboard] = useState(false);
  const [activeTab, setActiveTab] = useState("Skill Tree");
  const [activeLesson, setActiveLesson] = useState<PathLesson | null>(null);
  const [isGeneratingPath, setIsGeneratingPath] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [curriculum, setCurriculum] = useState<any | null>(null);
  const [userName, setUserName] = useState<string>(() => localStorage.getItem("skillmatch_username") || "");
  // True while we check, right after login, whether this user already has a saved path
  const [restoringSession, setRestoringSession] = useState<boolean>(isAuthenticated);

  // On login / page refresh: load the saved user. If they already have a path,
  // skip the assessment and go straight to the dashboard.
  useEffect(() => {
    if (!isAuthenticated) return;
    const userId = localStorage.getItem("skillmatch_userId");
    if (!userId) { setRestoringSession(false); return; }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/user/${userId}`);
        const data = await res.json();
        if (cancelled) return;
        if (data.success && data.user) {
          setUserName(data.user.name);
          localStorage.setItem("skillmatch_username", data.user.name);
          if (data.user.learningPath) {
            setCurriculum(data.user.learningPath);
            // The saved learning style drives labels in Dashboard, Badges, Leaderboard, Profile
            const a = data.user.assessment;
            setCompletedAnswers(
              a
                ? {
                    course_track: a.course_track,
                    level: a.level,
                    primary_goal: a.primary_goal,
                    commitment: a.commitment,
                    learning_style: a.learning_style,
                  }
                : { learning_style: data.user.learningStyle } // users created before the assessment field existed
            );
            setShowDashboard(true);
          }
        }
      } catch (err) {
        console.error("Could not restore session:", err);
      } finally {
        if (!cancelled) setRestoringSession(false);
      }
    })();
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  const handleAssessmentComplete = async (answers: Record<string, string>) => {
    console.log("Assessment completed with answers:", answers);
    setCompletedAnswers(answers);
    setIsGeneratingPath(true);
    setGenerateError(null);
    setCurriculum(null);

    // Send answers to backend to generate personalized curriculum
    try {
      const userId = localStorage.getItem("skillmatch_userId");
      if (!userId) {
        setGenerateError("No logged-in user found. Please sign in again.");
        return;
      }
      const response = await fetch(`${API_BASE_URL}/api/quiz/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The server validates the answers and derives everything else from them
        body: JSON.stringify({ userId, answers })
      });

      const data = await response.json();
      if (data.success) {
        setCurriculum(data.curriculum);
      } else {
        console.error("Failed to generate curriculum:", data.message);
        setGenerateError(data.message || "We couldn't build your path. Please try again.");
      }
    } catch (err) {
      console.error("Error generating curriculum:", err);
      setGenerateError("We couldn't reach the server. Please try again.");
    } finally {
      setIsGeneratingPath(false);
    }
  };

  const handleRestart = () => {
    setCompletedAnswers(null);
    setShowDashboard(false);
    setActiveTab("Skill Tree");
    setActiveLesson(null);
    setGenerateError(null);
    setCurriculum(null);
  };

  const handleSignOut = () => {
    localStorage.removeItem("skillmatch_token");
    localStorage.removeItem("skillmatch_userId");
    localStorage.removeItem("skillmatch_username");
    localStorage.removeItem("skillmatch_useremail");
    setUserName("");
    setIsAuthenticated(false);
    handleRestart();
  };

  if (!isAuthenticated) {
    return (
      <AuthPage 
        onAuthSuccess={({ name, email }) => {
          if (name) { localStorage.setItem("skillmatch_username", name); setUserName(name); }
          if (email) localStorage.setItem("skillmatch_useremail", email);
          setRestoringSession(true);
          setIsAuthenticated(true);
        }} 
      />
    );
  }

  if (restoringSession) {
    return (
      <div className="bg-[#0f0f0f] min-h-screen flex items-center justify-center text-gray-400 font-sans">
        <RefreshCw className="w-5 h-5 animate-spin mr-3" />
        Loading your progress...
      </div>
    );
  }

  const milestones: { title: string; description: string }[] = Array.isArray(curriculum?.milestones)
    ? curriculum.milestones
    : [];

  return (
    <ErrorBoundary>
    <div className="bg-[#0f0f0f] min-h-screen text-gray-200 font-sans">
      {!completedAnswers ? (
        <Assessment onComplete={handleAssessmentComplete} />
      ) : activeLesson ? (
        <LessonPage lesson={activeLesson} learningStyle={completedAnswers.learning_style} onClose={() => setActiveLesson(null)} />
      ) : showDashboard ? (
        activeTab === "Leaderboard" ? (
          <Leaderboard
            onNavigate={setActiveTab}
            onRestart={handleRestart}
            selectedAnswers={completedAnswers}
            activeTab={activeTab}
          />
        ) : activeTab === "Badges" ? (
          <Badges
            onNavigate={setActiveTab}
            onRestart={handleRestart}
            selectedAnswers={completedAnswers}
            activeTab={activeTab}
          />
        ) : activeTab === "Profile" ? (
          <Profile
            onNavigate={setActiveTab}
            onRestart={handleRestart}
            onSignOut={handleSignOut}
            selectedAnswers={completedAnswers}
            activeTab={activeTab}
          />
        ) : (
          <Dashboard
            onRestart={handleRestart}
            selectedAnswers={completedAnswers}
            activeTab={activeTab}
            onNavigate={setActiveTab}
            onOpenLesson={(lesson) => setActiveLesson(lesson)}
          />
        )
      ) : (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden">
          {/* Ambient decorative glowing blobs */}
          <div className="absolute top-[-20%] left-[-20%] w-[60vw] h-[60vw] bg-[radial-gradient(circle,rgba(168,85,247,0.12)_0%,rgba(0,0,0,0)_70%)] rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-[-20%] right-[-20%] w-[60vw] h-[60vw] bg-[radial-gradient(circle,rgba(168,85,247,0.08)_0%,rgba(0,0,0,0)_70%)] rounded-full blur-3xl pointer-events-none"></div>

          <div className="max-w-3xl w-full bg-[#0a0a0a] border border-white/10 rounded-3xl p-8 shadow-2xl relative text-center">
            
            {/* Animated Glow Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 bg-purple-600/10 rounded-full flex items-center justify-center text-purple-400 border border-purple-500/20 shadow-[0_0_30px_rgba(168,85,247,0.2)]">
                <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
              </div>
            </div>

            <span className="font-display text-[11px] text-purple-400 uppercase tracking-widest font-bold bg-purple-600/10 px-3.5 py-1.5 rounded-full border border-purple-500/20">
              Assessment Complete
            </span>

            <h1 className="font-display text-3xl md:text-5xl text-white font-extrabold tracking-tight mt-4 mb-3">
              Skill Tree Unlocked!
            </h1>
            
            <p className="text-sm text-gray-400 max-w-lg mx-auto mb-8 leading-relaxed">
              {isGeneratingPath ? `Hang tight${userName ? `, ${userName}` : ""}, we're building your personalised learning tree...` : generateError ? "Something went wrong while building your path." : `Congratulations${userName ? ` ${userName}` : ""}, your preferences have been processed! Here is the learning tree we built for you.`}
            </p>

            {/* Genome Summary Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10 text-left">
              <div className="p-4 rounded-2xl bg-[#121212] border border-white/5">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1">Learning Archetype</span>
                <span className="text-white font-display text-sm font-semibold flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-purple-400" />
                  {getStyleLabel(completedAnswers.learning_style)}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#121212] border border-white/5">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1">Target Trajectory</span>
                <span className="text-white font-display text-sm font-semibold flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-purple-400" />
                  {curriculum?.targetTrajectory || getGoalLabel(completedAnswers.primary_goal)}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#121212] border border-white/5">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1">Pacing & Commitment</span>
                <span className="text-white font-display text-sm font-semibold flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-purple-400" />
                  {curriculum?.pacingLabel || getCommitmentLabel(completedAnswers.commitment)}
                </span>
              </div>
            </div>

            {/* Generated Skill Tree Preview */}
            <div className="mb-10 p-6 rounded-2xl bg-[#121212] border border-white/5 text-left">
              <h3 className="text-purple-400 font-display text-xs font-bold uppercase tracking-wider mb-4 flex items-center gap-2">
                <Layers className="w-4 h-4" />
                Custom Learning Path Milestone Preview
              </h3>

              {isGeneratingPath ? (
                <p className="text-xs text-gray-500">Generating milestones...</p>
              ) : generateError ? (
                <p className="text-xs text-red-400">{generateError}</p>
              ) : milestones.length === 0 ? (
                <p className="text-xs text-gray-500">No milestones available yet.</p>
              ) : (
                <div className="relative border-l border-white/10 pl-6 ml-2 space-y-6">
                  {milestones.map((m, i) => (
                    <div key={i} className="relative">
                      <span className="absolute -left-[29px] top-1 w-3.5 h-3.5 rounded-full bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]"></span>
                      <h4 className="text-sm text-white font-bold font-display">{m.title}</h4>
                      <p className="text-xs text-gray-400 mt-0.5">{m.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reset Button */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={handleRestart}
                className="w-full sm:w-auto px-8 py-4 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 font-display text-xs font-bold uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <RefreshCw className="w-4 h-4" />
                Restart Onboarding
              </button>
              
              <button
                onClick={() => setShowDashboard(true)}
                disabled={isGeneratingPath || !!generateError}
                className="w-full sm:w-auto px-10 py-4 bg-purple-600 hover:bg-purple-500 text-white font-display text-xs font-bold uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGeneratingPath ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Generating Your Path...
                  </>
                ) : (
                  <>
                    Enter Your Dashboard
                    <Sparkles className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
    </ErrorBoundary>
  );
}