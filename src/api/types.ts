/** Contratos da API do FindParty (`/api/v1`). Espelham os records de `dto/` do backend. */

export type Role = 'USER' | 'ORGANIZER' | 'ADMIN';
export type PartyStatus =
  | 'RASCUNHO' | 'PUBLICADA' | 'ADIADA' | 'SUSPENSA' | 'CANCELADA' | 'ENCERRADA' | 'REMOVIDA';
export type PriceType = 'FREE' | 'PAID' | 'UNKNOWN';
export type AgeRating = 'LIVRE' | 'CATORZE' | 'DEZESSEIS' | 'DEZOITO' | 'NAO_INFORMADA';
export type AttendanceStatus = 'GOING' | 'ATTENDED';
export type AttendanceVisibility = 'EVERYONE' | 'FOLLOWERS' | 'NOBODY';
export type FollowStatus = 'NONE' | 'REQUESTED' | 'FOLLOWING';
export type DecisionStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type RepeatFrequency = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
export type ReportTargetType = 'PARTY' | 'COMMENT' | 'POST' | 'RATING';
export type ReportReason =
  | 'SPAM' | 'OFFENSIVE' | 'HARASSMENT' | 'FALSE_INFO' | 'INAPPROPRIATE' | 'SCAM' | 'OTHER';
export type ReportStatus = 'OPEN' | 'RESOLVED' | 'DISMISSED';
export type UploadPurpose = 'AVATAR' | 'PARTY_IMAGE' | 'POST_IMAGE' | 'VENUE_IMAGE';
export type When = 'upcoming' | 'past';

export type Page<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type Tokens = {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresIn: number;
};

export type UserSummary = {
  id: string;
  username: string;
  name: string;
  photoUrl: string | null;
  privateAccount: boolean;
  followedByMe: boolean | null;
  /** Nulo para visitante e onde a lista não informa a relação. */
  followStatus: FollowStatus | null;
};

export type Me = {
  id: string;
  name: string;
  username: string;
  email: string;
  emailVerified: boolean;
  city: string;
  photoUrl: string | null;
  bio: string | null;
  birthDate: string | null;
  role: Role;
  attendanceVisibility: AttendanceVisibility;
  privateAccount: boolean;
  createdAt: string;
};

export type PublicProfile = {
  id: string;
  name: string;
  username: string;
  city: string;
  photoUrl: string | null;
  bio: string | null;
  organizer: boolean;
  privateAccount: boolean;
  memberSince: string;
  counters: { followers: number; following: number; favorites: number; ratings: number };
  followedByMe: boolean | null;
  followStatus: FollowStatus | null;
  followsMe: boolean | null;
};

export type Genre = { slug: string; name: string };

export type PartySummary = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  venueName: string;
  city: string;
  latitude: number;
  longitude: number;
  coverImageUrl: string | null;
  pricing: PriceType;
  priceMin: number | null;
  priceMax: number | null;
  currency: string;
  free: boolean;
  genres: Genre[];
  status: PartyStatus;
  origin: 'MANUAL' | 'IMPORTADA';
  likeCount: number;
  favoriteCount: number;
  goingCount: number;
  ratingAverage: number | null;
  ratingCount: number;
  distanceKm: number | null;
};

export type Party = {
  id: string;
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  timezone: string;
  venue: {
    id: string | null;
    name: string;
    address: string | null;
    city: string;
    latitude: number;
    longitude: number;
  };
  pricing: PriceType;
  priceMin: number | null;
  priceMax: number | null;
  currency: string;
  free: boolean;
  ageRating: AgeRating;
  ticketUrl: string | null;
  imageUrls: string[];
  genres: Genre[];
  lineup: string[];
  organizer: UserSummary | null;
  status: PartyStatus;
  statusReason: string | null;
  origin: 'MANUAL' | 'IMPORTADA';
  provider: string | null;
  externalUrl: string | null;
  stale: boolean;
  seriesId: string | null;
  stats: {
    likeCount: number;
    favoriteCount: number;
    goingCount: number;
    ratingAverage: number | null;
    ratingCount: number;
  };
  viewer: {
    liked: boolean;
    favorited: boolean;
    attendance: AttendanceStatus | null;
    myRating: number | null;
    myRatingText: string | null;
    canEdit: boolean;
    /** O que o estado e os prazos da festa permitem agora. */
    canMarkGoing: boolean;
    canMarkAttended: boolean;
    canRate: boolean;
  } | null;
  createdAt: string;
  updatedAt: string;
};

export type PartySort = 'date' | 'popularity' | 'rating' | 'distance';

export type PartyFilters = {
  city?: string;
  from?: string;
  to?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  minLat?: number;
  minLng?: number;
  maxLat?: number;
  maxLng?: number;
  genres?: string[];
  priceMax?: number;
  free?: boolean;
  ageRating?: AgeRating;
  q?: string;
  organizer?: string;
  venueId?: string;
  sort?: PartySort;
};

