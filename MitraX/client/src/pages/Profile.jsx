import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useUserStore } from '../store/useUserStore';
import { useFollowStore } from '../store/useFollowStore';
import { ArrowLeft, Camera, Save, X, Loader2, Check, AlertCircle, Calendar, User, AtSign } from 'lucide-react';
import { motion } from 'framer-motion';
import FollowersList from '../components/follow/FollowersList';

const Profile = () => {
  const navigate = useNavigate();
  const { authUser, checkAuth } = useAuthStore();
  const { updateProfile, updatingProfile, checkUsername, isCheckingUsername, usernameAvailable, resetUsernameCheck } = useUserStore();
  const { followRequests, getPendingRequests } = useFollowStore();
  const [showFollowers, setShowFollowers] = useState(false);

  useEffect(() => {
    getPendingRequests();
  }, []);

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [username, setUsername] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [usernameDirty, setUsernameDirty] = useState(false);
  const fileInputRef = useRef(null);
  const usernameTimerRef = useRef(null);

  useEffect(() => {
    if (authUser) {
      setName(authUser.name || '');
      setBio(authUser.bio || '');
      setUsername(authUser.username || '');
    }
  }, [authUser]);

  useEffect(() => {
    if (usernameDirty && username.length >= 3 && username !== authUser?.username) {
      if (usernameTimerRef.current) clearTimeout(usernameTimerRef.current);
      usernameTimerRef.current = setTimeout(() => {
        checkUsername(username);
      }, 500);
    } else {
      resetUsernameCheck();
    }
    return () => {
      if (usernameTimerRef.current) clearTimeout(usernameTimerRef.current);
    };
  }, [username, usernameDirty, authUser]);

  const handleAvatarSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    const formData = new FormData();
    if (name.trim() !== authUser.name) formData.append('name', name.trim());
    if (bio !== authUser.bio) formData.append('bio', bio);
    if (username.trim() !== authUser.username) formData.append('username', username.trim());
    if (avatarFile) formData.append('avatar', avatarFile);

    if ([...formData.entries()].length === 0) {
      setIsEditing(false);
      return;
    }

    try {
      await updateProfile(formData);
      await checkAuth();
      setIsEditing(false);
      setAvatarFile(null);
      setAvatarPreview(null);
      setUsernameDirty(false);
    } catch {
    }
  };

  const handleCancel = () => {
    setName(authUser.name || '');
    setBio(authUser.bio || '');
    setUsername(authUser.username || '');
    setAvatarFile(null);
    setAvatarPreview(null);
    setUsernameDirty(false);
    resetUsernameCheck();
    setIsEditing(false);
  };

  const canChangeUsername = () => {
    if (!authUser?.lastUsernameChange) return true;
    const daysSince = (Date.now() - new Date(authUser.lastUsernameChange).getTime()) / (1000 * 60 * 60 * 24);
    return daysSince >= 30;
  };

  const daysUntilUsernameChange = () => {
    if (!authUser?.lastUsernameChange) return 0;
    const nextChange = new Date(authUser.lastUsernameChange).getTime() + 30 * 24 * 60 * 60 * 1000;
    return Math.ceil((nextChange - Date.now()) / (1000 * 60 * 60 * 24));
  };

  const formatMemberSince = (date) => {
    return new Date(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const formatLastSeen = (date) => {
    if (!date) return 'Unknown';
    const now = Date.now();
    const diff = now - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  if (!authUser) return null;

  return (
    <div className="h-full flex flex-col bg-background-primary overflow-hidden">
      <header className="h-16 border-b border-gray-800 bg-background-secondary/50 backdrop-blur-md flex items-center justify-between px-4 sm:px-6 z-10 shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="p-2 text-text-secondary hover:text-text-primary hover:bg-gray-800 rounded-full transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-semibold tracking-tight">Profile</h1>
        </div>
        {!isEditing && (
          <button onClick={() => setIsEditing(true)} className="btn-primary w-auto px-5 py-2 text-sm">
            Edit Profile
          </button>
        )}
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-lg mx-auto p-4 sm:p-8">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="flex flex-col items-center">
              <div className="relative group">
                <div className={`w-28 h-28 rounded-full overflow-hidden border-4 ${isEditing ? 'border-brand-accent/50' : 'border-gray-700'}`}>
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : authUser.avatarUrl ? (
                    <img src={authUser.avatarUrl} alt={authUser.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                      <User size={40} className="text-text-secondary" />
                    </div>
                  )}
                </div>
                {isEditing && (
                  <>
                    <button onClick={() => fileInputRef.current?.click()} className="absolute bottom-0 right-0 w-9 h-9 bg-brand-accent text-brand-dark rounded-full flex items-center justify-center shadow-lg hover:bg-green-400 transition-colors">
                      <Camera size={16} />
                    </button>
                    <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={handleAvatarSelect} className="hidden" />
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 mt-4">
                {authUser.isOnline ? (
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                ) : null}
                <span className={`text-xs font-medium ${authUser.isOnline ? 'text-green-500' : 'text-text-tertiary'}`}>
                  {authUser.isOnline ? 'Online' : `Last seen ${formatLastSeen(authUser.lastSeen)}`}
                </span>
              </div>
            </div>

            {isEditing ? (
              <div className="space-y-5 bg-background-secondary/30 rounded-2xl p-6 border border-gray-800/50">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-text-primary pl-1">Name</label>
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field" placeholder="Your name" maxLength={50} />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-text-primary pl-1">Username</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-tertiary">
                      <AtSign size={16} />
                    </div>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => { setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')); setUsernameDirty(true); }}
                      className="input-field pl-11 pr-10"
                      placeholder="username"
                      maxLength={20}
                      disabled={!canChangeUsername() && username === authUser.username}
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                      {isCheckingUsername && <Loader2 size={16} className="animate-spin text-text-tertiary" />}
                      {!isCheckingUsername && usernameDirty && username.length >= 3 && username !== authUser.username && (
                        usernameAvailable ? <Check size={16} className="text-green-500" /> : <X size={16} className="text-red-500" />
                      )}
                    </div>
                  </div>
                  {!canChangeUsername() && username === authUser.username && (
                    <p className="text-xs text-amber-500 mt-1 flex items-center gap-1">
                      <AlertCircle size={12} />
                      Can change again in {daysUntilUsernameChange()} days
                    </p>
                  )}
                  {usernameDirty && username !== authUser.username && usernameAvailable === false && (
                    <p className="text-xs text-red-500 mt-1">Username is taken</p>
                  )}
                  {usernameDirty && (username.length < 3 || username.length > 20) && (
                    <p className="text-xs text-red-500 mt-1">3-20 characters, letters, numbers, underscores</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium text-text-primary pl-1">Bio</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="input-field resize-none"
                    placeholder="Tell us about yourself..."
                    rows={3}
                    maxLength={150}
                  />
                  <div className={`text-xs text-right ${bio.length > 140 ? 'text-red-500' : 'text-text-tertiary'}`}>
                    {bio.length}/150
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button onClick={handleCancel} className="btn-secondary flex-1 flex items-center justify-center gap-2">
                    <X size={16} /> Cancel
                  </button>
                  <button onClick={handleSave} disabled={updatingProfile} className="btn-primary flex-1 flex items-center justify-center gap-2">
                    {updatingProfile ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    {updatingProfile ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <div>
                  <h2 className="text-2xl font-bold text-text-primary">{authUser.name}</h2>
                  <p className="text-text-secondary">@{authUser.username}</p>
                </div>

                {authUser.bio && (
                  <p className="text-text-secondary text-sm max-w-sm mx-auto leading-relaxed">{authUser.bio}</p>
                )}

                <div className="flex items-center justify-center gap-8 pt-2">
                  <button onClick={() => setShowFollowers(true)} className="text-center hover:opacity-80 transition-opacity group">
                    <p className="text-lg font-bold text-text-primary group-hover:text-brand-accent">{authUser.followersCount || 0}</p>
                    <p className="text-xs text-text-tertiary group-hover:text-text-secondary">Followers</p>
                  </button>
                  <div className="w-px h-10 bg-gray-800" />
                  <button onClick={() => setShowFollowers(true)} className="text-center hover:opacity-80 transition-opacity group">
                    <p className="text-lg font-bold text-text-primary group-hover:text-brand-accent">{authUser.followingCount || 0}</p>
                    <p className="text-xs text-text-tertiary group-hover:text-text-secondary">Following</p>
                  </button>
                </div>
                  {followRequests.length > 0 && (
                  <button onClick={() => navigate('/notifications')} className="inline-flex items-center gap-1.5 mx-auto text-xs text-amber-500 bg-amber-500/10 px-3 py-1.5 rounded-full hover:bg-amber-500/20 transition-colors">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    {followRequests.length} pending request{followRequests.length !== 1 ? 's' : ''}
                  </button>
                )}

                <div className="flex items-center justify-center gap-1.5 text-text-tertiary text-sm pt-2">
                  <Calendar size={14} />
                  <span>Joined {formatMemberSince(authUser.createdAt)}</span>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </main>

      <FollowersList isOpen={showFollowers} onClose={() => setShowFollowers(false)} />
    </div>
  );
};

export default Profile;
