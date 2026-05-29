import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  role: {
    name: string;
    slug: string;
  };
  branch: {
    id: string;
    name: string;
  } | null;
  permissions: string[];
}

export interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  activeBranchId: string | null;
  isLoading: boolean;
}

const getInitialUser = (): User | null => {
  try {
    const userStr = localStorage.getItem('auth_user');
    return userStr ? JSON.parse(userStr) : null;
  } catch (e) {
    return null;
  }
};

const initialState: AuthState = {
  token: localStorage.getItem('auth_token'),
  user: getInitialUser(),
  isAuthenticated: !!localStorage.getItem('auth_token'),
  activeBranchId: localStorage.getItem('active_branch_id'),
  isLoading: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<{ token: string; user: User }>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.isAuthenticated = true;
      state.activeBranchId = action.payload.user.branch ? action.payload.user.branch.id : null;
      
      localStorage.setItem('auth_token', action.payload.token);
      localStorage.setItem('auth_user', JSON.stringify(action.payload.user));
      if (state.activeBranchId) {
        localStorage.setItem('active_branch_id', state.activeBranchId);
      }
    },
    logout(state) {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      state.activeBranchId = null;
      
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      localStorage.removeItem('active_branch_id');
    },
    setActiveBranch(state, action: PayloadAction<string>) {
      state.activeBranchId = action.payload;
      localStorage.setItem('active_branch_id', action.payload);
    },
  },
});

export const { setCredentials, logout, setActiveBranch } = authSlice.actions;
export default authSlice.reducer;
