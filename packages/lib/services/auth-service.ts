/**
 * Authentication Service - Handles all auth-related operations
 */

import { supabase } from './supabase-client';
import type { AuthSession, LoginCredentials, RegisterData, User } from '../types/auth';

export class AuthService {
  /**
   * Authenticates user with email and password
   * @param credentials - Login email and password
   * @returns Promise with auth session
   */
  static async login(credentials: LoginCredentials): Promise<AuthSession> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
    });

    if (error) throw error;
    if (!data.user || !data.session) throw new Error('Login failed');

    const profile = await this.getUserProfile(data.user.id);

    return {
      user: profile,
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at || 0,
    };
  }

  /**
   * Registers new user
   * @param userData - Registration data
   * @returns Promise with auth session
   */
  static async register(userData: RegisterData): Promise<AuthSession> {
    const { data, error } = await supabase.auth.signUp({
      email: userData.email,
      password: userData.password,
      options: {
        data: {
          name: userData.name,
          company_code: userData.company_code,
        }
      }
    });

    if (error) throw error;
    if (!data.user || !data.session) throw new Error('Registration failed');

    const profile = await this.getUserProfile(data.user.id);

    return {
      user: profile,
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at || 0,
    };
  }

  /**
   * Signs out current user
   */
  static async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  /**
   * Gets current user session
   * @returns Promise with current session or null
   */
  static async getCurrentSession(): Promise<AuthSession | null> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;

    const profile = await this.getUserProfile(session.user.id);

    return {
      user: profile,
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: session.expires_at,
    };
  }

  /**
   * Sends password reset email
   * @param email - User email
   * @returns Promise with result
   */
  static async resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`
    });
    if (error) throw error;
  }

  /**
   * Updates user password with new password
   * @param newPassword - New password
   * @returns Promise with result
   */
  static async updatePassword(newPassword: string): Promise<void> {
    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });
    if (error) throw error;
  }

  /**
   * Gets user profile from database
   * @param userId - User ID
   * @returns Promise with user profile
   */
  private static async getUserProfile(userId: string): Promise<User> {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select(`
        *,
        companies (
          id,
          code,
          name
        )
      `)
      .eq("user_id", userId)
      .single();

    if (error) throw error;
    if (!profile) throw new Error('Profile not found');

    return {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      role: profile.role,
      status: profile.status,
      company_id: profile.company_id,
      approved_at: profile.approved_at,
      approved_by: profile.approved_by,
      created_at: profile.created_at,
      updated_at: profile.updated_at,
    };
  }
}