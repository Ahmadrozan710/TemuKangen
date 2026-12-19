export type Phase = 'lobby' | 'describing' | 'pointing' | 'finished';
export type PlayerStatus = 'active' | 'eliminated';

export interface LastEvent {
  id: string;
  type: 'correct' | 'wrong' | 'winner' | 'skip';
  guesserName?: string;
  targetName?: string;
  word?: string | null;
  winnerName?: string | null;
  at: number;
  /** Disimpan di JSONB last_event agar tidak perlu migrasi kolom DB tambahan */
  guessedIds?: string[];
}

export interface PublicRoom {
  id: string;
  theme_key: string;
  theme_name: string;
  phase: Phase;
  turn_order: string[];
  current_turn: number;
  round: number;
  game_number: number;
  winner_id: string | null;
  last_event: LastEvent | null;
  /** Daftar ID pemain yang sudah memakai jatah 1x menebak pada Sesi Menunjuk saat ini */
  guessed_player_ids: string[];
  version: number;
}

export interface PublicPlayer {
  id: string;
  name: string;
  score: number;
  status: PlayerStatus;
  /** Hanya terisi jika: admin, pemain tereliminasi, atau permainan selesai */
  word: string | null;
}

export interface Guess {
  id: string;
  guesser_id: string;
  target_id: string;
  created_at: string;
}

export interface RoomState {
  room: PublicRoom;
  players: PublicPlayer[];
  guesses: Guess[];
  me: { id: string; name: string; word: string | null; status: PlayerStatus; score: number } | null;
  isAdmin: boolean;
  invalidPlayer: boolean;
  customWords?: string[];
}
