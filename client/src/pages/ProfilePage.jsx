import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore.js';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';

const ProfilePage = () => {
  const { authUser, updateProfile } = useAuthStore();
  const [selectedImg, setSelectedImg] = useState(null);
  const [selectedBanner, setSelectedBanner] = useState(null);
  const navigate = useNavigate();
  const [name, setName] = useState(authUser.fullName);
  const [bio, setBio] = useState(authUser.bio);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const updates = { fullName: name, bio };

    if (selectedImg) {
      const render = new FileReader();
      render.readAsDataURL(selectedImg);
      render.onload = async () => {
        updates.profilePic = render.result;
        if (selectedBanner) {
          const bannerRender = new FileReader();
          bannerRender.readAsDataURL(selectedBanner);
          bannerRender.onload = async () => {
            updates.banner = bannerRender.result;
            await updateProfile(updates);
            navigate('/');
          };
        } else {
          await updateProfile(updates);
          navigate('/');
        }
      };
    } else if (selectedBanner) {
      const render = new FileReader();
      render.readAsDataURL(selectedBanner);
      render.onload = async () => {
        updates.banner = render.result;
        await updateProfile(updates);
        navigate('/');
      };
    } else {
      await updateProfile(updates);
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen px-3 py-3 pb-20 md:px-6 md:py-6 md:pb-6 3xl:px-8 3xl:py-8 4xl:px-10 4xl:py-10">
      <div className="mx-auto max-w-4xl 3xl:max-w-5xl 4xl:max-w-6xl">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate('/')} className="ui-button-secondary md:hidden !min-h-10 !rounded-full !px-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="heading-font text-xl font-semibold text-[rgb(var(--text-primary))]">Edit Profile</h1>
        </div>

        <div className="surface-panel-strong rounded-[28px] overflow-hidden">
          <div className="relative h-40 bg-[rgb(var(--surface-2)/0.7)] sm:h-52">
            {(selectedBanner || authUser.banner) && (
              <img
                src={selectedBanner ? URL.createObjectURL(selectedBanner) : authUser.banner}
                alt=""
                className="h-full w-full object-cover"
              />
            )}
            <label
              htmlFor="banner"
              className="absolute bottom-3 right-3 cursor-pointer rounded-full bg-black/30 px-3 py-1.5 text-xs text-white backdrop-blur-md transition-colors hover:bg-black/50"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline mr-1">
                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
              Change cover
            </label>
            <input onChange={(e) => setSelectedBanner(e.target.files[0])} type="file" id="banner" accept="image/*" hidden />
          </div>

          <div className="relative px-6 pb-6 sm:px-8">
            <div className="flex flex-col items-center -mt-14 sm:flex-row sm:items-end sm:gap-5">
              <label htmlFor="avatar" className="cursor-pointer">
                <Avatar
                  src={selectedImg ? URL.createObjectURL(selectedImg) : authUser.profilePic}
                  size="xl"
                  className="ring-4 ring-[rgb(var(--surface-strong))]"
                />
                <input onChange={(e) => setSelectedImg(e.target.files[0])} type="file" id="avatar" accept="image/*" hidden />
              </label>
              <div className="mt-3 text-center sm:mt-0 sm:text-left sm:pb-2">
                <h2 className="heading-font text-2xl font-semibold text-[rgb(var(--text-primary))]">{name}</h2>
                <p className="text-sm text-[rgb(var(--text-secondary))]">{authUser.email}</p>
              </div>
              <div className="mt-3 flex gap-6 sm:ml-auto sm:mt-0">
                <div className="text-center">
                  <p className="heading-font text-lg font-semibold text-[rgb(var(--text-primary))]">{authUser.followersCount || 0}</p>
                  <p className="text-xs text-[rgb(var(--text-muted))]">Followers</p>
                </div>
                <div className="text-center">
                  <p className="heading-font text-lg font-semibold text-[rgb(var(--text-primary))]">{authUser.followingCount || 0}</p>
                  <p className="text-xs text-[rgb(var(--text-muted))]">Following</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="surface-panel-strong mt-4 rounded-[28px] p-5 sm:p-6 space-y-5">
          <div>
            <label className="mb-2 block text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]">Full name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="ui-input" />
          </div>

          <div>
            <label className="mb-2 block text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]">Bio</label>
            <textarea onChange={(e) => setBio(e.target.value)} value={bio} rows={4} className="ui-textarea" placeholder="Write a profile bio..." required />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="submit" variant="primary" size="lg" className="flex-1">
              Save changes
            </Button>
            <Button type="button" variant="secondary" size="lg" onClick={() => navigate('/')} className="flex-1">
              Back to chats
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;
