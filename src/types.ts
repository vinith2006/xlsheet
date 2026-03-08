export interface User {
  id: string;
  name: string;
  color: string;
  activeCell?: string;
}

export interface CellData {
  value: string;
  formula: string;
  format?: CellFormat;
}

export interface CellFormat {
  bold?: boolean;
  italic?: boolean;
  color?: string;
  backgroundColor?: string;
  alignment?: "left" | "center" | "right";
  fontSize?: number;
  fontFamily?: string;
}

export interface Document {
  id: string;
  title: string;
  updated_at: string;
  cells?: Record<string, CellData>;
}

export interface PresenceUser extends User {
  docId: string;
  socketId: string;
}
