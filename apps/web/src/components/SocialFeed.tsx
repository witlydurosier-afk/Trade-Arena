import React, { useEffect, useState } from 'react';
import { api } from '@/services/api';
import { useStore } from '@/store/useStore';
import { Flame, Trophy, UserCheck, Heart, Send, PlusCircle } from 'lucide-react';

export const SocialFeed: React.FC = () => {
  const { setSelectedProfileUsername, user, setAuthModalOpen, addToast } = useStore();
  const [feedEvents, setFeedEvents] = useState<any[]>([]);
  const [topTraders, setTopTraders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New post form state
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    loadCommunityData();
  }, []);

  const loadCommunityData = async () => {
    setLoading(true);
    try {
      const [feed, traders] = await Promise.all([
        api.getSocialFeed(),
        api.getGlobalTradersRanking()
      ]);
      setFeedEvents(feed);
      setTopTraders(traders.slice(0, 5));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    if (!postTitle.trim() || !postContent.trim()) return;

    setPublishing(true);
    try {
      await api.createSocialPost({
        title: postTitle,
        content: postContent
      });
      addToast({
        type: 'success',
        title: 'Publication Partagée',
        message: 'Votre message a été diffusé à l\'ensemble de la communauté.'
      });
      setPostTitle('');
      setPostContent('');
      await loadCommunityData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur',
        message: err.message || 'Impossible de publier votre message'
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleLike = async (postId: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    try {
      if (postId.startsWith('transfer-')) return;
      const res = await api.likeSocialPost(postId);
      setFeedEvents((prev) =>
        prev.map((e) => (e.id === postId ? { ...e, likes_count: res.likes_count } : e))
      );
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <span className="px-2.5 py-0.5 bg-slate-900 text-white rounded text-xs font-bold uppercase tracking-wider">
          RÉSEAU SOCIAL DE TRADING
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Fil d'Activité & Communauté</h2>
        <p className="text-slate-500 text-xs sm:text-sm">
          Partagez vos analyses, suivez les victoires de tournois et les transferts d'écuries en direct.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Main Feed (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          {/* Post Creation Box */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm">
            <h3 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-red-600" />
              {user?.role === 'SUPER_ADMIN' || user?.email === 'witlydurosier@gmail.com'
                ? 'Publier une Annonce Officielle (Super Admin)'
                : 'Partager une Analyse ou Pensée avec l\'Arène'}
            </h3>

            {user ? (
              <form onSubmit={handleCreatePost} className="space-y-3">
                <input
                  type="text"
                  placeholder="Titre de la publication (ex: Analyse session Forex, objectif 1.0900...)"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold focus:outline-none focus:border-red-600"
                  required
                />
                <textarea
                  rows={2}
                  placeholder="Écrivez votre message à la communauté..."
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-red-600"
                  required
                />
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pt-1">
                  <span className="text-[10px] text-slate-400">
                    Auteur : <strong className="text-slate-800">{user.username}</strong> ({user.role})
                  </span>
                  <button
                    type="submit"
                    disabled={publishing}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {publishing ? 'Publication...' : 'Publier'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-4 bg-slate-50 rounded-lg text-center text-xs text-slate-500">
                Connectez-vous pour publier un message et échanger avec les autres traders.{' '}
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="text-red-600 font-bold hover:underline ml-1"
                >
                  Se connecter
                </button>
              </div>
            )}
          </div>

          <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider pt-2 flex items-center gap-2">
            <Flame className="w-4 h-4 text-red-600" />
            Flux d'Activité en Direct
          </h3>

          {loading ? (
            <div className="p-12 text-center text-slate-400 text-sm">Chargement du flux...</div>
          ) : feedEvents.length === 0 ? (
            <div className="p-12 bg-white border border-slate-200 rounded-xl text-center text-slate-400 text-sm">
              Aucune activité récente pour le moment. Soyez le premier à publier !
            </div>
          ) : (
            feedEvents.map((evt) => (
              <div
                key={evt.id}
                className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 hover:border-slate-300 transition shadow-sm"
              >
                <div className="flex items-center justify-between mb-3 gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs cursor-pointer hover:bg-red-600 transition flex-shrink-0"
                      onClick={() => setSelectedProfileUsername(evt.user)}
                    >
                      {evt.user.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <span
                        onClick={() => setSelectedProfileUsername(evt.user)}
                        className="font-bold text-sm text-slate-900 hover:text-red-600 cursor-pointer transition truncate block"
                      >
                        {evt.user}
                      </span>
                      <span className="block text-[11px] text-slate-400">{evt.timestamp}</span>
                    </div>
                  </div>

                  <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border flex-shrink-0 ${
                    evt.badge?.includes('ADMIN')
                      ? 'bg-red-600 text-white border-red-700 shadow-sm'
                      : 'bg-red-50 text-red-600 border-red-200'
                  }`}>
                    {evt.badge}
                  </span>
                </div>

                <h4 className="font-bold text-slate-900 text-sm mb-1">{evt.title}</h4>
                <p className="text-xs text-slate-600 mb-4 whitespace-pre-line">{evt.description}</p>

                <div className="flex items-center gap-4 text-slate-500 text-xs border-t border-slate-100 pt-3">
                  <button
                    onClick={() => handleLike(evt.id)}
                    className="flex items-center gap-1.5 hover:text-red-600 transition font-medium"
                  >
                    <Heart className="w-3.5 h-3.5 text-red-500 fill-red-50" />
                    <span>{evt.likes_count || 0} J'aime</span>
                  </button>
                  <button
                    onClick={() => setSelectedProfileUsername(evt.user)}
                    className="flex items-center gap-1.5 hover:text-slate-900 transition font-medium text-slate-400"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Voir Profil</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Sidebar: Top Traders (1 col) */}
        <div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm lg:sticky lg:top-24">
            <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              Élite du Moment (VPR)
            </h3>

            <div className="space-y-3">
              {topTraders.map((t, index) => (
                <div
                  key={t.user_id}
                  onClick={() => setSelectedProfileUsername(t.username)}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 transition cursor-pointer border border-transparent hover:border-slate-100"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 text-center text-xs font-black text-slate-400 flex-shrink-0">
                      {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${t.rank}`}
                    </span>
                    <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs flex-shrink-0">
                      {t.username.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-900 block hover:text-red-600 truncate">
                        {t.username}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium truncate block">
                        {t.team_tag || 'Agent Libre'}
                      </span>
                    </div>
                  </div>

                  <span className="text-xs font-black text-red-600 font-mono flex-shrink-0">
                    {t.vpr_score.toFixed(0)} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