export type PartyInput = {
  title: string;
  description?: string;
  startsAt: string;
  endsAt: string;
  timezone?: string;
  venueId?: string;
  venueName?: string;
  address?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  pricing: PriceType;
  priceMin?: number;
  priceMax?: number;
  ageRating: AgeRating;
  ticketUrl?: string;
  genres: string[];
  imageKeys?: string[];
  lineup?: string[];
  publish?: boolean;
};

export type Attendance = {
  party: PartySummary;
  status: AttendanceStatus;
  goingAt: string | null;
  attendedAt: string | null;
};

export type Venue = {
  id: string;
  name: string;
  address: string | null;
  city: string;
  latitude: number;
  longitude: number;
  description: string | null;
  imageUrl: string | null;
  followerCount: number;
  followedByMe: boolean | null;
  canEdit: boolean | null;
};

export type VenueInput = {
  name: string;
  address?: string;
  city: string;
  latitude: number;
  longitude: number;
  description?: string;
  imageKey?: string;
};

export type Mention = { handle: string; username: string };

export type Comment = {
  id: string;
  partyId: string;
  /** Só em comentário de post. */
  postId: string | null;
  author: UserSummary | null;
  text: string;
  mentions: Mention[];
  deleted: boolean;
  hiddenByBlock: boolean;
  parentId: string | null;
  replyCount: number;
  replies: Comment[];
  createdAt: string;
  editedAt: string | null;
};

export type Post = {
  id: string;
  author: UserSummary;
  partyId: string;
  partyTitle: string;
  text: string;
  mentions: Mention[];
  imageUrls: string[];
  commentCount: number;
  hiddenByBlock: boolean;
  createdAt: string;
  editedAt: string | null;
};

export type Rating = {
  id: string;
  user: UserSummary;
  partyId: string;
  partyTitle: string | null;
  score: number;
  text: string | null;
  organizerReply: { text: string; repliedAt: string; outdated: boolean } | null;
  hiddenByBlock: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ActivityType =
  | 'PARTY_CREATED' | 'PARTY_LIKED' | 'PARTY_RATED' | 'PARTY_COMMENTED' | 'POST_CREATED' | 'ATTENDING';

export type Activity = { type: ActivityType; actor: UserSummary; party: PartySummary; createdAt: string };

export type Feed = {
  content: Activity[];
  nextCursor: string | null;
  hasNext: boolean;
  suggestions: PartySummary[];
};

export type NotificationType =
  | 'NEW_FOLLOWER' | 'FOLLOW_REQUEST' | 'FOLLOW_ACCEPTED'
  | 'COMMENT_REPLY' | 'POST_COMMENT' | 'COMMENT_MENTION' | 'POST_MENTION'
  | 'PARTY_RATED' | 'RATING_REPLY' | 'RATING_EDITED'
  | 'PARTY_CHANGED' | 'PARTY_RESCHEDULED' | 'PARTY_POSTPONED' | 'PARTY_CANCELLED'
  | 'PARTY_SUSPENDED' | 'PARTY_RESUMED' | 'PARTY_REMINDER' | 'NEW_PARTY_AT_VENUE' | 'PARTY_REMOVED'
  | 'ORGANIZER_REQUEST_APPROVED' | 'ORGANIZER_REQUEST_REJECTED'
  | 'PARTY_CLAIM_APPROVED' | 'PARTY_CLAIM_REJECTED';

export type AppNotification = {
  id: number;
  type: NotificationType;
  actor: UserSummary | null;
  partyId: string | null;
  partyTitle: string | null;
  partyStartsAt: string | null;
  targetId: string | null;
  createdAt: string;
  read: boolean;
};

export type OrganizerRequest = {
  id: number;
  user: UserSummary;
  message: string;
  status: DecisionStatus;
  decisionNote: string | null;
  createdAt: string;
  decidedAt: string | null;
};

export type PartyClaim = {
  id: number;
  partyId: string;
  partyTitle: string;
  claimant: UserSummary;
  message: string;
  status: DecisionStatus;
  decisionNote: string | null;
  createdAt: string;
  decidedAt: string | null;
};

export type Report = {
  id: number;
  reporter: UserSummary | null;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  openReportsForTarget: number | null;
  createdAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
  /** O conteúdo denunciado, mesmo oculto; nulo se ele já não existe. */
  content: {
    author: UserSummary | null;
    text: string | null;
    imageUrls: string[];
    partyId: string;
    partyTitle: string;
    postId: string | null;
    score: number | null;
    visible: boolean;
  } | null;
};

export type AdminUser = {
  internalId: number;
  id: string;
  username: string;
  name: string;
  email: string;
  role: Role;
  enabled: boolean;
  createdAt: string;
};

export type PresignedUpload = {
  uploadUrl: string;
  method: string;
  headers: Record<string, string>;
  key: string;
  expiresAt: string;
};
