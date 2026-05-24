import { create } from 'zustand';
import { axiosInstance } from '../lib/axios';
import toast from 'react-hot-toast';

export const useFollowStore = create((set) => ({
  searchedUsers: [],
  isSearchingUsers: false,
  followRequests: [],
  followers: [],
  following: [],
  followStatus: {},
  isLoadingFollowers: false,
  isLoadingFollowing: false,
  followersPagination: { page: 1, totalPages: 1 },
  followingPagination: { page: 1, totalPages: 1 },

  searchUsers: async (query) => {
    if (!query || query.trim().length < 1) {
      set({ searchedUsers: [] });
      return;
    }
    set({ isSearchingUsers: true });
    try {
      const res = await axiosInstance.get(`/follow/search?q=${encodeURIComponent(query)}`);
      set({ searchedUsers: res.data });
    } catch {
      // Search is optional; clear stale results on failure.
      set({ searchedUsers: [] });
    } finally {
      set({ isSearchingUsers: false });
    }
  },

  clearSearch: () => {
    set({ searchedUsers: [], isSearchingUsers: false });
  },

  sendFollowRequest: async (userId) => {
    try {
      await axiosInstance.post(`/follow/request/${userId}`);
      set(state => ({
        searchedUsers: state.searchedUsers.map(u =>
          u._id === userId ? { ...u, followStatus: 'pending-sent' } : u
        ),
        followStatus: { ...state.followStatus, [userId]: 'pending-sent' }
      }));
      toast.success('Follow request sent');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send request');
    }
  },

  cancelFollowRequest: async (userId) => {
    try {
      await axiosInstance.delete(`/follow/request/${userId}`);
      set(state => ({
        searchedUsers: state.searchedUsers.map(u =>
          u._id === userId ? { ...u, followStatus: 'none' } : u
        ),
        followStatus: { ...state.followStatus, [userId]: 'none' }
      }));
      toast.success('Follow request cancelled');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel request');
    }
  },

  acceptFollowRequest: async (requestId) => {
    try {
      await axiosInstance.post(`/follow/accept/${requestId}`);
      set(state => {
        const req = state.followRequests.find(r => r._id === requestId);
        const userId = req?.user?._id;
        
        const updatedSearched = userId
          ? state.searchedUsers.map(u => {
              if (u._id === userId) {
                const isFollowing = state.following.some(f => f._id === userId);
                return { ...u, followStatus: isFollowing ? 'mutual' : 'follows-you' };
              }
              return u;
            })
          : state.searchedUsers;

        const nextStatus = userId
          ? (state.following.some(f => f._id === userId) ? 'mutual' : 'follows-you')
          : null;

        return {
          followRequests: state.followRequests.filter(r => r._id !== requestId),
          searchedUsers: updatedSearched,
          followStatus: userId && nextStatus
            ? { ...state.followStatus, [userId]: nextStatus }
            : state.followStatus
        };
      });
      toast.success('Follow request accepted');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to accept request');
    }
  },

  declineFollowRequest: async (requestId) => {
    try {
      await axiosInstance.post(`/follow/decline/${requestId}`);
      set(state => {
        const req = state.followRequests.find(r => r._id === requestId);
        const userId = req?.user?._id;
        
        const updatedSearched = userId
          ? state.searchedUsers.map(u => {
              if (u._id === userId) {
                const isFollowing = state.following.some(f => f._id === userId);
                return { ...u, followStatus: isFollowing ? 'following' : 'none' };
              }
              return u;
            })
          : state.searchedUsers;

        const nextStatus = userId
          ? (state.following.some(f => f._id === userId) ? 'following' : 'none')
          : null;

        return {
          followRequests: state.followRequests.filter(r => r._id !== requestId),
          searchedUsers: updatedSearched,
          followStatus: userId && nextStatus
            ? { ...state.followStatus, [userId]: nextStatus }
            : state.followStatus
        };
      });
      toast.success('Follow request declined');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to decline request');
    }
  },

  removeFollower: async (userId) => {
    try {
      await axiosInstance.delete(`/follow/remove/${userId}`);
      set(state => ({
        followers: state.followers.filter(f => f._id !== userId),
      }));
      toast.success('Follower removed');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to remove follower');
    }
  },

  unfollowUser: async (userId) => {
    try {
      await axiosInstance.delete(`/follow/unfollow/${userId}`);
      set(state => ({
        following: state.following.filter(f => f._id !== userId),
        followStatus: { ...state.followStatus, [userId]: 'none' },
        searchedUsers: state.searchedUsers.map(u =>
          u._id === userId ? { ...u, followStatus: 'none' } : u
        ),
      }));
      toast.success('Unfollowed successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to unfollow');
    }
  },

  getFollowers: async (page = 1) => {
    set({ isLoadingFollowers: true });
    try {
      const res = await axiosInstance.get(`/follow/followers?page=${page}`);
      set(state => ({
        followers: page === 1
          ? res.data.followers
          : [...state.followers, ...res.data.followers],
        followersPagination: res.data.pagination,
        isLoadingFollowers: false,
      }));
    } catch {
      // Keep current follower list if pagination fails.
      set({ isLoadingFollowers: false });
    }
  },

  getFollowing: async (page = 1) => {
    set({ isLoadingFollowing: true });
    try {
      const res = await axiosInstance.get(`/follow/following?page=${page}`);
      set(state => ({
        following: page === 1
          ? res.data.following
          : [...state.following, ...res.data.following],
        followingPagination: res.data.pagination,
        isLoadingFollowing: false,
      }));
    } catch {
      // Keep current following list if pagination fails.
      set({ isLoadingFollowing: false });
    }
  },

  getPendingRequests: async () => {
    try {
      const res = await axiosInstance.get('/follow/pending');
      set({ followRequests: res.data });
    } catch {
      // Pending requests are optional for page rendering.
      set({ followRequests: [] });
    }
  },

  getFollowStatus: async (userId) => {
    try {
      const res = await axiosInstance.get(`/follow/status/${userId}`);
      set(state => ({
        followStatus: { ...state.followStatus, [userId]: res.data.status }
      }));
      return res.data.status;
    } catch {
      // Treat missing status as not following.
      return 'none';
    }
  },
}));
