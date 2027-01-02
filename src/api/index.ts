import { createClient } from './client';
import { sessionStore } from './session-store';
import type * as T from './types';

export { ApiError } from './client';
export * from './types';

export const client = createClient(sessionStore);

type Paging = { page?: number; size?: number };
const user = (username: string) => `/users/${encodeURIComponent(username)}`;

/** Uma função por operação da API usada no app, agrupadas pelos mesmos domínios do backend. */
export const api = {
  auth: {
    login: (login: string, password: string) =>
      client.postAnonymous<T.Tokens>('/auth/login', { login, password }),
    register: (body: {
      name: string; username: string; email: string; password: string; city: string;
      birthDate: string; acceptTerms: boolean;
    }) => client.postAnonymous<T.Me>('/auth/register', body),
    logoutAll: () => client.post('/auth/logout-all'),
    verifyEmail: (token: string) => client.postAnonymous('/auth/verify-email', { token }),
    resendVerification: () => client.post('/auth/resend-verification'),
    forgotPassword: (email: string) => client.postAnonymous('/auth/forgot-password', { email }),
    resetPassword: (token: string, newPassword: string) =>
      client.postAnonymous('/auth/reset-password', { token, newPassword }),
    confirmEmailChange: (token: string) => client.postAnonymous('/auth/confirm-email-change', { token }),
  },
  me: {
    get: () => client.get<T.Me>('/users/me'),
    update: (body: Partial<Pick<T.Me, 'name' | 'city' | 'attendanceVisibility' | 'privateAccount'>> & {
      bio?: string; photoKey?: string;
    }) => client.patch<T.Me>('/users/me', body),
    changePassword: (currentPassword: string, newPassword: string) =>
      client.put('/users/me/password', { currentPassword, newPassword }),
    changeUsername: (username: string) => client.put<T.Me>('/users/me/username', { username }),
    changeEmail: (newEmail: string, password: string) => client.post('/users/me/email', { newEmail, password }),
    exportData: () => client.get<Record<string, unknown>>('/users/me/export'),
    remove: (password: string) => client.delete('/users/me', { password }),
    favorites: (when: T.When | 'all', p: Paging) =>
      client.get<T.Page<T.PartySummary>>('/users/me/favorites', { when, ...p }),
    attendances: (status: T.AttendanceStatus, when: T.When | 'all', p: Paging) =>
      client.get<T.Page<T.Attendance>>('/users/me/attendances', { status, when, ...p }),
    parties: (p: Paging) => client.get<T.Page<T.PartySummary>>('/users/me/parties', p),
    blocks: (p: Paging) => client.get<T.Page<T.UserSummary>>('/users/me/blocks', p),
    venues: (p: Paging) => client.get<T.Page<T.Venue>>('/users/me/venues', p),
    followRequests: (p: Paging) => client.get<T.Page<T.UserSummary>>('/users/me/follow-requests', p),
    acceptFollow: (username: string) =>
      client.post(`/users/me/follow-requests/${encodeURIComponent(username)}/accept`),
    rejectFollow: (username: string) => client.delete(`/users/me/follow-requests/${encodeURIComponent(username)}`),
    removeFollower: (username: string) => client.delete(`/users/me/followers/${encodeURIComponent(username)}`),
    organizerRequest: () => client.get<T.OrganizerRequest>('/organizer-requests/me'),
    requestOrganizer: (message: string) => client.post<T.OrganizerRequest>('/organizer-requests', { message }),
  },
  users: {
    search: (q: string, p: Paging) => client.get<T.Page<T.UserSummary>>('/users', { q, ...p }),
    get: (username: string) => client.get<T.PublicProfile>(user(username)),
    parties: (username: string, when: T.When, p: Paging) =>
      client.get<T.Page<T.PartySummary>>(`${user(username)}/parties`, { when, ...p }),
    ratings: (username: string, p: Paging) => client.get<T.Page<T.Rating>>(`${user(username)}/ratings`, p),
    posts: (username: string, p: Paging) => client.get<T.Page<T.Post>>(`${user(username)}/posts`, p),
    followers: (username: string, p: Paging) =>
      client.get<T.Page<T.UserSummary>>(`${user(username)}/followers`, p),
    following: (username: string, p: Paging) =>
      client.get<T.Page<T.UserSummary>>(`${user(username)}/following`, p),
    follow: (username: string) => client.put<{ status: T.FollowStatus }>(`${user(username)}/follow`),
    unfollow: (username: string) => client.delete(`${user(username)}/follow`),
    block: (username: string) => client.put(`${user(username)}/block`),
    unblock: (username: string) => client.delete(`${user(username)}/block`),
  },
  parties: {
    search: (filters: T.PartyFilters, p: Paging) =>
      client.get<T.Page<T.PartySummary>>('/parties', { ...filters, ...p }),
    today: (filters: T.PartyFilters, p: Paging) =>
      client.get<T.Page<T.PartySummary>>('/parties/today', { ...filters, ...p }),
    weekend: (filters: T.PartyFilters, p: Paging) =>
      client.get<T.Page<T.PartySummary>>('/parties/this-weekend', { ...filters, ...p }),
    trending: (filters: T.PartyFilters, p: Paging) =>
      client.get<T.Page<T.PartySummary>>('/parties/trending', { ...filters, ...p }),
    genres: () => client.get<T.Genre[]>('/genres'),
    get: (id: string) => client.get<T.Party>(`/parties/${id}`),
    series: (id: string) => client.get<T.PartySummary[]>(`/parties/${id}/series`),
    create: (body: T.PartyInput) => client.post<T.Party>('/parties', body),
    update: (id: string, body: Partial<T.PartyInput>) => client.patch<T.Party>(`/parties/${id}`, body),
    publish: (id: string) => client.post<T.Party>(`/parties/${id}/publish`),
    postpone: (id: string, reason?: string) => client.post<T.Party>(`/parties/${id}/postpone`, { reason }),
    reschedule: (id: string, startsAt: string, endsAt: string) =>
      client.post<T.Party>(`/parties/${id}/reschedule`, { startsAt, endsAt }),
    cancel: (id: string, reason?: string) => client.post<T.Party>(`/parties/${id}/cancel`, { reason }),
    repeat: (id: string, body: { frequency: T.RepeatFrequency; occurrences: number; publish: boolean }) =>
      client.post<T.PartySummary[]>(`/parties/${id}/repeat`, body),
    claim: (id: string, message: string) => client.post<T.PartyClaim>(`/parties/${id}/claims`, { message }),
    removeDraft: (id: string) => client.delete(`/parties/${id}`),
    like: (id: string, on: boolean) =>
      client.toggle<{ liked: boolean; likeCount: number }>(`/parties/${id}/like`, on),
    favorite: (id: string, on: boolean) =>
      client.toggle<{ favorited: boolean; favoriteCount: number }>(`/parties/${id}/favorite`, on),
    attend: (id: string, status: T.AttendanceStatus) =>
      client.put<T.Attendance>(`/parties/${id}/attendance`, { status }),
    unattend: (id: string) => client.delete(`/parties/${id}/attendance`),
    attendees: (id: string, status: T.AttendanceStatus, p: Paging) =>
      client.get<T.Page<T.UserSummary>>(`/parties/${id}/attendees`, { status, ...p }),
    ratings: (id: string, sort: 'createdAt' | 'score', p: Paging) =>
      client.get<T.Page<T.Rating>>(`/parties/${id}/ratings`, { sort, ...p }),
    rate: (id: string, score: number, text?: string) =>
      client.put<T.Rating>(`/parties/${id}/ratings/me`, { score, text }),
    removeRating: (id: string) => client.delete(`/parties/${id}/ratings/me`),
    replyRating: (id: string, ratingId: string, text: string) =>
      client.put<T.Rating>(`/parties/${id}/ratings/${ratingId}/reply`, { text }),
    removeReply: (id: string, ratingId: string) => client.delete(`/parties/${id}/ratings/${ratingId}/reply`),
    posts: (id: string, p: Paging) => client.get<T.Page<T.Post>>(`/parties/${id}/posts`, p),
    createPost: (id: string, text: string, imageKeys: string[]) =>
      client.post<T.Post>(`/parties/${id}/posts`, { text, imageKeys }),
    comments: (id: string, p: Paging) => client.get<T.Page<T.Comment>>(`/parties/${id}/comments`, p),
    comment: (id: string, text: string, parentId?: string) =>
      client.post<T.Comment>(`/parties/${id}/comments`, { text, parentId }),
  },
  posts: {
    get: (id: string) => client.get<T.Post>(`/posts/${id}`),
    update: (id: string, text: string, imageKeys: string[]) =>
      client.patch<T.Post>(`/posts/${id}`, { text, imageKeys }),
    remove: (id: string) => client.delete(`/posts/${id}`),
    comments: (id: string, p: Paging) => client.get<T.Page<T.Comment>>(`/posts/${id}/comments`, p),
    comment: (id: string, text: string, parentId?: string) =>
      client.post<T.Comment>(`/posts/${id}/comments`, { text, parentId }),
  },
  comments: {
    get: (id: string) => client.get<T.Comment>(`/comments/${id}`),
    replies: (id: string, p: Paging) => client.get<T.Page<T.Comment>>(`/comments/${id}/replies`, p),
    update: (id: string, text: string) => client.patch<T.Comment>(`/comments/${id}`, { text }),
    remove: (id: string) => client.delete(`/comments/${id}`),
  },
  venues: {
    search: (q: string, city: string, p: Paging) => client.get<T.Page<T.Venue>>('/venues', { q, city, ...p }),
    get: (id: string) => client.get<T.Venue>(`/venues/${id}`),
    create: (body: T.VenueInput) => client.post<T.Venue>('/venues', body),
    update: (id: string, body: Partial<T.VenueInput>) => client.patch<T.Venue>(`/venues/${id}`, body),
    parties: (id: string, when: T.When, p: Paging) =>
      client.get<T.Page<T.PartySummary>>(`/venues/${id}/parties`, { when, ...p }),
    follow: (id: string, on: boolean) =>
      client.toggle(`/venues/${id}/follow`, on),
  },
  feed: (cursor?: string) => client.get<T.Feed>('/feed', { cursor }),
  notifications: {
    list: (p: Paging) => client.get<T.Page<T.AppNotification>>('/notifications', p),
    unread: () => client.get<{ unread: number }>('/notifications/unread-count'),
    read: (id: number) => client.post(`/notifications/${id}/read`),
    readAll: () => client.post('/notifications/read-all'),
  },
  report: (targetType: T.ReportTargetType, targetId: string, reason: T.ReportReason, details?: string) =>
    client.post<T.Report>('/reports', { targetType, targetId, reason, details }),
  presign: (purpose: T.UploadPurpose, contentType: string, sizeBytes: number) =>
    client.post<T.PresignedUpload>('/uploads/presign', { purpose, contentType, sizeBytes }),
  admin: {
    organizerRequests: (p: Paging) => client.get<T.Page<T.OrganizerRequest>>('/admin/organizer-requests', p),
    decideOrganizer: (id: number, approve: boolean, note?: string) =>
      client.post(`/admin/organizer-requests/${id}/${approve ? 'approve' : 'reject'}`, { note }),
    claims: (p: Paging) => client.get<T.Page<T.PartyClaim>>('/admin/party-claims', p),
    decideClaim: (id: number, approve: boolean, note?: string) =>
      client.post(`/admin/party-claims/${id}/${approve ? 'approve' : 'reject'}`, { note }),
    reports: (p: Paging) => client.get<T.Page<T.Report>>('/admin/reports', p),
    decideReport: (id: number, action: 'REMOVE_CONTENT' | 'DISMISS', note?: string) =>
      client.patch(`/admin/reports/${id}`, { action, note }),
    users: (q: string, p: Paging) => client.get<T.Page<T.AdminUser>>('/admin/users', { q, ...p }),
    setEnabled: (id: number, enabled: boolean) => client.patch<T.AdminUser>(`/admin/users/${id}/status`, { enabled }),
    setRole: (id: number, role: T.Role) => client.patch<T.AdminUser>(`/admin/users/${id}/role`, { role }),
  },
};
