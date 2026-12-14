import type { TTeamFormat } from "./teams";

export interface ILeaderboardEntry {
  id: string;
  teamId: string;
  rank: number;
  name: string;
  points: number;
  format: TTeamFormat;
  isMyTeam: boolean;
}
